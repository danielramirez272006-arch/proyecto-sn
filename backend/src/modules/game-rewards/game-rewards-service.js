const crypto = require('node:crypto');
const { query, getDialect, transaction } = require('../../shared/config/database');
const { generateToken, verifyToken } = require('../../shared/middlewares/auth-role-guard');

const DAILY_REWARD = 10;
const MIN_SCORE = 100;
const MIN_RUN_MS = 10000;
const REWARD_CATALOG = [
  {
    code: 'cosmic_runner_badge',
    name: 'Insignia Corredor Cósmico',
    description: 'Una insignia coleccionable por acompañar las aventuras de la comunidad.',
    cost: 50,
    icon: 'sparkles'
  }
];
let tableReady;

async function ensureTable() {
  if (!tableReady) {
    tableReady = (async () => {
      await query(`
        CREATE TABLE IF NOT EXISTS game_reward_transactions (
          id VARCHAR(64) PRIMARY KEY,
          user_id VARCHAR(64) NOT NULL,
          amount INTEGER NOT NULL,
          reward_type VARCHAR(32) NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      await query(`
        CREATE TABLE IF NOT EXISTS game_reward_daily_claims (
          id VARCHAR(64) PRIMARY KEY,
          user_id VARCHAR(64) NOT NULL,
          reward_date DATE NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          UNIQUE (user_id, reward_date)
        )
      `);
      await query(`
        CREATE TABLE IF NOT EXISTS game_reward_unlocks (
          id VARCHAR(64) PRIMARY KEY,
          user_id VARCHAR(64) NOT NULL,
          reward_code VARCHAR(64) NOT NULL,
          unlocked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          UNIQUE (user_id, reward_code)
        )
      `);
      await query('CREATE INDEX IF NOT EXISTS idx_game_reward_ledger_user ON game_reward_ledger(user_id, created_at)').catch(() => {});
    })().catch((err) => {
      tableReady = null;
      throw err;
    });
  }
  await tableReady;
}

function getRewardDate() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Costa_Rica',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date());
  const part = (type) => parts.find((entry) => entry.type === type)?.value;
  return part('year') + '-' + part('month') + '-' + part('day');
}

function startRun(userId) {
  return generateToken({
    id: String(userId),
    game_reward_run: true,
    run_started_ms: Date.now()
  }, '20m');
}

async function getBalance(userId) {
  await ensureTable();
  const rows = await query(
    'SELECT (SELECT COALESCE(SUM(amount), 0) FROM game_reward_transactions WHERE user_id = ?) + (SELECT COALESCE(SUM(amount), 0) FROM game_reward_ledger WHERE user_id = ?) AS balance',
    [String(userId), String(userId)]
  );
  return Number(rows?.[0]?.balance || 0);
}

async function getCatalog(userId) {
  await ensureTable();
  const rows = await query('SELECT reward_code FROM game_reward_unlocks WHERE user_id = ?', [String(userId)]);
  const unlocked = new Set((rows || []).map((row) => row.reward_code));
  return {
    balance: await getBalance(userId),
    rewards: REWARD_CATALOG.map((reward) => ({ ...reward, unlocked: unlocked.has(reward.code) }))
  };
}

async function redeemReward(userId, rewardCode) {
  await ensureTable();
  const reward = REWARD_CATALOG.find((item) => item.code === String(rewardCode || ''));
  if (!reward) {
    const error = new Error('No encontramos ese premio en el catálogo.');
    error.status = 404;
    error.code = 'REWARD_NOT_FOUND';
    throw error;
  }

  const dialect = getDialect();
  const result = await transaction(async (tx) => {
    const insertSql = dialect === 'mysql'
      ? 'INSERT IGNORE INTO game_reward_unlocks (id, user_id, reward_code) VALUES (?, ?, ?)'
      : dialect === 'sqlite'
        ? 'INSERT OR IGNORE INTO game_reward_unlocks (id, user_id, reward_code) VALUES (?, ?, ?)'
        : 'INSERT INTO game_reward_unlocks (id, user_id, reward_code) VALUES (?, ?, ?) ON CONFLICT (user_id, reward_code) DO NOTHING RETURNING id';
    const inserted = await tx.execute(insertSql, [crypto.randomUUID(), String(userId), reward.code]);
    const unlocked = dialect === 'postgres'
      ? Array.isArray(inserted) && inserted.length > 0
      : Number(inserted?.affectedRows ?? inserted?.changes ?? 0) > 0;

    if (!unlocked) {
      return { unlocked: false, balance: await getBalance(userId) };
    }

    const balanceRows = await tx.query(
      'SELECT (SELECT COALESCE(SUM(amount), 0) FROM game_reward_transactions WHERE user_id = ?) + (SELECT COALESCE(SUM(amount), 0) FROM game_reward_ledger WHERE user_id = ?) AS balance',
      [String(userId), String(userId)]
    );
    const balanceBefore = Number(balanceRows?.[0]?.balance || 0);
    if (balanceBefore < reward.cost) {
      const error = new Error('Necesitas 50 Huellitas para desbloquear esta insignia.');
      error.status = 400;
      error.code = 'INSUFFICIENT_REWARD_BALANCE';
      throw error;
    }

    await tx.execute(
      'INSERT INTO game_reward_transactions (id, user_id, amount, reward_type) VALUES (?, ?, ?, ?)',
      [crypto.randomUUID(), String(userId), -reward.cost, 'cosmetic_redemption']
    );
    return { unlocked: true, balance: balanceBefore - reward.cost };
  });
  return { ...result, reward };
}

async function claimDailyReward(userId, runToken, score) {
  await ensureTable();
  const run = verifyToken(runToken);
  if (!run || !run.game_reward_run || String(run.id) !== String(userId)) {
    const error = new Error('La partida no es válida. Inicia una nueva partida con tu sesión activa.');
    error.status = 400;
    error.code = 'INVALID_GAME_RUN';
    throw error;
  }

  if (Date.now() - Number(run.run_started_ms || 0) < MIN_RUN_MS) {
    const error = new Error('Juega al menos 10 segundos para reclamar las Huellitas.');
    error.status = 400;
    error.code = 'GAME_RUN_TOO_SHORT';
    throw error;
  }

  const safeScore = Number(score);
  if (!Number.isInteger(safeScore) || safeScore < MIN_SCORE || safeScore > 100000) {
    const error = new Error('Alcanza 100 puntos para obtener la recompensa diaria.');
    error.status = 400;
    error.code = 'GAME_SCORE_NOT_ELIGIBLE';
    throw error;
  }

  const rewardDate = getRewardDate();
  const dialect = getDialect();
  const awarded = await transaction(async (tx) => {
    const claimSql = dialect === 'mysql'
      ? 'INSERT IGNORE INTO game_reward_daily_claims (id, user_id, reward_date) VALUES (?, ?, ?)'
      : dialect === 'sqlite'
        ? 'INSERT OR IGNORE INTO game_reward_daily_claims (id, user_id, reward_date) VALUES (?, ?, ?)'
        : 'INSERT INTO game_reward_daily_claims (id, user_id, reward_date) VALUES (?, ?, ?) ON CONFLICT (user_id, reward_date) DO NOTHING RETURNING id';
    const claim = await tx.execute(claimSql, [crypto.randomUUID(), String(userId), rewardDate]);
    const inserted = dialect === 'postgres'
      ? Array.isArray(claim) && claim.length > 0
      : Number(claim?.affectedRows ?? claim?.changes ?? 0) > 0;
    if (inserted) {
      await tx.execute(
        'INSERT INTO game_reward_transactions (id, user_id, amount, reward_type) VALUES (?, ?, ?, ?)',
        [crypto.randomUUID(), String(userId), DAILY_REWARD, 'daily_game']
      );
    }
    return inserted;
  });

  return {
    awarded,
    points_awarded: awarded ? DAILY_REWARD : 0,
    balance: await getBalance(userId),
    reward_date: rewardDate,
    message: awarded
      ? '¡Ganaste 10 Huellitas! Vuelve mañana por otra recompensa.'
      : 'Ya reclamaste las Huellitas de hoy. ¡Puedes volver a jugar!'
  };
}

module.exports = { DAILY_REWARD, MIN_SCORE, startRun, getBalance, getCatalog, redeemReward, claimDailyReward };
