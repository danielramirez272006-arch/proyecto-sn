const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env-config');
const { execute, query, getDialect } = require('../config/database');
const { unauthorized, forbidden } = require('../utils/http-response');

// Registro en memoria + respaldo persistente en BD (revoked_tokens) para sobrevivir reinicios del servidor
const revokedTokenIds = new Set();
const revokedUsersCutoffMs = new Map();
let lastTokenIssuedMs = 0;
let revokedTableReady = false;

async function ensureRevokedTokensTable() {
  if (revokedTableReady) return;
  await execute(`
    CREATE TABLE IF NOT EXISTS revoked_tokens (
      jti VARCHAR(128) PRIMARY KEY,
      expires_at TIMESTAMP NULL,
      revoked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `).catch(() => {});
  await execute(`
    CREATE TABLE IF NOT EXISTS revoked_user_access (
      user_id VARCHAR(64) PRIMARY KEY,
      revoked_before_ms BIGINT NOT NULL,
      revoked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `).catch(() => {});
  revokedTableReady = true;
}

async function hydrateRevokedTokensFromDb() {
  try {
    await ensureRevokedTokensTable();
    const nowSql = new Date().toISOString().replace('T', ' ').slice(0, 19);
    await execute('DELETE FROM revoked_tokens WHERE expires_at IS NOT NULL AND expires_at < ?', [nowSql]).catch(() => {});
    const rows = await query('SELECT jti FROM revoked_tokens').catch(() => []);
    for (const row of rows || []) {
      if (row?.jti) revokedTokenIds.add(String(row.jti));
    }
    const userRows = await query('SELECT user_id, revoked_before_ms FROM revoked_user_access').catch(() => []);
    for (const row of userRows || []) {
      if (row?.user_id) revokedUsersCutoffMs.set(String(row.user_id), Number(row.revoked_before_ms));
    }
    return { hydrated: (rows || []).length, revoked_users: (userRows || []).length };
  } catch {
    return { hydrated: 0 };
  }
}

function nextMonotonicMs() {
  const now = Date.now();
  lastTokenIssuedMs = now > lastTokenIssuedMs ? now : lastTokenIssuedMs + 1;
  return lastTokenIssuedMs;
}

function revokeAccessToken(rawTokenOrJti) {
  if (!rawTokenOrJti) return false;
  const clean = String(rawTokenOrJti).replace(/^Bearer\s+/i, '').trim();
  if (!clean) return false;

  revokedTokenIds.add(clean);
  let jtiKey = clean.length <= 120 ? clean : crypto.createHash('sha256').update(clean).digest('hex');
  let expiresAtSql = null;

  try {
    const decoded = jwt.decode(clean);
    if (decoded?.jti) {
      revokedTokenIds.add(decoded.jti);
      jtiKey = String(decoded.jti);
    }
    if (decoded?.exp) {
      expiresAtSql = new Date(Number(decoded.exp) * 1000).toISOString().replace('T', ' ').slice(0, 19);
    }
  } catch {}

  // Persistencia asíncrona en BD (no bloquea el flujo de respuesta)
  ensureRevokedTokensTable()
    .then(() =>
      execute(
        'INSERT INTO revoked_tokens (jti, expires_at) VALUES (?, ?) ON CONFLICT (jti) DO NOTHING',
        [jtiKey, expiresAtSql]
      )
    )
    .catch(() => {});

  return true;
}

async function isUserAccessTokenRevoked(userId, issuedAtMs) {
  if (!userId) return false;
  await ensureRevokedTokensTable();
  const localCutoff = revokedUsersCutoffMs.get(String(userId)) || 0;
  const rows = await query('SELECT revoked_before_ms FROM revoked_user_access WHERE user_id = ?', [userId]);
  const databaseCutoff = Number(rows?.[0]?.revoked_before_ms) || 0;
  const cutoff = Math.max(localCutoff, databaseCutoff);
  if (databaseCutoff > localCutoff) revokedUsersCutoffMs.set(String(userId), databaseCutoff);
  return cutoff > 0 && Number(issuedAtMs || 0) <= cutoff;
}

async function revokeAllUserAccessTokens(userId) {
  if (!userId) return false;
  const cutoff = Math.max(nextMonotonicMs(), Date.now() + 1);
  await ensureRevokedTokensTable();
  const dialect = getDialect();
  if (dialect === 'mysql') {
    await execute(
      `INSERT INTO revoked_user_access (user_id, revoked_before_ms) VALUES (?, ?)
       ON DUPLICATE KEY UPDATE revoked_before_ms = GREATEST(revoked_before_ms, VALUES(revoked_before_ms))`,
      [String(userId), cutoff]
    );
  } else {
    const merge = dialect === 'postgres'
      ? 'GREATEST(revoked_user_access.revoked_before_ms, excluded.revoked_before_ms)'
      : 'MAX(revoked_user_access.revoked_before_ms, excluded.revoked_before_ms)';
    await execute(
      `INSERT INTO revoked_user_access (user_id, revoked_before_ms) VALUES (?, ?)
       ON CONFLICT (user_id) DO UPDATE SET revoked_before_ms = ${merge}`,
      [String(userId), cutoff]
    );
  }
  revokedUsersCutoffMs.set(String(userId), cutoff);
  return true;
}

function getRevocationStats() {
  return {
    revoked_tokens_count: revokedTokenIds.size,
    revoked_users_cutoff_count: revokedUsersCutoffMs.size,
    persistent_backing_table: 'revoked_tokens'
  };
}

const PERMISSIONS = {
  PLANS_CREATE: 'plans:create',
  PLANS_VOTE: 'plans:vote',
  PLANS_CONFIRM: 'plans:confirm',
  EVENTS_PUBLISH: 'events:publish',
  EVENTS_CANCEL: 'events:cancel',
  PLACES_VERIFY: 'places:verify',
  ADMIN_TELEMETRY: 'admin:telemetry',
  ADMIN_AGENTS: 'admin:agents',
};

const ROLE_PERMISSIONS = {
  admin: Object.values(PERMISSIONS),
  merchant: [PERMISSIONS.PLANS_CREATE, PERMISSIONS.PLANS_VOTE],
  business_owner: [PERMISSIONS.PLANS_CREATE, PERMISSIONS.PLANS_VOTE],
  organizer: [PERMISSIONS.PLANS_CREATE, PERMISSIONS.PLANS_VOTE, PERMISSIONS.PLANS_CONFIRM],
  client: [PERMISSIONS.PLANS_CREATE, PERMISSIONS.PLANS_VOTE],
  guest: [PERMISSIONS.PLANS_VOTE]
};

function getPermissionsForRole(role = 'client') {
  return [...(ROLE_PERMISSIONS[role] || ROLE_PERMISSIONS.client || [])];
}

function verifyToken(token) {
  try {
    const clean = String(token || '').replace(/^Bearer\s+/i, '').trim();
    if (!clean || revokedTokenIds.has(clean)) {
      return null;
    }
    const decoded = jwt.verify(clean, env.jwtSecret);
    if (decoded?.jti && revokedTokenIds.has(decoded.jti)) {
      return null;
    }
    if (decoded?.id && revokedUsersCutoffMs.has(String(decoded.id))) {
      const cutoffMs = revokedUsersCutoffMs.get(String(decoded.id));
      const tokenIssuedMs = Number(decoded.issued_at_ms) || (Number(decoded.iat) * 1000) || 0;
      if (tokenIssuedMs <= cutoffMs) {
        return null;
      }
    }
    return decoded;
  } catch (err) {
    return null;
  }
}

function authenticateOptional(req, res, next) {
  const authHeader = req.headers.authorization || req.headers.Authorization;
  const guestHeader = req.headers['x-guest-token'] || req.headers['X-Guest-Token'];

  req.user = null;
  req.guestToken = null;

  if (guestHeader) {
    req.guestToken = String(guestHeader).trim();
  }

  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    const decoded = verifyToken(token);
    if (decoded && !decoded.is_refresh) {
      req.user = decoded;
    }
  }

  next();
}

function requireAuth(req, res, next) {
  authenticateOptional(req, res, async () => {
    if (!req.user) {
      return unauthorized(res, 'Se requiere inicio de sesión para realizar esta acción');
    }
    try {
      const rows = await query('SELECT role, password_hash FROM users WHERE id = ?', [req.user.id]);
      const user = rows?.[0];
      if (!user || user.password_hash === 'ACCOUNT_DELETED_REVOKED') {
        return unauthorized(res, 'La cuenta ya no está activa');
      }
      const tokenIssuedMs = Number(req.user.issued_at_ms) || (Number(req.user.iat) * 1000) || 0;
      if (await isUserAccessTokenRevoked(req.user.id, tokenIssuedMs)) {
        return unauthorized(res, 'La sesión fue revocada. Inicia sesión nuevamente.');
      }
      req.user.currentRole = user.role;
      next();
    } catch (err) {
      next(err);
    }
  });
}

function requireRole(allowedRoles = []) {
  return (req, res, next) => {
    requireAuth(req, res, async () => {
      try {
        const currentRole = req.user.currentRole;
        if (!currentRole || currentRole !== req.user.role || !allowedRoles.includes(currentRole)) {
          return forbidden(res, `Acceso restringido. Se requiere rol vigente: ${allowedRoles.join(', ')}`);
        }
        next();
      } catch (err) {
        next(err);
      }
    });
  };
}

function requirePermission(requiredPermission) {
  return (req, res, next) => {
    requireAuth(req, res, () => {
      const userRole = req.user.currentRole || 'client';
      const userPermissions = ROLE_PERMISSIONS[userRole] || [];
      if (userRole !== req.user.role || !userPermissions.includes(requiredPermission)) {
        return forbidden(res, `Permiso insuficiente: Se requiere [${requiredPermission}] para ejecutar esta operación.`);
      }
      next();
    });
  };
}

module.exports = {
  PERMISSIONS,
  ROLE_PERMISSIONS,
  getPermissionsForRole,
  verifyToken,
  authenticateOptional,
  requireAuth,
  requireRole,
  requirePermission,
  requireAdmin: requireRole(['admin']),
  revokeAccessToken,
  revokeAllUserAccessTokens,
  isUserAccessTokenRevoked,
  hydrateRevokedTokensFromDb,
  getRevocationStats,
  generateToken: (payload, expiresIn = '1h') => {
    const issuedAtMs = nextMonotonicMs();
    const jti = payload?.jti || `jti_${issuedAtMs}_${crypto.randomBytes(4).toString('hex')}`;
    return jwt.sign({ ...payload, jti, issued_at_ms: issuedAtMs }, env.jwtSecret, { expiresIn });
  },
  generateRefreshToken: (payload, expiresIn = '30d') => {
    const issuedAtMs = nextMonotonicMs();
    const jti = payload?.jti || `rt_${issuedAtMs}_${crypto.randomBytes(4).toString('hex')}`;
    return jwt.sign({ ...payload, jti, issued_at_ms: issuedAtMs, is_refresh: true }, env.jwtSecret, { expiresIn });
  },
};
