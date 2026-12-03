const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const env = require('../../shared/config/env-config');
const { query, execute, transaction, getDialect } = require('../../shared/config/database');
const {
  generateToken,
  generateRefreshToken,
  verifyToken,
  getPermissionsForRole,
  revokeAccessToken,
  revokeAllUserAccessTokens,
  isUserAccessTokenRevoked
} = require('../../shared/middlewares/auth-role-guard');
const auditService = require('../../shared/audit/audit-service');
const emailClient = require('../../shared/clients/email-client');
const notificationService = require('../notifications/notification-service');
const { encryptColumnValue, decryptColumnValue } = require('../../models');

// Cuentas exclusivas administrativas y usuarios demo de desarrollo
const DEFAULT_ACCOUNTS = [
  {
    id: 'usr_admin_gotox',
    name: 'Administrador Synodos',
    email: process.env.ADMIN_EMAIL || 'admin@gotox.cr',
    password: process.env.ADMIN_PASSWORD || 'AdminGoToX2026!',
    role: 'admin',
    gpsTrustScore: 100,
    zone: 'Centro de Mando GAM, San José',
    hasPet: false
  },
  {
    id: 'usr_admin_1',
    name: 'Admin Sistema SN',
    email: 'admin@ejemplo.cr',
    password: process.env.ADMIN_PASSWORD || 'AdminGoToX2026!',
    role: 'admin',
    gpsTrustScore: 100,
    zone: 'San José Centro',
    hasPet: false
  },
  {
    id: 'usr_client_mariana',
    name: 'Mariana Rojas',
    email: 'mariana.rojas@gotox.cr',
    password: process.env.DEMO_USER_PASSWORD || 'GoToX2026!',
    role: 'client',
    gpsTrustScore: 95,
    phone: '+506 8832-9011',
    zone: 'Barrio Escalante, San José',
    hasPet: true,
    pet: {
      id: 'PET-CR-9820-BRUNO',
      name: 'Bruno',
      species: 'Canino',
      breed: 'Golden Retriever',
      weight_kg: 29.4,
      age_years: 3,
      microchip_id: 'CRC-756-092-882-991',
      color_coat: 'Dorado Claro',
      photo_url: '/imagenes/copiloto-bruno.jpg'
    }
  },
  {
    id: 'usr_client_1',
    name: 'Carlos Alvarado',
    email: 'carlos@ejemplo.cr',
    password: process.env.DEMO_USER_PASSWORD || 'Cliente2026!',
    role: 'client',
    gpsTrustScore: 80,
    phone: '+506 8810-4455',
    zone: 'Los Yoses, Montes de Oca',
    hasPet: false
  }
];

const COMMON_WEAK_PASSWORDS = new Set([
  '123456', '1234567', '12345678', '123456789', '1234567890',
  'password', 'qwerty', 'qwerty123', 'admin', 'admin123',
  'contraseña', 'contrasena', 'letmein', '11111111', '00000000',
  'abc12345', 'welcome1', 'iloveyou', 'synodos', 'gotox123'
]);

class AuthService {
  _getTargetRounds() {
    const configured = Number(env.security?.bcryptRounds || (env.isTest ? 10 : 12));
    return Math.max(10, Math.min(14, Number.isFinite(configured) ? configured : 12));
  }

  _getPepper() {
    return String(env.security?.passwordPepper || '').trim();
  }

  _applyPepper(password, pepper = this._getPepper()) {
    const raw = String(password);
    if (!pepper) return raw;
    // HMAC-SHA256 con pepper secreto elimina el límite de 72 bytes de bcrypt y protege ante filtrado de BD
    return crypto.createHmac('sha256', pepper).update(raw).digest('base64');
  }

  validatePasswordStrength(password) {
    const raw = String(password || '');
    if (raw.length < 8) {
      return { valid: false, message: 'La contraseña debe tener al menos 8 caracteres.' };
    }
    if (raw.length > 128) {
      return { valid: false, message: 'La contraseña no puede superar los 128 caracteres.' };
    }
    if (COMMON_WEAK_PASSWORDS.has(raw.trim().toLowerCase())) {
      return { valid: false, message: 'Esta contraseña es demasiado común. Elige una combinación más segura.' };
    }
    const hasLetter = /[a-zA-Z]/.test(raw);
    const hasNumber = /\d/.test(raw);
    if (!hasLetter || !hasNumber) {
      return { valid: false, message: 'La contraseña debe incluir al menos una letra y un número.' };
    }
    return { valid: true, message: null };
  }

  _needsHashUpgrade(storedHash) {
    const raw = String(storedHash || '');
    if (!raw) return false;
    const pepper = this._getPepper();
    const targetRounds = this._getTargetRounds();

    if (pepper) {
      if (!raw.startsWith('v2p$')) return true;
      const inner = raw.slice(4);
      const match = inner.match(/^\$2[aby]\$(\d{2})\$/);
      return !match || parseInt(match[1], 10) < targetRounds;
    }

    const match = raw.match(/^\$2[aby]\$(\d{2})\$/);
    return !match || parseInt(match[1], 10) < targetRounds;
  }

  hashPassword(password) {
    const rounds = this._getTargetRounds();
    const pepper = this._getPepper();
    const material = this._applyPepper(password, pepper);
    const hashed = bcrypt.hashSync(material, rounds);
    return pepper ? `v2p$${hashed}` : hashed;
  }

  verifyPassword(password, storedHash) {
    if (!storedHash) return false;
    const raw = String(storedHash);

    // 0. Formato endurecido v2p$: HMAC-SHA256(pepper) + bcrypt cost 12
    if (raw.startsWith('v2p$')) {
      const pepper = this._getPepper();
      if (!pepper) return false;
      try {
        return bcrypt.compareSync(this._applyPepper(password, pepper), raw.slice(4));
      } catch {
        return false;
      }
    }

    // 1. Formato estándar bcrypt ($2a$ / $2b$ / $2y$)
    if (raw.startsWith('$2a$') || raw.startsWith('$2b$') || raw.startsWith('$2y$')) {
      try {
        return bcrypt.compareSync(String(password), raw);
      } catch {
        return false;
      }
    }

    // 2. Fallback PBKDF2 previo (salt:hash)
    if (raw.includes(':')) {
      const [salt, key] = raw.split(':');
      const hash = crypto.pbkdf2Sync(String(password), salt, 100000, 64, 'sha512').toString('hex');
      try {
        return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(key, 'hex'));
      } catch {
        return false;
      }
    }

    // 3. Compatibilidad con hashes simples de desarrollo / semillas SQL (comparación tiempo constante)
    if (raw.startsWith('sha256_')) {
      const legacy = `sha256_${crypto.createHash('sha256').update(String(password)).digest('hex')}`;
      const a = Buffer.from(legacy, 'utf8');
      const b = Buffer.from(raw, 'utf8');
      return a.length === b.length && crypto.timingSafeEqual(a, b);
    }

    const simpleHash = crypto.createHash('sha256').update(String(password)).digest('hex');
    const a = Buffer.from(simpleHash, 'utf8');
    const b = Buffer.from(raw, 'utf8');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }

  async ensureDefaultAccounts() {
    if (!env.isTest && this._defaultAccountsEnsured) {
      return;
    }

    // En producción jamás sembrar cuentas demo con contraseñas conocidas; solo bootstrap admin si está explícito en entorno
    const accountsToEnsure = env.isProd
      ? (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD
          ? [
              {
                id: 'usr_admin_gotox',
                name: process.env.ADMIN_NAME || 'Administrador Synodos',
                email: process.env.ADMIN_EMAIL,
                password: process.env.ADMIN_PASSWORD,
                role: 'admin',
                gpsTrustScore: 100,
                zone: 'Centro de Mando GAM, San José',
                hasPet: false,
              },
            ]
          : [])
      : DEFAULT_ACCOUNTS;

    let allSucceeded = true;
    for (const acc of accountsToEnsure) {
      try {
        const normalizedEmail = acc.email.trim().toLowerCase();
        const existing = await query('SELECT id, password_hash, role FROM users WHERE LOWER(email) = ? OR id = ?', [
          normalizedEmail,
          acc.id
        ]);

        let targetUserId = acc.id;

        if (!existing || existing.length === 0) {
          const passwordHash = this.hashPassword(acc.password);
          await execute(
            `INSERT INTO users (id, name, email, password_hash, role, gps_trust_score)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [acc.id, acc.name, normalizedEmail, passwordHash, acc.role, acc.gpsTrustScore || 80]
          );
        } else {
          targetUserId = existing[0].id;
          const storedHash = existing[0].password_hash || '';
          const isPlaceholderHash =
            storedHash.startsWith('$2b$10$ephemeral_') || storedHash.startsWith('sha256_mock');

          if (isPlaceholderHash) {
            const realHash = this.hashPassword(acc.password);
            await execute('UPDATE users SET password_hash = ?, role = ? WHERE id = ?', [
              realHash,
              acc.role,
              targetUserId
            ]);
          }
        }

        // Inicializar bóveda y mascota por defecto si aún no existen
        const vaultRows = await query('SELECT user_id FROM user_vaults WHERE user_id = ?', [targetUserId]).catch(() => null);
        if (vaultRows && vaultRows.length === 0) {
          await this._saveInitialUserVaultAndPet(targetUserId, {
            phone: acc.phone || null,
            zone: acc.zone || 'San José, Costa Rica',
            hasPet: acc.hasPet !== false,
            pet: acc.pet || null
          });
        } else if (acc.pet?.photo_url) {
          await this._ensurePetPhotoColumn();
          await execute(
            'UPDATE user_pets SET photo_url = ? WHERE user_id = ? AND (photo_url IS NULL OR photo_url = "")',
            [acc.pet.photo_url, targetUserId]
          ).catch(() => {});
        }
      } catch (err) {
        allSucceeded = false;
        // Ignorar si las tablas aún no están migradas durante algún unit test aislado
      }
    }
    if (!env.isTest && allSucceeded) {
      this._defaultAccountsEnsured = true;
    }
  }

  async _ensurePetPhotoColumn() {
    if (this._photoColChecked) return;
    const alterStatements = [
      'ALTER TABLE user_pets ADD COLUMN photo_url TEXT',
      'ALTER TABLE user_vaults ADD COLUMN phone VARCHAR(64)',
      'ALTER TABLE user_vaults ADD COLUMN zone VARCHAR(120)',
      'ALTER TABLE user_vaults ADD COLUMN has_pet INTEGER DEFAULT 1',
      "ALTER TABLE user_vaults ADD COLUMN budget_level VARCHAR(32) DEFAULT 'medio'",
      'ALTER TABLE user_vaults ADD COLUMN interests_json TEXT',
      'ALTER TABLE user_vaults ADD COLUMN preferences_json TEXT'
    ];
    for (const sql of alterStatements) {
      await execute(sql).catch(() => {});
    }
    this._photoColChecked = true;
  }

  async _saveInitialUserVaultAndPet(userId, { phone = null, zone = null, hasPet = false, pet = null } = {}) {
    try {
      await this._ensurePetPhotoColumn();
      const hasPetFlag = hasPet ? 1 : 0;
      await execute(
        `INSERT INTO user_vaults (user_id, phone, zone, has_pet, budget_level, interests_json, preferences_json)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          userId,
          phone || null,
          zone || 'Barrio Escalante, San José',
          hasPetFlag,
          'medio',
          JSON.stringify(['Cafeterías de especialidad', 'Terrazas al aire libre']),
          JSON.stringify({
            notificacionesLluvia: true,
            notificacionesAcusticas: true,
            notificacionesEventos: false,
            compartirUbicacion: true
          })
        ]
      ).catch(() => {});

      const petName = pet?.name || pet?.nombre;
      if (hasPet && petName && String(petName).trim()) {
        const petId = pet.id || `pet_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
        const photoUrl = pet.foto || pet.photoUrl || pet.photo_url || pet.imagen || null;
        await execute(
          `INSERT INTO user_pets (id, user_id, name, species, breed, weight_kg, age_years, microchip_id, color_coat, allergies_text, photo_url)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            petId,
            userId,
            String(petName).trim(),
            pet.species || pet.especie || 'Canino',
            pet.breed || pet.raza || 'Mestizo',
            Number(pet.weight_kg || pet.pesoKg || 15),
            Number(pet.age_years || pet.edadAnos || 2),
            encryptColumnValue(pet.microchip_id || pet.microchipId || null),
            pet.color_coat || pet.colorManto || 'Variado',
            Array.isArray(pet.alergias) ? pet.alergias.join(', ') : (pet.allergies_text || pet.alergias || null),
            photoUrl
          ]
        ).catch(() => {});
      }
    } catch (_) {
      // Continuar de forma segura si la tabla aún no existe
    }
  }

  async _loadUserProfileDetails(userId) {
    try {
      await this._ensurePetPhotoColumn();
      const userRows = await query('SELECT password_hash FROM users WHERE id = ?', [userId]).catch(() => []);
      const passwordHash = userRows?.[0]?.password_hash || '';
      const vaultRows = await query('SELECT * FROM user_vaults WHERE user_id = ?', [userId]).catch(() => []);
      const petRows = await query('SELECT * FROM user_pets WHERE user_id = ? ORDER BY created_at ASC', [userId]).catch(() => []);
      const vault = vaultRows?.[0] || null;
      const primaryPet = petRows?.[0] || null;
      let prefs = {};
      if (vault?.preferences_json) {
        try {
          prefs = typeof vault.preferences_json === 'string'
            ? JSON.parse(vault.preferences_json)
            : (vault.preferences_json || {});
        } catch {}
      }

      const isGoogleOnlyHash = String(passwordHash).startsWith('GOOGLE_OAUTH_ONLY:');
      const isGoogleLinked =
        prefs.auth_provider === 'google' ||
        prefs.auth_provider === 'hybrid' ||
        Boolean(prefs.google_sub) ||
        Boolean(prefs.google_picture) ||
        isGoogleOnlyHash;
      const hasLocalPassword =
        prefs.has_local_password === true ||
        (!isGoogleOnlyHash && prefs.has_local_password !== false);

      return {
        phone: vault?.phone || null,
        zone: vault?.zone || 'San José, Costa Rica',
        picture: prefs.google_picture || null,
        auth_provider: prefs.auth_provider || (isGoogleOnlyHash ? 'google' : 'email'),
        authProvider: isGoogleLinked ? 'google' : 'local',
        has_local_password: hasLocalPassword,
        hasPassword: hasLocalPassword,
        google_linked: isGoogleLinked,
        hasPet: vault ? Boolean(vault.has_pet) : Boolean(primaryPet),
        pets: petRows || [],
        pet: primaryPet
          ? {
              id: primaryPet.id,
              nombre: primaryPet.name,
              especie: primaryPet.species || 'Canino',
              raza: primaryPet.breed || 'Mestizo',
              pesoKg: Number(primaryPet.weight_kg || 15),
              edadAnos: Number(primaryPet.age_years || 2),
              microchipId: decryptColumnValue(primaryPet.microchip_id) || '',
              colorManto: primaryPet.color_coat || 'Variado',
              foto: primaryPet.photo_url || null,
              photoUrl: primaryPet.photo_url || null,
              alergias: primaryPet.allergies_text
                ? String(primaryPet.allergies_text).split(',').map((s) => s.trim()).filter(Boolean)
                : []
            }
          : null
      };
    } catch (_) {
      return {
        phone: null,
        zone: 'San José, Costa Rica',
        picture: null,
        auth_provider: 'email',
        authProvider: 'local',
        has_local_password: true,
        hasPassword: true,
        google_linked: false,
        hasPet: false,
        pets: [],
        pet: null
      };
    }
  }

  async _saveRefreshToken(userId, refreshToken) {
    const tokenId = `rt_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().replace('T', ' ').slice(0, 19);

    try {
      await execute(`
        INSERT INTO refresh_tokens (id, user_id, token_hash, expires_at, revoked, created_at)
        VALUES (?, ?, ?, ?, FALSE, CURRENT_TIMESTAMP)
      `, [tokenId, userId, tokenHash, expiresAt]);
    } catch (dbErr) {
      // Ignorar si la tabla aún se está migrando
    }
  }

  async login(email, password, req = null) {
    await this.ensureDefaultAccounts();

    const normalizedEmail = String(email || '').trim().toLowerCase();
    const rows = await query('SELECT * FROM users WHERE LOWER(email) = ?', [normalizedEmail]);
    if (!rows || rows.length === 0) {
      throw new Error('INVALID_CREDENTIALS');
    }
    const user = rows[0];

    const { prefs: loginPrefs } = await this._loadVaultPreferences(user.id);
    if (loginPrefs.suspended === true) {
      throw new Error('ACCOUNT_SUSPENDED');
    }

    if (String(user.password_hash || '').startsWith('GOOGLE_OAUTH_ONLY:')) {
      throw new Error('GOOGLE_ACCOUNT_NO_PASSWORD');
    }

    if (!this.verifyPassword(password, user.password_hash)) {
      throw new Error('INVALID_CREDENTIALS');
    }

    // Auto-upgrade transparente de hashes legacy (SHA-256 / PBKDF2 / bcrypt cost < 12 / sin pepper)
    if (this._needsHashUpgrade(user.password_hash)) {
      const upgradedHash = this.hashPassword(password);
      await execute(
        'UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [upgradedHash, user.id]
      ).catch(() => {});
    }

    const tokenPayload = {
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    };

    const token = generateToken(tokenPayload, '2h');
    const refreshToken = generateRefreshToken(tokenPayload, '30d');

    await this._saveRefreshToken(user.id, refreshToken);

    await auditService.record({
      userId: user.id,
      action: 'USER_LOGIN',
      resource: 'users',
      resourceId: user.id,
      details: { email: user.email, role: user.role },
      req
    });

    const profileDetails = await this._loadUserProfileDetails(user.id);

    return {
      token,
      refresh_token: refreshToken,
      expires_in: 7200, // 2 horas
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        permissions: getPermissionsForRole(user.role),
        ...profileDetails
      }
    };
  }

  _isSafeGooglePictureUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') return false;
    try {
      const parsed = new URL(rawUrl.trim());
      return parsed.protocol === 'https:' && parsed.hostname.toLowerCase().endsWith('.googleusercontent.com');
    } catch {
      return false;
    }
  }

  async _getGoogleJwks({ fetchImpl = fetch, forceRefresh = false } = {}) {
    const now = Date.now();
    if (!forceRefresh && this._googleJwksCache && now - this._googleJwksCacheTs < 60 * 60 * 1000) {
      return this._googleJwksCache;
    }
    const resp = await fetchImpl('https://www.googleapis.com/oauth2/v3/certs', {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    });
    if (!resp.ok) throw new Error('GOOGLE_JWKS_UNAVAILABLE');
    const data = await resp.json();
    if (!Array.isArray(data?.keys) || data.keys.length === 0) {
      throw new Error('GOOGLE_JWKS_INVALID');
    }
    this._googleJwksCache = data.keys;
    this._googleJwksCacheTs = now;
    return this._googleJwksCache;
  }

  _consumeGoogleTokenOnce(token, expSec) {
    if (!this._consumedGoogleTokens) this._consumedGoogleTokens = new Map();
    const nowSec = Math.floor(Date.now() / 1000);
    if (this._consumedGoogleTokens.size > 500) {
      for (const [k, exp] of this._consumedGoogleTokens.entries()) {
        if (exp < nowSec) this._consumedGoogleTokens.delete(k);
      }
    }
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const prevExp = this._consumedGoogleTokens.get(tokenHash);
    if (prevExp && prevExp >= nowSec) {
      throw new Error('INVALID_GOOGLE_TOKEN');
    }
    this._consumedGoogleTokens.set(tokenHash, expSec > nowSec ? expSec : nowSec + 3600);
  }

  /**
   * Verifica un Google Identity Services ID Token localmente con llaves públicas JWKS (RS256)
   * + protección anti-replay, con respaldo automático a tokeninfo si es necesario.
   */
  async verifyGoogleIdToken(credential, { fetchImpl = fetch } = {}) {
    const clientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
    if (!clientId) {
      const err = new Error('GOOGLE_OAUTH_NOT_CONFIGURED');
      err.status = 503;
      throw err;
    }

    const token = String(credential || '').trim();
    if (!token || token.length < 20) {
      throw new Error('INVALID_GOOGLE_TOKEN');
    }

    let payload = null;
    const parts = token.split('.');

    // 1. Verificación criptográfica local RS256 con Google JWKS (recomendada para producción, <1 ms cacheada)
    if (parts.length === 3) {
      try {
        const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
        if (header?.alg !== 'RS256' || !header?.kid) {
          throw new Error('INVALID_GOOGLE_TOKEN');
        }
        let keys = await this._getGoogleJwks({ fetchImpl });
        let jwk = keys.find((k) => k.kid === header.kid);
        if (!jwk) {
          keys = await this._getGoogleJwks({ fetchImpl, forceRefresh: true });
          jwk = keys.find((k) => k.kid === header.kid);
        }
        if (jwk) {
          const publicKey = crypto.createPublicKey({ key: jwk, format: 'jwk' });
          const signingInput = Buffer.from(`${parts[0]}.${parts[1]}`, 'utf8');
          const signatureBuf = Buffer.from(parts[2], 'base64url');
          const validSig = crypto.verify('RSA-SHA256', signingInput, publicKey, signatureBuf);
          if (!validSig) {
            throw new Error('INVALID_GOOGLE_TOKEN');
          }
          payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
        }
      } catch (jwksErr) {
        if (jwksErr.message === 'INVALID_GOOGLE_TOKEN') throw jwksErr;
        // Fallback controlado a tokeninfo si JWKS no aplica (ej. pruebas con fetch mock de tokeninfo)
        payload = null;
      }
    }

    // 2. Respaldo oficial contra tokeninfo si no se verificó por JWKS
    if (!payload) {
      let resp;
      try {
        resp = await fetchImpl(
          `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(token)}`,
          { method: 'GET', headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(8000) }
        );
      } catch {
        throw new Error('GOOGLE_VERIFY_UNAVAILABLE');
      }

      if (!resp.ok) {
        throw new Error('INVALID_GOOGLE_TOKEN');
      }

      payload = await resp.json().catch(() => null);
      if (!payload || typeof payload !== 'object') {
        throw new Error('INVALID_GOOGLE_TOKEN');
      }
    }

    const validIssuers = new Set(['https://accounts.google.com', 'accounts.google.com']);
    const isVerified = payload.email_verified === true || payload.email_verified === 'true';
    const expSec = Number(payload.exp || 0);
    const nbfSec = Number(payload.nbf || 0);
    const nowSec = Math.floor(Date.now() / 1000);

    if (
      payload.aud !== clientId ||
      !validIssuers.has(String(payload.iss || '')) ||
      !isVerified ||
      !payload.email ||
      (expSec > 0 && expSec < nowSec) ||
      (nbfSec > 0 && nbfSec > nowSec + 60)
    ) {
      throw new Error('INVALID_GOOGLE_TOKEN');
    }

    // Protección Anti-Replay: cada ID Token de Google solo puede canjearse una vez
    this._consumeGoogleTokenOnce(token, expSec);

    return {
      sub: String(payload.sub || ''),
      email: String(payload.email).trim().toLowerCase(),
      name: String(payload.name || payload.given_name || String(payload.email).split('@')[0]).trim(),
      picture: this._isSafeGooglePictureUrl(payload.picture) ? payload.picture.trim() : null,
    };
  }

  async _loadVaultPreferences(userId) {
    try {
      const rows = await query('SELECT preferences_json FROM user_vaults WHERE user_id = ?', [userId]).catch(() => []);
      if (!rows || rows.length === 0) return { exists: false, prefs: {} };
      let prefs = {};
      try {
        prefs = typeof rows[0].preferences_json === 'string'
          ? JSON.parse(rows[0].preferences_json)
          : (rows[0].preferences_json || {});
      } catch {}
      return { exists: true, prefs };
    } catch (_) {
      return { exists: false, prefs: {} };
    }
  }

  async _saveGoogleMetadataToVault(userId, { pictureUrl = null, googleSub = null, isNewUser = false } = {}) {
    try {
      await this._ensurePetPhotoColumn();
      const { exists, prefs } = await this._loadVaultPreferences(userId);
      if (!exists) return;

      let changed = false;
      if (pictureUrl && this._isSafeGooglePictureUrl(pictureUrl) && prefs.google_picture !== pictureUrl) {
        prefs.google_picture = pictureUrl;
        changed = true;
      }
      if (googleSub && !prefs.google_sub) {
        prefs.google_sub = String(googleSub);
        changed = true;
      }
      if (isNewUser) {
        if (prefs.auth_provider !== 'google') {
          prefs.auth_provider = 'google';
          changed = true;
        }
        if (prefs.has_local_password !== false) {
          prefs.has_local_password = false;
          changed = true;
        }
      } else if (!prefs.auth_provider) {
        prefs.auth_provider = 'hybrid';
        prefs.has_local_password = true;
        changed = true;
      }

      if (!changed) return;
      await execute(
        'UPDATE user_vaults SET preferences_json = ? WHERE user_id = ?',
        [JSON.stringify(prefs), userId]
      ).catch(() => {});
    } catch (_) {}
  }

  async _markLocalPasswordSet(userId) {
    try {
      const { exists, prefs } = await this._loadVaultPreferences(userId);
      if (!exists) return;
      prefs.has_local_password = true;
      if (prefs.auth_provider === 'google') {
        prefs.auth_provider = 'hybrid';
      }
      await execute(
        'UPDATE user_vaults SET preferences_json = ? WHERE user_id = ?',
        [JSON.stringify(prefs), userId]
      ).catch(() => {});
    } catch (_) {}
  }

  /**
   * Inicia sesión o crea cuenta cliente con Google Identity Services (nunca eleva a admin).
   */
  async loginWithGoogle({ credential, termsVersion = '2026-11-v2', fetchImpl = fetch } = {}, req = null) {
    const gUser = await this.verifyGoogleIdToken(credential, { fetchImpl });
    const rows = await query('SELECT * FROM users WHERE LOWER(email) = ?', [gUser.email]);

    let user;
    let isNewUser = false;

    if (rows && rows.length > 0) {
      user = rows[0];
      const { prefs } = await this._loadVaultPreferences(user.id);
      if (prefs.suspended === true) {
        throw new Error('ACCOUNT_SUSPENDED');
      }
      if (prefs.google_sub && gUser.sub && String(prefs.google_sub) !== String(gUser.sub)) {
        throw new Error('GOOGLE_ACCOUNT_MISMATCH');
      }
    } else {
      isNewUser = true;
      const id = `usr_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
      const randomSecret = crypto.randomBytes(32).toString('hex');
      const passwordHash = `GOOGLE_OAUTH_ONLY:${this.hashPassword(randomSecret)}`;

      await execute(
        `INSERT INTO users (id, name, email, password_hash, role)
         VALUES (?, ?, ?, ?, 'client')`,
        [id, gUser.name, gUser.email, passwordHash]
      );
      await execute(
        `INSERT INTO user_roles (user_id, role_id) VALUES (?, 'role_client')`,
        [id]
      ).catch(() => {});

      const consentId = `cns_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
      await execute(
        `INSERT INTO user_consents
         (id, user_id, terms_version, privacy_accepted, cookies_preferences_json, ip_address, user_agent)
         VALUES (?, ?, ?, TRUE, NULL, ?, ?)`,
        [consentId, id, termsVersion, req?.socket?.remoteAddress || null, req?.headers?.['user-agent'] || null]
      ).catch(() => {});

      await this._saveInitialUserVaultAndPet(id, {
        phone: null,
        zone: 'San José, Costa Rica',
        hasPet: false,
        pet: null,
      }).catch(() => {});

      user = { id, name: gUser.name, email: gUser.email, role: 'client' };
    }

    await this._saveGoogleMetadataToVault(user.id, {
      pictureUrl: gUser.picture || null,
      googleSub: gUser.sub || null,
      isNewUser,
    });

    const tokenPayload = {
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    };

    const token = generateToken(tokenPayload, '2h');
    const refreshToken = generateRefreshToken(tokenPayload, '30d');
    await this._saveRefreshToken(user.id, refreshToken);

    await auditService.record({
      userId: user.id,
      action: isNewUser ? 'USER_REGISTER_GOOGLE' : 'USER_LOGIN_GOOGLE',
      resource: 'users',
      resourceId: user.id,
      details: { email: user.email, role: user.role, provider: 'google' },
      req,
    }).catch(() => {});

    if (isNewUser) {
      const welcomeTemplateId = parseInt(
        process.env.BREVO_WELCOME_TEMPLATE_ID || String(env.email?.welcomeTemplateId || '0'),
        10
      ) || null;
      emailClient.sendMail({
        to: user.email,
        toName: user.name,
        subject: '¡Bienvenido a Synodos Pet OS!',
        text: `¡Pura vida, ${user.name}! Tu cuenta en Synodos Pet OS con Google ya está activa. Explora terrazas pet-friendly, el Mapa GAM y el Copiloto Argos en ${env.frontendUrl}.`,
        html: this._buildWelcomeEmailHtml({
          name: user.name,
          authProvider: 'google',
          appUrl: env.frontendUrl,
        }),
        templateId: welcomeTemplateId,
        params: { NAME: user.name, APP_URL: env.frontendUrl },
        idempotencyKey: `welcome_google_${user.id}`,
        tags: ['auth', 'welcome', 'google'],
      }).catch((mailErr) => {
        console.warn('[Auth] No se pudo enviar correo de bienvenida Google:', mailErr.message);
      });
    }

    const profileDetails = await this._loadUserProfileDetails(user.id);
    return {
      token,
      refresh_token: refreshToken,
      expires_in: 7200,
      is_new_user: isNewUser,
      auth_provider: 'google',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        picture: gUser.picture,
        permissions: getPermissionsForRole(user.role),
        ...profileDetails,
      },
    };
  }

  async register({
    name,
    email,
    password,
    role = 'client',
    phone = null,
    zone = null,
    hasPet = false,
    pet = null,
    termsVersion = '2026-11-v2',
    cookiesPreferences = null,
  }, req = null) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const cleanName = String(name || '').trim();
    // El registro público siempre asigna 'client' (o 'business_owner'); nunca 'admin'
    const safeRole = role === 'business_owner' ? 'business_owner' : 'client';

    const existing = await query('SELECT id FROM users WHERE LOWER(email) = ?', [normalizedEmail]);
    if (existing && existing.length > 0) {
      throw new Error('EMAIL_ALREADY_REGISTERED');
    }

    const id = `usr_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const bcryptHash = this.hashPassword(password || 'secret');

    await execute(
      `INSERT INTO users (id, name, email, password_hash, role)
       VALUES (?, ?, ?, ?, ?)`,
      [id, cleanName, normalizedEmail, bcryptHash, safeRole]
    );

    // Relación 3FN en user_roles + registro de consentimiento Ley N.º 8968
    await execute(
      `INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)`,
      [id, `role_${safeRole}`]
    ).catch(() => {});

    const consentId = `cns_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const ipAddress = req?.socket?.remoteAddress || null;
    const userAgent = req?.headers?.['user-agent'] || null;
    await execute(
      `INSERT INTO user_consents
       (id, user_id, terms_version, privacy_accepted, cookies_preferences_json, ip_address, user_agent)
       VALUES (?, ?, ?, TRUE, ?, ?, ?)`,
      [
        consentId,
        id,
        termsVersion,
        cookiesPreferences ? JSON.stringify(cookiesPreferences) : null,
        ipAddress,
        userAgent,
      ]
    ).catch(() => {});

    const hasPetEffective = Boolean(hasPet && (pet?.name || pet?.nombre));
    await this._saveInitialUserVaultAndPet(id, {
      phone,
      zone,
      hasPet: hasPetEffective,
      pet
    });

    const tokenPayload = { id, email: normalizedEmail, role: safeRole, name: cleanName };
    const token = generateToken(tokenPayload, '2h');
    const refreshToken = generateRefreshToken(tokenPayload, '30d');

    await this._saveRefreshToken(id, refreshToken);

    await auditService.record({
      userId: id,
      action: 'USER_REGISTERED',
      resource: 'users',
      resourceId: id,
      details: { name: cleanName, email: normalizedEmail, role: safeRole, hasPet: hasPetEffective },
      req
    });

    const profileDetails = await this._loadUserProfileDetails(id);

    // Correo de bienvenida no bloqueante (Brevo en producción / local en dev-test)
    const welcomeTemplateId = parseInt(
      process.env.BREVO_WELCOME_TEMPLATE_ID || String(env.email?.welcomeTemplateId || '0'),
      10
    ) || null;
    emailClient.sendMail({
      to: normalizedEmail,
      toName: cleanName,
      subject: '¡Bienvenido a Synodos Pet OS!',
      text: `¡Pura vida, ${cleanName}! Tu cuenta en Synodos Pet OS ya está activa. Explora terrazas pet-friendly, el Mapa GAM y el Copiloto Argos en ${env.frontendUrl}.`,
      html: this._buildWelcomeEmailHtml({
        name: cleanName,
        authProvider: 'email',
        appUrl: env.frontendUrl,
      }),
      templateId: welcomeTemplateId,
      params: { NAME: cleanName, APP_URL: env.frontendUrl },
      idempotencyKey: `welcome_${id}`,
      tags: ['auth', 'welcome'],
    }).catch((mailErr) => {
      console.warn('[Auth] No se pudo enviar correo de bienvenida:', mailErr.message);
    });

    return {
      token,
      refresh_token: refreshToken,
      expires_in: 7200,
      user: {
        id,
        name: cleanName,
        email: normalizedEmail,
        role: safeRole,
        permissions: getPermissionsForRole(safeRole),
        ...profileDetails
      }
    };
  }

  async refreshSession(refreshToken, req = null) {
    if (!refreshToken) {
      throw new Error('REFRESH_TOKEN_REQUIRED');
    }

    const decoded = verifyToken(refreshToken);
    if (!decoded || !decoded.is_refresh) {
      throw new Error('INVALID_REFRESH_TOKEN');
    }

    const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
    const lockClause = ['postgres', 'mysql'].includes(getDialect()) ? ' FOR UPDATE' : '';
    const rotated = await transaction(async (tx) => {
      const rows = await tx.query(
        `SELECT id, user_id FROM refresh_tokens
         WHERE token_hash = ? AND revoked = FALSE AND expires_at > CURRENT_TIMESTAMP${lockClause}`,
        [tokenHash]
      );
      if (!rows || rows.length !== 1 || String(rows[0].user_id) !== String(decoded.id)) {
        throw new Error('INVALID_REFRESH_TOKEN');
      }

      const users = await tx.query(
        `SELECT id, email, name, role, password_hash FROM users WHERE id = ?`,
        [decoded.id]
      );
      const user = users?.[0];
      if (!user || user.password_hash === 'ACCOUNT_DELETED_REVOKED') {
        throw new Error('INVALID_REFRESH_TOKEN');
      }

      const tokenPayload = {
        id: user.id,
        email: user.email,
        role: user.role || 'client',
        name: user.name,
      };
      const newAccessToken = generateToken(tokenPayload, '2h');
      const newRefreshToken = generateRefreshToken(tokenPayload, '30d');
      const newTokenId = `rt_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
      const newTokenHash = crypto.createHash('sha256').update(newRefreshToken).digest('hex');
      const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        .toISOString().replace('T', ' ').slice(0, 19);

      await tx.execute(
        'UPDATE refresh_tokens SET revoked = TRUE WHERE id = ? AND revoked = FALSE',
        [rows[0].id]
      );
      await tx.execute(
        `INSERT INTO refresh_tokens (id, user_id, token_hash, expires_at, revoked, created_at)
         VALUES (?, ?, ?, ?, FALSE, CURRENT_TIMESTAMP)`,
        [newTokenId, user.id, newTokenHash, expiresAt]
      );

      return { tokenPayload, newAccessToken, newRefreshToken };
    });

    await auditService.record({
      userId: rotated.tokenPayload.id,
      action: 'TOKEN_REFRESHED',
      resource: 'auth',
      resourceId: rotated.tokenPayload.id,
      details: { rotated: true },
      req
    });

    return {
      token: rotated.newAccessToken,
      refresh_token: rotated.newRefreshToken,
      expires_in: 7200,
      user: {
        ...rotated.tokenPayload,
        permissions: getPermissionsForRole(rotated.tokenPayload.role),
      }
    };
  }

  async logout(refreshToken, req = null) {
    if (refreshToken) {
      const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
      await execute('UPDATE refresh_tokens SET revoked = TRUE WHERE token_hash = ?', [tokenHash]);
    }

    const authHeader = req?.headers?.authorization || req?.headers?.Authorization;
    if (authHeader) {
      revokeAccessToken(authHeader);
    }

    if (req?.user?.id) {
      await auditService.record({
        userId: req.user.id,
        action: 'USER_LOGOUT',
        resource: 'users',
        resourceId: req.user.id,
        req
      });
    }

    return { success: true, access_token_revoked: Boolean(authHeader), message: 'Sesión cerrada correctamente' };
  }

  async purgeExpiredRefreshTokens() {
    const nowSql = new Date().toISOString().replace('T', ' ').slice(0, 19);
    await execute(
      `DELETE FROM refresh_tokens WHERE revoked = TRUE OR expires_at < ?`,
      [nowSql]
    );
    return { purged_at: nowSql };
  }

  /**
   * Flujo de recuperación de contraseña (genera token temporal de 15 min hasheado en BD)
   */
  async forgotPassword(email, req = null) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const rows = await query('SELECT id, name, email FROM users WHERE LOWER(email) = ?', [normalizedEmail]);

    // Respuesta neutra para no revelar si el correo existe en producción
    if (!rows || rows.length === 0) {
      return {
        sent: true,
        expires_in_minutes: 15,
        message: 'Si el correo está registrado, recibirás instrucciones para restablecer tu contraseña.'
      };
    }

    const user = rows[0];
    // Código seguro de 8 caracteres sensibles a mayúsculas/minúsculas (sin 0/O/1/I/l) en formato estricto XXXX-XXXX (~111 billones de combinaciones)
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
    let rawChars = '';
    for (let i = 0; i < 8; i += 1) {
      rawChars += alphabet[crypto.randomInt(0, alphabet.length)];
    }
    const rawToken = `${rawChars.slice(0, 4)}-${rawChars.slice(4)}`;
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const tokenId = `prt_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString().replace('T', ' ').slice(0, 19);

    // Keep the previous code valid until Brevo accepts the new recovery email.
    await execute(
      `INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at)
       VALUES (?, ?, ?, ?)`,
      [tokenId, user.id, tokenHash, expiresAt]
    );

    const emailIdempotencyKey = `password_reset_${tokenId}`;
    const resetSubject = 'Recuperación de contraseña — Synodos Pet OS';
    const resetUrl = `${env.frontendUrl}/acceso?reset_token=${encodeURIComponent(rawToken)}&email=${encodeURIComponent(user.email)}`;
    const resetText = [
      `Hola ${user.name || 'explorador'},`,
      '',
      'Solicitaste restablecer tu contraseña en Synodos Pet OS.',
      `Tu código temporal (válido por 15 minutos) es: ${rawToken}`,
      '',
      `Ingresa a ${resetUrl} para completar el cambio.`,
      'Si no realizaste esta solicitud, puedes ignorar este correo de forma segura.'
    ].join('\n');

    const safeName = String(user.name || 'explorador')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    const resetHtml = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; background: #0f172a; color: #f8fafc; border-radius: 16px;">
        <h2 style="margin: 0 0 12px; color: #38bdf8;">Synodos Pet OS</h2>
        <p style="margin: 0 0 16px; color: #cbd5e1;">Hola <strong>${safeName}</strong>, solicitaste restablecer tu contraseña.</p>
        <p style="margin: 0 0 8px; font-size: 13px; color: #94a3b8;">Tu código temporal (válido por 15 minutos):</p>
        <div style="padding: 14px 16px; background: #1e293b; border: 1px solid #334155; border-radius: 10px; font-family: monospace; font-size: 16px; letter-spacing: 1px; color: #f8fafc; word-break: break-all;">
          ${rawToken}
        </div>
        <p style="margin: 18px 0 0; font-size: 12px; color: #94a3b8;">Si no realizaste esta solicitud, puedes ignorar este correo.</p>
      </div>
    `.trim();

    // Production queues an encrypted payload; local runs keep direct delivery.
    const resetTemplateId = parseInt(
      process.env.BREVO_RESET_TEMPLATE_ID || String(env.email?.resetTemplateId || '0'),
      10
    ) || null;
    let emailAccepted = false;
    if (env.isProd) {
      try {
        await notificationService.queuePasswordResetEmail({
          userId: user.id,
          tokenId,
          recipientEmail: user.email,
          name: user.name || 'explorador',
          resetCode: rawToken,
          resetUrl,
          templateId: resetTemplateId,
        });
        emailAccepted = true;
      } catch (queueErr) {
        await execute(
          `UPDATE password_reset_tokens SET used_at = CURRENT_TIMESTAMP WHERE id = ? AND used_at IS NULL`,
          [tokenId]
        ).catch((cleanupErr) => {
          console.error('[Auth] Could not invalidate the unqueued recovery code:', cleanupErr.message);
        });
        console.warn('[Auth] Could not queue password recovery email:', queueErr.message);
      }
    } else {
      try {
        await emailClient.sendMail({
          to: user.email,
          toName: user.name || '',
          subject: resetSubject,
          text: resetText,
          html: resetHtml,
          templateId: resetTemplateId,
          params: {
            NAME: user.name || 'explorador',
            RESET_CODE: rawToken,
            RESET_URL: resetUrl,
          },
          idempotencyKey: emailIdempotencyKey,
          tags: ['auth', 'password-reset'],
        });
        emailAccepted = true;
      } catch (mailErr) {
        await execute(
          `UPDATE password_reset_tokens SET used_at = CURRENT_TIMESTAMP WHERE id = ? AND used_at IS NULL`,
          [tokenId]
        ).catch((cleanupErr) => {
          console.error('[Auth] Could not invalidate the unsent recovery code:', cleanupErr.message);
        });
        console.warn('[Auth] Password recovery email failed:', mailErr.message);
      }
    }

    if (emailAccepted && this._resetFailCounts) {
      this._resetFailCounts.delete(user.id);
    }

    if (emailAccepted && !env.isProd) {
      await execute(
        `UPDATE password_reset_tokens SET used_at = CURRENT_TIMESTAMP
         WHERE user_id = ? AND id <> ? AND used_at IS NULL`,
        [user.id, tokenId]
      ).catch((invalidateErr) => {
        console.warn('[Auth] Could not invalidate earlier recovery codes:', invalidateErr.message);
      });
    }

    await auditService.record({
      userId: user.id,
      action: !emailAccepted
        ? 'PASSWORD_RESET_EMAIL_FAILED'
        : (env.isProd ? 'PASSWORD_RESET_EMAIL_QUEUED' : 'PASSWORD_RESET_REQUESTED'),
      resource: 'password_reset_tokens',
      resourceId: emailAccepted ? tokenId : undefined,
      details: emailAccepted
        ? { expires_at: expiresAt, queued: env.isProd }
        : { token_invalidated: true },
      req
    }).catch(() => {});

    const response = {
      sent: true,
      expires_in_minutes: 15,
      message: 'Si el correo está registrado, recibirás instrucciones para restablecer tu contraseña.'
    };
    if (!env.isProd && emailAccepted) {
      response.dev_reset_token = rawToken;
    }
    return response;
  }

  async resetPassword({ email, token, newPassword }, req = null) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const userRows = await query('SELECT id, email, name FROM users WHERE LOWER(email) = ?', [normalizedEmail]);
    if (!userRows || userRows.length === 0) {
      throw new Error('INVALID_RESET_TOKEN');
    }
    const user = userRows[0];
    const cleanToken = String(token || '').trim();
    const tokenHash = crypto.createHash('sha256').update(cleanToken).digest('hex');
    const nowSql = new Date().toISOString().replace('T', ' ').slice(0, 19);

    const tokenRows = await query(
      `SELECT id, expires_at, used_at FROM password_reset_tokens
       WHERE user_id = ? AND token_hash = ? AND used_at IS NULL
       ORDER BY created_at DESC LIMIT 1`,
      [user.id, tokenHash]
    );

    if (!tokenRows || tokenRows.length === 0) {
      if (!this._resetFailCounts) this._resetFailCounts = new Map();
      const fails = (this._resetFailCounts.get(user.id) || 0) + 1;
      this._resetFailCounts.set(user.id, fails);
      // Tras 5 intentos fallidos, quemar todos los códigos activos del usuario para frenar fuerza bruta
      if (fails >= 5) {
        await execute(
          `UPDATE password_reset_tokens SET used_at = CURRENT_TIMESTAMP WHERE user_id = ? AND used_at IS NULL`,
          [user.id]
        ).catch(() => {});
        this._resetFailCounts.delete(user.id);
      }
      throw new Error('INVALID_RESET_TOKEN');
    }
    if (this._resetFailCounts) {
      this._resetFailCounts.delete(user.id);
    }

    const record = tokenRows[0];
    const expiresStr = record.expires_at instanceof Date
      ? record.expires_at.toISOString().replace('T', ' ').slice(0, 19)
      : String(record.expires_at);
    if (expiresStr < nowSql) {
      throw new Error('EXPIRED_RESET_TOKEN');
    }

    const newHash = this.hashPassword(newPassword);
    await execute(
      'UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [newHash, user.id]
    );
    await this._markLocalPasswordSet(user.id);
    await execute(
      'UPDATE password_reset_tokens SET used_at = CURRENT_TIMESTAMP WHERE id = ?',
      [record.id]
    );
    await execute(
      'UPDATE refresh_tokens SET revoked = TRUE WHERE user_id = ?',
      [user.id]
    ).catch(() => {});
    await revokeAllUserAccessTokens(user.id);

    await auditService.record({
      userId: user.id,
      action: 'PASSWORD_RESET_COMPLETED',
      resource: 'users',
      resourceId: user.id,
      details: { sessions_revoked: true },
      req
    }).catch(() => {});

    const changedAt = new Date().toLocaleString('es-CR', { timeZone: 'America/Costa_Rica' });
    emailClient.sendMail({
      to: user.email,
      toName: user.name || '',
      subject: 'Tu contraseña de Synodos Pet OS fue actualizada',
      text: `Hola ${user.name || 'explorador'}, confirmamos que tu contraseña de Synodos Pet OS fue actualizada (${changedAt}) y cerramos todas tus sesiones anteriores por seguridad.`,
      html: this._buildPasswordChangedEmailHtml({
        name: user.name || 'explorador',
        changedAt,
        appUrl: env.frontendUrl,
      }),
      idempotencyKey: `pwd_changed_${record.id}`,
      tags: ['auth', 'security', 'password-changed'],
    }).catch((mailErr) => {
      console.warn('[Auth] No se pudo enviar alerta de cambio de contraseña:', mailErr.message);
    });

    return {
      reset: true,
      sessions_revoked: true,
      message: 'Contraseña actualizada correctamente. Inicia sesión con tu nueva clave.'
    };
  }

  /**
   * Establece por primera vez una contraseña local para cuentas vinculadas con Google (sin pedir contraseña previa)
   * o cambia la contraseña existente si el usuario ya tenía una configurada.
   */
  async setOrChangePassword(userId, { newPassword, currentPassword = '' } = {}, req = null) {
    const rows = await query('SELECT id, email, name, password_hash FROM users WHERE id = ?', [userId]);
    if (!rows || rows.length === 0) {
      throw new Error('USER_NOT_FOUND');
    }
    const user = rows[0];
    const { exists, prefs } = await this._loadVaultPreferences(user.id);
    const isGoogleOnlyHash = String(user.password_hash || '').startsWith('GOOGLE_OAUTH_ONLY:');
    const hasLocalPassword =
      prefs.has_local_password === true ||
      (!isGoogleOnlyHash && prefs.has_local_password !== false);

    if (hasLocalPassword) {
      if (!currentPassword || !this.verifyPassword(currentPassword, user.password_hash)) {
        throw new Error('INVALID_CURRENT_PASSWORD');
      }
    }

    const strength = this.validatePasswordStrength(newPassword);
    if (!strength.valid) {
      const err = new Error(strength.message);
      err.code = 'WEAK_PASSWORD';
      throw err;
    }

    const newHash = this.hashPassword(newPassword);
    await execute(
      'UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [newHash, user.id]
    );

    if (exists) {
      await this._markLocalPasswordSet(user.id);
    } else {
      await this._saveInitialUserVaultAndPet(user.id, {}).catch(() => {});
      await this._markLocalPasswordSet(user.id);
    }

    await auditService.record({
      userId: user.id,
      action: hasLocalPassword ? 'USER_PASSWORD_CHANGED' : 'USER_PASSWORD_SET_FROM_GOOGLE',
      resource: 'users',
      resourceId: user.id,
      details: { had_password: hasLocalPassword },
      req
    }).catch(() => {});

    const changedAt = new Date().toLocaleString('es-CR', { timeZone: 'America/Costa_Rica' });
    emailClient.sendMail({
      to: user.email,
      toName: user.name || '',
      subject: hasLocalPassword
        ? 'Tu contraseña de Synodos Pet OS fue actualizada'
        : 'Contraseña agregada a tu cuenta de Synodos Pet OS',
      text: `Hola ${user.name || 'explorador'}, tu contraseña local de Synodos Pet OS quedó configurada correctamente (${changedAt}).`,
      html: this._buildPasswordChangedEmailHtml({
        name: user.name || 'explorador',
        changedAt,
        appUrl: env.frontendUrl,
      }),
      idempotencyKey: `pwd_set_${user.id}_${Date.now()}`,
      tags: ['auth', 'security', 'set-password'],
    }).catch((mailErr) => {
      console.warn('[Auth] No se pudo enviar confirmación de contraseña:', mailErr.message);
    });

    return {
      updated: true,
      has_password: true,
      hasPassword: true,
      has_local_password: true,
      message: hasLocalPassword
        ? 'Tu contraseña se ha actualizado correctamente.'
        : 'Contraseña agregada con éxito. Ahora puedes iniciar sesión tanto con Google como con tu correo y contraseña.'
    };
  }

  /**
   * Baja del sistema y eliminación/anonimización de datos personales (Ley N.º 8968 CR)
   */
  async deleteAccount(
    userId,
    { password = '', confirmEmail = '', googleCredential = null, reason = 'Solicitud del titular (Ley N.º 8968)', fetchImpl = fetch } = {},
    req = null
  ) {
    const rows = await query('SELECT id, email, name, password_hash FROM users WHERE id = ?', [userId]);
    if (!rows || rows.length === 0) {
      throw new Error('USER_NOT_FOUND');
    }
    const user = rows[0];
    const { prefs } = await this._loadVaultPreferences(user.id);
    const isGoogleOnlyHash = String(user.password_hash || '').startsWith('GOOGLE_OAUTH_ONLY:');
    const hasLocalPassword =
      prefs.has_local_password === true ||
      (!isGoogleOnlyHash && prefs.has_local_password !== false);

    if (googleCredential) {
      const gUser = await this.verifyGoogleIdToken(googleCredential, { fetchImpl });
      const emailMatches = gUser.email === String(user.email || '').trim().toLowerCase();
      const subMatches = !prefs.google_sub || String(prefs.google_sub) === String(gUser.sub);
      if (!emailMatches || !subMatches) {
        throw new Error('GOOGLE_ACCOUNT_MISMATCH');
      }
    } else if (!hasLocalPassword) {
      const userEmailNorm = String(user.email || '').trim().toLowerCase();
      const candidateConfirm = String(confirmEmail || '').trim().toLowerCase();
      if (candidateConfirm) {
        if (candidateConfirm !== userEmailNorm && candidateConfirm !== 'eliminar') {
          throw new Error('INVALID_EMAIL_CONFIRMATION');
        }
      } else {
        throw new Error('GOOGLE_REAUTH_REQUIRED');
      }
    } else if (!password || !this.verifyPassword(password, user.password_hash)) {
      throw new Error('INVALID_CREDENTIALS');
    }

    const reqId = `del_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const originalEmail = user.email;
    const anonymizedEmail = `deleted_${user.id}@anonymized.gotox.local`;
    const retainedSummary = 'Registros inmutables de auditoría (audit_trail / audit_chain_ledger) conservados de forma anonimizada por obligación legal.';

    // Ejecutar la baja como una sola operación: cualquier error revierte los borrados y
    // evita registrar la solicitud como completada si quedan datos personales.
    await transaction(async (tx) => {
      await tx.execute(
        `INSERT INTO data_deletion_requests
         (id, user_id, email, reason, status, retained_legal_summary, processed_at)
         VALUES (?, ?, ?, ?, 'processing', ?, NULL)`,
        [reqId, user.id, anonymizedEmail, reason, retainedSummary]
      );

      await tx.execute('DELETE FROM user_pets WHERE user_id = ?', [user.id]);
      await tx.execute('DELETE FROM user_vaults WHERE user_id = ?', [user.id]);
      await tx.execute('DELETE FROM refresh_tokens WHERE user_id = ?', [user.id]);
      await tx.execute('DELETE FROM password_reset_tokens WHERE user_id = ?', [user.id]);
      await tx.execute('DELETE FROM user_roles WHERE user_id = ?', [user.id]);
      await tx.execute('DELETE FROM ai_chat_messages WHERE user_id = ?', [user.id]);
      await tx.execute('DELETE FROM game_reward_transactions WHERE user_id = ?', [user.id]).catch(() => {});
      await tx.execute('DELETE FROM game_reward_daily_claims WHERE user_id = ?', [user.id]).catch(() => {});
      await tx.execute('DELETE FROM game_reward_unlocks WHERE user_id = ?', [user.id]).catch(() => {});
      await tx.execute('DELETE FROM game_reward_ledger WHERE user_id = ?', [user.id]).catch(() => {});
      await tx.execute('DELETE FROM user_mobility_logs WHERE user_id = ?', [user.id]);
      await tx.execute('DELETE FROM push_subscriptions WHERE user_id = ?', [user.id]);
      await tx.execute(
        `UPDATE user_consents
         SET cookies_preferences_json = NULL, ip_address = NULL, user_agent = NULL
         WHERE user_id = ?`,
        [user.id]
      );
      await tx.execute('UPDATE ai_interaction_logs SET invoked_by = NULL WHERE invoked_by = ?', [user.id]);

      // Anonimizar la fila principal para preservar integridad referencial de auditoría.
      await tx.execute(
        `UPDATE users
         SET name = 'Usuario Eliminado (Ley 8968)',
             email = ?,
             password_hash = 'ACCOUNT_DELETED_REVOKED',
             role = 'guest',
             updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [anonymizedEmail, user.id]
      );
      const anonymizedRows = await tx.query(
        'SELECT id FROM users WHERE id = ? AND email = ?',
        [user.id, anonymizedEmail]
      );
      if (!anonymizedRows || anonymizedRows.length === 0) {
        throw new Error('ACCOUNT_ANONYMIZATION_FAILED');
      }

      await tx.execute(
        `UPDATE data_deletion_requests
         SET status = 'completed', processed_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [reqId]
      );
    });
    await revokeAllUserAccessTokens(user.id);

    const deletionSubject = 'Confirmación de eliminación de datos personales (Ley N.º 8968) — Synodos';
    const deletionText = `Tu solicitud (${reqId}) fue procesada. Tus datos personales y sesiones en Synodos Pet OS fueron eliminados/anonimizados conforme a la Ley N.º 8968 de Costa Rica.`;
    const processedAtCr = new Date().toLocaleString('es-CR', { timeZone: 'America/Costa_Rica' });
    emailClient.sendMail({
      to: originalEmail,
      toName: user.name || '',
      subject: deletionSubject,
      text: deletionText,
      html: this._buildAccountDeletedEmailHtml({
        name: user.name || 'titular',
        requestId: reqId,
        processedAt: processedAtCr,
      }),
      idempotencyKey: `account_deleted_${reqId}`,
      tags: ['auth', 'ley8968', 'account-deleted'],
    }).catch((mailErr) => {
      console.warn('[Auth] No se pudo enviar comprobante de baja Ley 8968:', mailErr.message);
    });

    await auditService.record({
      userId: user.id,
      action: 'ACCOUNT_DELETED_LEY_8968',
      resource: 'data_deletion_requests',
      resourceId: reqId,
      details: { anonymized: true },
      req
    }).catch(() => {});

    return {
      request_id: reqId,
      status: 'completed',
      deleted_or_anonymized: ['users', 'user_pets', 'user_vaults', 'refresh_tokens', 'password_reset_tokens', 'user_roles', 'ai_chat_messages', 'game_reward_transactions', 'game_reward_daily_claims', 'game_reward_unlocks', 'game_reward_ledger', 'user_mobility_logs', 'push_subscriptions', 'user_consents', 'ai_interaction_logs'],
      retained_legal_summary: retainedSummary,
      processed_at: new Date().toISOString()
    };
  }

  async createGuestSession(alias = '') {
    const guestId = `gst_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const guestAlias = alias && alias.trim() ? alias.trim() : `Invitado-${crypto.randomBytes(2).toString('hex')}`;
    const guestToken = `gst_tok_${crypto.randomBytes(16).toString('hex')}`;

    return {
      guest_id: guestId,
      guest_name: guestAlias,
      guest_token: guestToken,
      role: 'guest',
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
    };
  }

  async getMe(authHeader = '', guestToken = '') {
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const rawToken = authHeader.replace(/^Bearer\s+/, '');
      const decoded = verifyToken(rawToken);
      const tokenIssuedMs = Number(decoded?.issued_at_ms) || (Number(decoded?.iat) * 1000) || 0;
      const revoked = decoded?.id
        ? await isUserAccessTokenRevoked(decoded.id, tokenIssuedMs)
        : false;
      if (decoded && !decoded.is_refresh && !revoked) {
        let userRecord = {
          id: decoded.id,
          name: decoded.name,
          email: decoded.email,
          role: decoded.role || 'client',
        };

        try {
          const rows = await query(
            'SELECT id, name, email, role, gps_trust_score FROM users WHERE id = ?',
            [decoded.id]
          );
          if (rows && rows.length > 0) {
            userRecord = rows[0];
          }
        } catch (dbErr) {
          // Mantener datos del JWT si la consulta no aplica en este contexto
        }

        const profileDetails = await this._loadUserProfileDetails(userRecord.id);

        return {
          authenticated: true,
          type: 'registered_user',
          user: {
            ...userRecord,
            permissions: getPermissionsForRole(userRecord.role),
            ...profileDetails
          }
        };
      }
    }

    if (guestToken) {
      return {
        authenticated: true,
        type: 'guest_session',
        user: {
          id: guestToken,
          name: 'Invitado Temporal',
          role: 'guest',
          permissions: getPermissionsForRole('guest'),
        }
      };
    }

    return {
      authenticated: false,
      type: 'anonymous',
      user: null,
      permissions: [],
    };
  }

  async ensureBootstrapAdmin({
    email = env.adminBootstrap.email,
    password = env.adminBootstrap.password,
    name = env.adminBootstrap.name,
  } = {}) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const rawPassword = String(password || '');
    const cleanName = String(name || 'Admin Sistema GoToX').trim();

    if (!normalizedEmail || !rawPassword) {
      return { skipped: true, reason: 'ADMIN_BOOTSTRAP_NOT_CONFIGURED' };
    }

    const existing = await query('SELECT id, role, password_hash FROM users WHERE LOWER(email) = ?', [normalizedEmail]);
    const pbkdf2Hash = this.hashPassword(rawPassword);

    if (!existing || existing.length === 0) {
      const id = `usr_admin_${crypto.randomBytes(4).toString('hex')}`;
      await execute(
        `INSERT INTO users (id, name, email, password_hash, role, gps_trust_score)
         VALUES (?, ?, ?, ?, 'admin', 100)`,
        [id, cleanName, normalizedEmail, pbkdf2Hash]
      );
      return { created: true, updated: false, id, email: normalizedEmail, role: 'admin' };
    }

    const current = existing[0];
    const hasPlaceholderHash = String(current.password_hash || '').startsWith('$2b$10$ephemeral_hash_');

    if (current.role !== 'admin' || hasPlaceholderHash) {
      await execute(
        `UPDATE users SET role = 'admin', password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
        [hasPlaceholderHash ? pbkdf2Hash : current.password_hash, current.id]
      );
      return { created: false, updated: true, id: current.id, email: normalizedEmail, role: 'admin' };
    }

    return { created: false, updated: false, id: current.id, email: normalizedEmail, role: 'admin' };
  }

  _buildWelcomeEmailHtml({ name = 'explorador', authProvider = 'email', appUrl = env.frontendUrl } = {}) {
    const safeName = String(name || 'explorador')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
    const safeAppUrl = String(appUrl || 'http://localhost:5173').replace(/"/g, '%22');
    const logoUrl = 'https://hnnnreowlbtqqjhpmdvd.supabase.co/storage/v1/object/public/gotox-place-photos-public/brand/synodos-logo.jpg';
    const providerBadge = authProvider === 'google'
      ? 'CUENTA ACTIVADA CON GOOGLE'
      : 'CUENTA ACTIVADA';
    const introCopy = authProvider === 'google'
      ? 'Tu cuenta en <strong>Synodos Pet OS</strong> vinculada con Google ya está lista para explorar Costa Rica junto a tu mascota.'
      : 'Tu cuenta en <strong>Synodos Pet OS</strong> ya está activa y lista para explorar Costa Rica junto a tu mascota.';

    return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Bienvenido a Synodos Pet OS</title>
</head>
<body style="margin:0;padding:24px 12px;background-color:#F6F1F4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1F2937;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">
    Tu cuenta ya está activa: explora terrazas pet-friendly verificadas, el Mapa GAM y el Copiloto Argos IA.&nbsp;&zwnj;&nbsp;&zwnj;
  </div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:580px;margin:0 auto;">
    <tr>
      <td style="background:#FFFFFF;border-radius:20px;overflow:hidden;border:1px solid #E9D8E1;box-shadow:0 12px 30px rgba(80,18,40,0.08);">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:linear-gradient(135deg,#501228 0%,#6F1D3A 100%);background-color:#501228;">
          <tr>
            <td style="padding:28px 30px 24px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td width="58" valign="middle" style="padding-right:14px;">
                    <img src="${logoUrl}" alt="Synodos Pet OS" width="52" height="52" style="display:block;border-radius:14px;border:2px solid rgba(255,255,255,0.28);background:#FFFFFF;object-fit:cover;" />
                  </td>
                  <td valign="middle">
                    <div style="display:inline-block;background:rgba(29,164,129,0.22);color:#A7F3D0;font-size:11px;font-weight:700;letter-spacing:0.08em;padding:4px 10px;border-radius:999px;margin-bottom:6px;">
                      ${providerBadge}
                    </div>
                    <h1 style="margin:0;color:#FFFFFF;font-size:23px;line-height:1.25;font-weight:800;">
                      ¡Pura vida, ${safeName}!
                    </h1>
                    <p style="margin:4px 0 0;color:#F3D5E0;font-size:13px;">
                      Synodos Pet OS · Costa Rica
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
        <div style="height:4px;background:#1DA481;font-size:0;line-height:0;">&nbsp;</div>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
          <tr>
            <td style="padding:28px 30px 24px;">
              <p style="margin:0 0 18px;font-size:15px;line-height:1.65;color:#374151;">
                ${introCopy}
              </p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-bottom:22px;">
                <tr>
                  <td style="padding:12px 14px;background:#FAF6F8;border:1px solid #EFE2E8;border-radius:12px;">
                    <div style="font-size:13.5px;font-weight:700;color:#501228;margin-bottom:4px;">Terrazas pet-friendly verificadas</div>
                    <div style="font-size:13px;color:#4B5563;line-height:1.5;">Descubre cafeterías, restaurantes y parques con políticas claras para perros y gatos en el GAM.</div>
                  </td>
                </tr>
                <tr><td style="height:10px;font-size:0;line-height:0;">&nbsp;</td></tr>
                <tr>
                  <td style="padding:12px 14px;background:#F2FBF8;border:1px solid #D1F2E8;border-radius:12px;">
                    <div style="font-size:13.5px;font-weight:700;color:#0F766E;margin-bottom:4px;">Mapa GAM en vivo y Copiloto Argos IA</div>
                    <div style="font-size:13px;color:#4B5563;line-height:1.5;">Consulta rutas, clima para paseos, veterinarias 24/7 y recomendaciones personalizadas al instante.</div>
                  </td>
                </tr>
              </table>
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 auto;">
                <tr>
                  <td align="center" style="border-radius:999px;background-color:#501228;">
                    <a href="${safeAppUrl}" style="display:inline-block;padding:13px 28px;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:14.5px;letter-spacing:0.01em;">
                      Explorar Synodos Pet OS &rarr;
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#FAF7F9;border-top:1px solid #EFE4EA;">
          <tr>
            <td style="padding:16px 30px;text-align:center;font-size:12px;color:#6B7280;line-height:1.5;">
              Synodos Pet OS · Protección de datos conforme a la Ley N.° 8968 de Costa Rica.<br />
              Si no creaste esta cuenta, puedes ignorar este mensaje con seguridad.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  }

  _buildPasswordChangedEmailHtml({ name = 'explorador', changedAt = '', appUrl = env.frontendUrl } = {}) {
    const safeName = String(name || 'explorador')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
    const safeDate = String(changedAt || new Date().toISOString())
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    const safeAppUrl = String(appUrl || 'http://localhost:5173').replace(/"/g, '%22');
    const logoUrl = 'https://hnnnreowlbtqqjhpmdvd.supabase.co/storage/v1/object/public/gotox-place-photos-public/brand/synodos-logo.jpg';

    return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Contraseña actualizada · Synodos Pet OS</title>
</head>
<body style="margin:0;padding:24px 12px;background-color:#F6F1F4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1F2937;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">
    Confirmación de seguridad: tu contraseña de Synodos Pet OS fue actualizada y cerramos sesiones anteriores.&nbsp;&zwnj;&nbsp;&zwnj;
  </div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:580px;margin:0 auto;">
    <tr>
      <td style="background:#FFFFFF;border-radius:20px;overflow:hidden;border:1px solid #E9D8E1;box-shadow:0 12px 30px rgba(80,18,40,0.08);">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:linear-gradient(135deg,#501228 0%,#6F1D3A 100%);background-color:#501228;">
          <tr>
            <td style="padding:26px 30px 22px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td width="58" valign="middle" style="padding-right:14px;">
                    <img src="${logoUrl}" alt="Synodos Pet OS" width="50" height="50" style="display:block;border-radius:14px;border:2px solid rgba(255,255,255,0.28);background:#FFFFFF;object-fit:cover;" />
                  </td>
                  <td valign="middle">
                    <div style="display:inline-block;background:rgba(29,164,129,0.22);color:#A7F3D0;font-size:11px;font-weight:700;letter-spacing:0.08em;padding:4px 10px;border-radius:999px;margin-bottom:6px;">
                      ALERTA DE SEGURIDAD
                    </div>
                    <h1 style="margin:0;color:#FFFFFF;font-size:21px;line-height:1.25;font-weight:800;">
                      Contraseña actualizada
                    </h1>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
        <div style="height:4px;background:#1DA481;font-size:0;line-height:0;">&nbsp;</div>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
          <tr>
            <td style="padding:26px 30px 24px;">
              <p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#374151;">
                Hola <strong>${safeName}</strong>, te confirmamos que la contraseña de tu cuenta en <strong>Synodos Pet OS</strong> fue cambiada correctamente.
              </p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-bottom:20px;">
                <tr>
                  <td style="padding:12px 14px;background:#F2FBF8;border:1px solid #D1F2E8;border-radius:12px;font-size:13.5px;color:#0F5132;line-height:1.55;">
                    <strong>Fecha y hora (Costa Rica):</strong> ${safeDate}<br />
                    <strong>Protección aplicada:</strong> cerramos automáticamente todas las sesiones activas anteriores.
                  </td>
                </tr>
              </table>
              <p style="margin:0 0 20px;font-size:13.5px;line-height:1.6;color:#6B7280;">
                Si no reconoces este cambio, solicita de inmediato un nuevo restablecimiento de contraseña desde la pantalla de acceso.
              </p>
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 auto;">
                <tr>
                  <td align="center" style="border-radius:999px;background-color:#501228;">
                    <a href="${safeAppUrl}/acceso" style="display:inline-block;padding:12px 26px;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:14px;">
                      Ir a Synodos Pet OS &rarr;
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#FAF7F9;border-top:1px solid #EFE4EA;">
          <tr>
            <td style="padding:15px 30px;text-align:center;font-size:12px;color:#6B7280;">
              Synodos Pet OS · Costa Rica · Notificación automática de seguridad
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  }

  _buildAccountDeletedEmailHtml({ name = 'titular', requestId = '', processedAt = '' } = {}) {
    const safeName = String(name || 'titular')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
    const safeReqId = String(requestId || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const safeDate = String(processedAt || new Date().toISOString())
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    const logoUrl = 'https://hnnnreowlbtqqjhpmdvd.supabase.co/storage/v1/object/public/gotox-place-photos-public/brand/synodos-logo.jpg';

    return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Comprobante de eliminación · Ley N.° 8968</title>
</head>
<body style="margin:0;padding:24px 12px;background-color:#F6F1F4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1F2937;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">
    Comprobante Ley N.° 8968: tu cuenta y datos personales en Synodos Pet OS fueron eliminados/anonimizados.&nbsp;&zwnj;&nbsp;&zwnj;
  </div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:580px;margin:0 auto;">
    <tr>
      <td style="background:#FFFFFF;border-radius:20px;overflow:hidden;border:1px solid #E9D8E1;box-shadow:0 12px 30px rgba(80,18,40,0.08);">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:linear-gradient(135deg,#501228 0%,#6F1D3A 100%);background-color:#501228;">
          <tr>
            <td style="padding:26px 30px 22px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td width="58" valign="middle" style="padding-right:14px;">
                    <img src="${logoUrl}" alt="Synodos Pet OS" width="50" height="50" style="display:block;border-radius:14px;border:2px solid rgba(255,255,255,0.28);background:#FFFFFF;object-fit:cover;" />
                  </td>
                  <td valign="middle">
                    <div style="display:inline-block;background:rgba(29,164,129,0.22);color:#A7F3D0;font-size:11px;font-weight:700;letter-spacing:0.08em;padding:4px 10px;border-radius:999px;margin-bottom:6px;">
                      LEY N.° 8968 · COSTA RICA
                    </div>
                    <h1 style="margin:0;color:#FFFFFF;font-size:21px;line-height:1.25;font-weight:800;">
                      Eliminación de cuenta completada
                    </h1>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
        <div style="height:4px;background:#1DA481;font-size:0;line-height:0;">&nbsp;</div>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
          <tr>
            <td style="padding:26px 30px 24px;">
              <p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#374151;">
                Hola <strong>${safeName}</strong>, te confirmamos que procesamos tu solicitud de baja y eliminación/anonimización de datos personales en <strong>Synodos Pet OS</strong>.
              </p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-bottom:18px;">
                <tr>
                  <td style="padding:12px 14px;background:#FAF6F8;border:1px solid #EFE2E8;border-radius:12px;font-size:13.5px;color:#374151;line-height:1.6;">
                    <strong>Comprobante:</strong> ${safeReqId}<br />
                    <strong>Fecha y hora (Costa Rica):</strong> ${safeDate}<br />
                    <strong>Acciones aplicadas:</strong> perfil, mascotas, bóveda, historial de chat y sesiones revocadas/eliminadas.
                  </td>
                </tr>
              </table>
              <p style="margin:0;font-size:13px;line-height:1.6;color:#6B7280;">
                Solo se conservan registros de auditoría anonimizados conforme a la obligación legal vigente. Gracias por haber sido parte de Synodos Pet OS.
              </p>
            </td>
          </tr>
        </table>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#FAF7F9;border-top:1px solid #EFE4EA;">
          <tr>
            <td style="padding:15px 30px;text-align:center;font-size:12px;color:#6B7280;">
              Synodos Pet OS · Protección de datos personales (Ley N.° 8968 CR)
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  }
}

module.exports = new AuthService();
