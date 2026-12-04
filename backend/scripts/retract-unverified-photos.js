#!/usr/bin/env node
const { execute, query } = require('../src/shared/config/database');

async function main() {
  await execute(
    `UPDATE place_photos
     SET approval_status = 'retracted', is_cover = 0
     WHERE approval_status = 'approved'
       AND (approved_by IS NULL OR approved_by NOT IN ('auto_verifier', 'owner_verified'))
       AND provider NOT IN ('owner_verified')`
  );
  const rows = await query(
    `SELECT COUNT(*) AS total FROM place_photos WHERE approval_status = 'approved'`
  );
  console.log('[RetractPhotos] Fotos verificadas activas restantes:', rows?.[0]?.total ?? 0);
  process.exit(0);
}

main().catch((err) => {
  console.error('[RetractPhotos] Error:', err.message);
  process.exit(1);
});
