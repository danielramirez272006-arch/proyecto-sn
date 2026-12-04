#!/usr/bin/env node
const { execute, query } = require('../src/shared/config/database');
const groupPlanRepository = require('../src/modules/social-dining/group-plan-repository');

async function main() {
  const statements = [
    `ALTER TABLE app_private.plans ADD COLUMN IF NOT EXISTS budget_crc INT DEFAULT 0`,
    `ALTER TABLE app_private.plans ADD COLUMN IF NOT EXISTS revision INT NOT NULL DEFAULT 1`,
    `ALTER TABLE app_private.plans ADD COLUMN IF NOT EXISTS selected_option_id VARCHAR(64)`,
    `ALTER TABLE app_private.plan_options ADD COLUMN IF NOT EXISTS option_order INT NOT NULL DEFAULT 1`,
    `ALTER TABLE app_private.plan_options ADD COLUMN IF NOT EXISTS estimated_cost_crc INT DEFAULT 0`,
    `ALTER TABLE app_private.plan_options ADD COLUMN IF NOT EXISTS status VARCHAR(32) NOT NULL DEFAULT 'active'`,
    `ALTER TABLE app_private.plan_stops ADD COLUMN IF NOT EXISTS stop_order INT NOT NULL DEFAULT 1`,
    `ALTER TABLE app_private.plan_stops ADD COLUMN IF NOT EXISTS event_id VARCHAR(64)`,
    `ALTER TABLE app_private.plan_stops ADD COLUMN IF NOT EXISTS start_time VARCHAR(32)`,
    `ALTER TABLE app_private.plan_stops ADD COLUMN IF NOT EXISTS end_time VARCHAR(32)`,
    `ALTER TABLE app_private.plan_stops ADD COLUMN IF NOT EXISTS confirmed_snapshot JSONB`,
    `ALTER TABLE app_private.plan_stops ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`,
    `ALTER TABLE app_private.plan_history ADD COLUMN IF NOT EXISTS revision INT NOT NULL DEFAULT 1`,
    `ALTER TABLE app_private.plan_history ADD COLUMN IF NOT EXISTS change_type VARCHAR(64)`,
    `ALTER TABLE app_private.plan_history ADD COLUMN IF NOT EXISTS snapshot TEXT`,
    `ALTER TABLE app_private.plan_history ADD COLUMN IF NOT EXISTS actor_id VARCHAR(64)`,
    `ALTER TABLE app_private.plan_guests ADD COLUMN IF NOT EXISTS name VARCHAR(120)`,
    `ALTER TABLE app_private.plan_guests ADD COLUMN IF NOT EXISTS guest_token VARCHAR(128)`,
    `ALTER TABLE app_private.plan_guests ADD COLUMN IF NOT EXISTS email VARCHAR(160)`,
    `ALTER TABLE app_private.plan_guests ADD COLUMN IF NOT EXISTS phone VARCHAR(40)`,
    `ALTER TABLE app_private.plan_guests ADD COLUMN IF NOT EXISTS attendance_status VARCHAR(32) DEFAULT 'confirmed'`,
    `ALTER TABLE app_private.plan_guests ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`,
    `ALTER TABLE app_private.plan_votes ADD COLUMN IF NOT EXISTS vote_type VARCHAR(32)`,
    `ALTER TABLE app_private.plan_votes ADD COLUMN IF NOT EXISTS option_id VARCHAR(64)`,
    `ALTER TABLE app_private.plan_proposals ADD COLUMN IF NOT EXISTS status VARCHAR(32) DEFAULT 'pending'`,
    `ALTER TABLE app_private.plan_proposals ADD COLUMN IF NOT EXISTS plan_revision INT DEFAULT 1`,
    `ALTER TABLE app_private.plan_proposals ADD COLUMN IF NOT EXISTS alternative_data JSONB`,
    `ALTER TABLE app_private.plan_proposals ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`,
    `ALTER TABLE app_private.user_vaults ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`,
  ];

  for (const sql of statements) {
    await execute(sql);
  }
  console.log('[FixPlanSchema] Columnas verificadas/agregadas en app_private.*');

  const users = await query('SELECT id FROM users LIMIT 1');
  const places = await query('SELECT id FROM places LIMIT 1');
  const created = await groupPlanRepository.createPlan({
    title: 'Verificación Itinerario Live',
    organizerId: users[0].id,
    budgetCrc: 15000,
    options: [
      {
        title: 'Opción 1',
        estimated_cost_crc: 10000,
        stops: [
          {
            place_id: places[0].id,
            start_time: '2026-12-05T10:00:00.000Z',
            end_time: '2026-12-05T12:00:00.000Z',
          },
        ],
      },
    ],
  });
  const loaded = await groupPlanRepository.findByCode(created.code);
  console.log('[FixPlanSchema] Prueba createPlan + findByCode EXITOSA:', {
    code: loaded?.code,
    options: loaded?.options?.length,
    guests: loaded?.guests?.length,
  });
  await execute('DELETE FROM plans WHERE id = ?', [created.id]);
  console.log('[FixPlanSchema] Plan de prueba limpiado.');
  process.exit(0);
}

main().catch((err) => {
  console.error('[FixPlanSchema] Error:', err.message, err.code, err.detail);
  process.exit(1);
});
