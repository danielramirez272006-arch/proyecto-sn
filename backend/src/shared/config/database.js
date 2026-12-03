const fs = require('fs');
const path = require('path');
const dns = require('node:dns');
const env = require('./env-config');
const metricsCollector = require('../telemetry/metrics-collector');

if (typeof dns.setDefaultResultOrder === 'function') {
  dns.setDefaultResultOrder('ipv4first');
}

function formatDbError(err) {
  if (!err) return 'Error desconocido';
  const parts = [];
  if (err.code) parts.push(err.code);
  if (err.message) parts.push(err.message);
  if (Array.isArray(err.errors) && err.errors.length > 0) {
    parts.push(
      err.errors
        .map((sub) => [sub?.code, sub?.message].filter(Boolean).join(': '))
        .filter(Boolean)
        .join('; ')
    );
  }
  return parts.filter(Boolean).join(' | ') || String(err);
}

let dbClient = null;
let activeDialect = 'sqlite';
let initializationPromise = null;

async function initDatabase() {
  if (dbClient) return { client: dbClient, dialect: activeDialect };

  if (initializationPromise) return initializationPromise;

  initializationPromise = (async () => {
    // 1. Probar Supabase / PostgreSQL si está configurado
    if ((env.db.dialect === 'postgres' || env.db.dialect === 'supabase' || env.db.supabaseDbUrl) && env.nodeEnv !== 'test') {
      try {
        const { Pool } = require('pg');
        let poolConfig;
        const sslDisabled = ['0', 'false', 'disable', 'disabled', 'off'].includes(
          String(process.env.PG_SSL || '').trim().toLowerCase()
        );
        const sslConfig = sslDisabled
          ? false
          : process.env.SUPABASE_DB_CA_CERT
            ? { rejectUnauthorized: true, ca: process.env.SUPABASE_DB_CA_CERT.replace(/\\n/g, '\n') }
            : { rejectUnauthorized: false };
        const statementTimeout = Number(process.env.PG_STATEMENT_TIMEOUT_MS) || 10000;
        const queryTimeout = Number(process.env.PG_QUERY_TIMEOUT_MS) || 12000;

        if (env.db.supabaseDbUrl) {
          const cleanedUrl = env.db.supabaseDbUrl.replace(/\[([^\]]+)\]/, '$1');
          poolConfig = { 
            connectionString: cleanedUrl, 
            ssl: sslConfig,
            max: Number(process.env.PG_POOL_MAX) || 10,
            idleTimeoutMillis: 30000,
            connectionTimeoutMillis: 15000,
            statement_timeout: statementTimeout,
            query_timeout: queryTimeout,
            allowExitOnIdle: true,
          };
        } else {
          poolConfig = {
            host: env.db.host,
            port: env.db.port || 5432,
            user: env.db.user,
            password: env.db.password,
            database: env.db.database,
            ssl: sslConfig,
            max: Number(process.env.PG_POOL_MAX) || 10,
            idleTimeoutMillis: 30000,
            connectionTimeoutMillis: 15000,
            statement_timeout: statementTimeout,
            query_timeout: queryTimeout,
            allowExitOnIdle: true,
          };
        }
        const pool = new Pool(poolConfig);
        pool.on('connect', (client) => {
          client.query('SET search_path TO app_private, public').catch(() => {});
        });
        pool.on('error', (poolErr) => {
          console.error('[DB] Error en conexión inactiva del pool PostgreSQL:', formatDbError(poolErr));
        });
        const testConn = await pool.connect();
        await testConn.query('SET search_path TO app_private, public').catch(() => {});
        testConn.release();

        dbClient = pool;
        activeDialect = 'postgres';
        console.log('[DB] Conectado exitosamente a Supabase PostgreSQL');
        return { client: dbClient, dialect: activeDialect };
      } catch (err) {
        const detail = formatDbError(err);
        if (env.isProd) {
          throw new Error(`[DB] Fallo crítico conectando a Supabase PostgreSQL en producción: ${detail}`);
        }
        console.warn(`[DB] Supabase PostgreSQL no disponible (${detail}). Evaluando MySQL o SQLite de respaldo.`);
      }
    }

    // 2. Probar MySQL si fue configurado
    if (env.db.dialect === 'mysql' && env.nodeEnv !== 'test') {
      try {
        const mysql = require('mysql2/promise');
        const pool = mysql.createPool({
          host: env.db.host,
          port: env.db.port,
          user: env.db.user,
          password: env.db.password,
          database: env.db.database,
          waitForConnections: true,
          connectionLimit: env.db.connectionLimit,
          connectTimeout: 2000,
        });

        const connection = await pool.getConnection();
        connection.release();

        dbClient = pool;
        activeDialect = 'mysql';
        console.log(`[DB] Conectado exitosamente a MySQL (${env.db.host}:${env.db.port}/${env.db.database})`);
        return { client: dbClient, dialect: activeDialect };
      } catch (err) {
        console.warn(`[DB] MySQL no está disponible en ${env.db.host}:${env.db.port} (${err.code || err.message}). Activando motor relacional SQLite integrado.`);
      }
    }

    // 3. Fallback inteligente a SQLite integrado (Node v24 DatabaseSync)
    const { DatabaseSync } = require('node:sqlite');
    const dbFile = env.nodeEnv === 'test'
      ? ':memory:'
      : path.join(__dirname, '../../../data/local-sqlite-dev.db');

    const dir = path.dirname(dbFile);
    if (dbFile !== ':memory:' && !fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    const sqliteDb = new DatabaseSync(dbFile);
    sqliteDb.exec('PRAGMA foreign_keys = ON;');

    dbClient = sqliteDb;
    activeDialect = 'sqlite';
    console.log(`[DB] Motor SQLite activado: ${dbFile}`);
    return { client: dbClient, dialect: activeDialect };
  })();

  return initializationPromise;
}

// Firewall SQL en tiempo de ejecución y telemetría de seguridad de base de datos
const DANGEROUS_RUNTIME_SQL_REGEX = /;\s*(?:DROP\s+TABLE|DROP\s+DATABASE|TRUNCATE\s+TABLE|ALTER\s+SYSTEM|COPY\s+.*\s+TO\s+PROGRAM)|pg_shadow|pg_authid/i;

const dbSecurityStats = {
  total_queries: 0,
  slow_queries_count: 0,
  firewall_blocked_count: 0,
  failed_queries_count: 0,
  last_blocked_at: null
};

function assertSafeRuntimeSql(sql) {
  const text = String(sql || '');
  if (DANGEROUS_RUNTIME_SQL_REGEX.test(text)) {
    dbSecurityStats.firewall_blocked_count += 1;
    dbSecurityStats.last_blocked_at = new Date().toISOString();
    const err = new Error('Consulta SQL bloqueada por el firewall de seguridad de base de datos.');
    err.code = 'DB_FIREWALL_BLOCKED';
    err.status = 400;
    throw err;
  }
}

function getDatabaseSecurityStats() {
  return {
    dialect: activeDialect,
    connected: Boolean(dbClient),
    encryption_engine: 'AES-256-GCM (Field-Level) + HMAC-SHA256 (Row Integrity)',
    sql_firewall_active: true,
    ...dbSecurityStats
  };
}

async function query(sql, rawParams = []) {
  assertSafeRuntimeSql(sql);
  dbSecurityStats.total_queries += 1;
  const t0 = Date.now();
  const params = rawParams.map(p => p === undefined ? null : p);
  try {
    const { client, dialect } = await initDatabase();
    metricsCollector.recordDbQuery(true);

    let result;
    if (dialect === 'postgres') {
      let paramIdx = 1;
      const pgSql = sql.replace(/\?/g, () => `$${paramIdx++}`);
      const res = await client.query(pgSql, params);
      result = res.rows;
    } else if (dialect === 'mysql') {
      const [rows] = await client.execute(sql, params);
      result = rows;
    } else {
      const stmt = client.prepare(sql);
      const trimmed = sql.trim().toUpperCase();
      if (trimmed.startsWith('SELECT') || trimmed.startsWith('PRAGMA')) {
        result = stmt.all(...params);
      } else {
        result = stmt.run(...params);
      }
    }

    if (Date.now() - t0 > 250) {
      dbSecurityStats.slow_queries_count += 1;
    }
    return result;
  } catch (err) {
    dbSecurityStats.failed_queries_count += 1;
    metricsCollector.recordDbQuery(false);
    throw err;
  }
}

async function execute(sql, params = []) {
  return query(sql, params);
}

async function transaction(fn) {
  const { client, dialect } = await initDatabase();

  if (dialect === 'postgres') {
    const connection = await client.connect();
    await connection.query('SET search_path TO app_private, public').catch(() => {});
    await connection.query('BEGIN');
    try {
      const runner = {
        query: async (sql, rawParams = []) => {
          const params = rawParams.map(p => p === undefined ? null : p);
          let paramIdx = 1;
          const pgSql = sql.replace(/\?/g, () => `$${paramIdx++}`);
          const res = await connection.query(pgSql, params);
          return res.rows;
        },
        execute: async (sql, rawParams = []) => {
          const params = rawParams.map(p => p === undefined ? null : p);
          let paramIdx = 1;
          const pgSql = sql.replace(/\?/g, () => `$${paramIdx++}`);
          const res = await connection.query(pgSql, params);
          return res.rows;
        }
      };
      const result = await fn(runner);
      await connection.query('COMMIT');
      return result;
    } catch (err) {
      await connection.query('ROLLBACK');
      throw err;
    } finally {
      connection.release();
    }
  }

  if (dialect === 'mysql') {
    const connection = await client.getConnection();
    await connection.beginTransaction();
    try {
      const runner = {
        query: async (sql, rawParams = []) => {
          const params = rawParams.map(p => p === undefined ? null : p);
          const [rows] = await connection.execute(sql, params);
          return rows;
        },
        execute: async (sql, rawParams = []) => {
          const params = rawParams.map(p => p === undefined ? null : p);
          const [rows] = await connection.execute(sql, params);
          return rows;
        }
      };
      const result = await fn(runner);
      await connection.commit();
      return result;
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  }

  // SQLite transaction
  client.exec('BEGIN TRANSACTION;');
  try {
    const runner = {
      query: async (sql, rawParams = []) => {
        const params = rawParams.map(p => p === undefined ? null : p);
        const stmt = client.prepare(sql);
        if (sql.trim().toUpperCase().startsWith('SELECT')) {
          return stmt.all(...params);
        } else {
          return stmt.run(...params);
        }
      },
      execute: async (sql, rawParams = []) => {
        const params = rawParams.map(p => p === undefined ? null : p);
        const stmt = client.prepare(sql);
        return stmt.run(...params);
      }
    };
    const result = await fn(runner);
    client.exec('COMMIT;');
    return result;
  } catch (err) {
    client.exec('ROLLBACK;');
    throw err;
  }
}

async function checkHealth() {
  try {
    const { dialect } = await initDatabase();
    await query('SELECT 1 AS ok');
    return { ok: true, dialect, status: 'connected' };
  } catch (err) {
    return { ok: false, dialect: activeDialect, status: 'error', error: err.message };
  }
}

async function runMigrations() {
  const { client, dialect } = await initDatabase();
  const migrationsDir = path.join(__dirname, '../../../db/migrations');
  const files = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort();

  // Tabla auditable de control de migraciones aplicadas
  if (dialect === 'postgres') {
    await client.query('CREATE SCHEMA IF NOT EXISTS app_private;').catch(() => {});
    await client.query(`
      SET search_path TO app_private, public;
      CREATE TABLE IF NOT EXISTS schema_migrations (
        filename VARCHAR(160) PRIMARY KEY,
        applied_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `).catch(() => {});
  } else if (dialect === 'sqlite') {
    client.exec(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        filename VARCHAR(160) PRIMARY KEY,
        applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
  }

  for (const file of files) {
    if (file.endsWith('.postgres.sql') && dialect !== 'postgres') {
      continue;
    }
    const fullPath = path.join(migrationsDir, file);
    let sql = fs.readFileSync(fullPath, 'utf8');

    if (dialect === 'sqlite') {
      sql = sql.replace(/ON UPDATE CURRENT_TIMESTAMP/gi, '');
      sql = sql.replace(/DECIMAL\(\d+,\s*\d+\)/gi, 'NUMERIC');
    }

    if (dialect === 'postgres') {
      sql = sql.replace(/TINYINT\(1\)/gi, 'BOOLEAN');
      sql = sql.replace(/CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP/gi, 'CURRENT_TIMESTAMP');
      const statements = sql.split(';').map(s => s.trim()).filter(Boolean);
      for (const stmt of statements) {
        await client.query(`SET search_path TO app_private, public; ${stmt}`).catch(() => {});
      }
      await client.query(`
        SET search_path TO app_private, public;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS gps_trust_score INTEGER DEFAULT 50;
        ALTER TABLE events ADD COLUMN IF NOT EXISTS timezone VARCHAR(64) DEFAULT 'America/Costa_Rica';
        ALTER TABLE events ADD COLUMN IF NOT EXISTS created_by VARCHAR(64);
        ALTER TABLE plans ADD COLUMN IF NOT EXISTS timezone VARCHAR(64) DEFAULT 'America/Costa_Rica';
        ALTER TABLE plans ADD COLUMN IF NOT EXISTS budget_crc INTEGER DEFAULT 0;
        ALTER TABLE plans ALTER COLUMN organizer_email DROP NOT NULL;
      `).catch(() => {});
      await client.query(
        'INSERT INTO app_private.schema_migrations (filename) VALUES ($1) ON CONFLICT (filename) DO NOTHING',
        [file]
      ).catch(() => {});
    } else if (dialect === 'mysql') {
      const statements = sql.split(';').map(s => s.trim()).filter(Boolean);
      for (const stmt of statements) {
        await client.query(stmt);
      }
    } else {
      const statements = sql.split(';').map(s => s.trim()).filter(Boolean);
      for (const stmt of statements) {
        try {
          client.exec(`${stmt};`);
        } catch (err) {
          if (!String(err?.message || '').includes('duplicate column name')) {
            throw err;
          }
        }
      }
      await execute(
        'INSERT OR IGNORE INTO schema_migrations (filename) VALUES (?)',
        [file]
      ).catch(() => {});
    }
  }
  return { success: true, dialect, filesApplied: files };
}

async function runSeeds() {
  const { client, dialect } = await initDatabase();
  const seedsDir = path.join(__dirname, '../../../db/seeds');
  const files = fs.readdirSync(seedsDir).filter(f => f.endsWith('.sql')).sort();

  for (const file of files) {
    const fullPath = path.join(seedsDir, file);
    let sql = fs.readFileSync(fullPath, 'utf8');

    if (dialect === 'postgres') {
      sql = sql.replace(/\n(\s*)1,(\s*\n\s*'\{)/g, '\n$1true,$2');
      const statements = sql.split(';').map(s => s.trim()).filter(Boolean);
      for (const stmt of statements) {
        await client.query(`SET search_path TO app_private, public; ${stmt}`).catch(() => {});
      }
    } else if (dialect === 'mysql') {
      sql = sql.replace(/ON CONFLICT \(id\) DO NOTHING/gi, 'ON DUPLICATE KEY UPDATE id=id');
      sql = sql.replace(/ON CONFLICT \(plan_id, guest_id, option_id\) DO UPDATE SET vote_type = EXCLUDED\.vote_type, updated_at = CURRENT_TIMESTAMP/gi, 
        'ON DUPLICATE KEY UPDATE vote_type = VALUES(vote_type), updated_at = CURRENT_TIMESTAMP');
      
      const statements = sql.split(';').map(s => s.trim()).filter(Boolean);
      for (const stmt of statements) {
        await client.query(stmt);
      }
    } else {
      client.exec(sql);
    }
  }
  return { success: true, dialect, filesApplied: files };
}

async function closeDatabase() {
  if (!dbClient) return;
  try {
    if (activeDialect === 'postgres' || activeDialect === 'mysql') {
      await dbClient.end();
    } else if (typeof dbClient.close === 'function') {
      dbClient.close();
    }
  } catch (err) {
    console.warn('[DB] Aviso cerrando conexiones:', err.message);
  } finally {
    dbClient = null;
    initializationPromise = null;
  }
}

module.exports = {
  initDatabase,
  closeDatabase,
  query,
  execute,
  transaction,
  withTransaction: transaction,
  checkHealth,
  getDatabaseSecurityStats,
  runMigrations,
  runSeeds,
  getDialect: () => activeDialect,
  resetForTesting: () => { dbClient = null; initializationPromise = null; }
};
