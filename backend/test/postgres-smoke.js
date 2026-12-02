const assert = require('node:assert/strict');

const connectionString = process.env.PG_TEST_URL;
if (!connectionString) {
  console.error('PG_TEST_URL es obligatorio y debe apuntar a una base PostgreSQL desechable.');
  process.exit(1);
}

process.env.NODE_ENV = 'development';
process.env.DB_DIALECT = 'postgres';
process.env.SUPABASE_DB_URL = connectionString;

const { initDatabase, runMigrations, query, closeDatabase } = require('../src/shared/config/database');
const { hydrateRevokedTokensFromDb } = require('../src/shared/middlewares/auth-role-guard');

async function main() {
  try {
    await initDatabase();
    const migrations = await runMigrations();
    assert.equal(migrations.success, true, 'Las migraciones deben terminar');
    await hydrateRevokedTokensFromDb();

    const rows = await query(`
      SELECT
        to_regclass('app_private.users') AS users,
        to_regclass('app_private.plans') AS plans,
        to_regclass('app_private.refresh_tokens') AS refresh_tokens,
        to_regclass('app_private.revoked_user_access') AS revoked_user_access
    `);
    for (const table of ['users', 'plans', 'refresh_tokens', 'revoked_user_access']) {
      assert.ok(rows[0][table], `Falta la tabla app_private.${table}`);
    }

    console.log('PostgreSQL smoke check correcto: conexión, migraciones y tablas críticas.');
  } finally {
    await closeDatabase();
  }
}

main().catch((err) => {
  console.error('PostgreSQL smoke check falló:', err.message);
  process.exitCode = 1;
});
