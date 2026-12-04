#!/usr/bin/env node
const { execute, query } = require('../src/shared/config/database');

async function main() {
  await execute(
    `UPDATE place_photos
     SET approval_status = 'approved', is_cover = 1
     WHERE approval_status = 'retracted'`
  );
  const rows = await query(
    `SELECT COUNT(*) AS total FROM place_photos WHERE approval_status = 'approved'`
  );
  console.log('[RestorePhotos] Total fotos aprobadas activas:', rows?.[0]?.total ?? rows);
  process.exit(0);
}

main().catch((err) => {
  console.error('[RestorePhotos] Error:', err);
  process.exit(1);
});
