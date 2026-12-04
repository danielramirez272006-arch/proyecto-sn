#!/usr/bin/env node
/**
 * Deduplica fotografías en place_photos detectando duplicados por:
 * 1) content_hash / photo_url
 * 2) source_page_url / external_photo_id
 * 3) byte_size + width + height (misma imagen re-subida con distinto nombre/ruta)
 */
const { query, execute } = require('../src/shared/config/database');

async function main() {
  const rows = await query(
    `SELECT id, place_id, photo_url, content_hash, source_page_url, external_photo_id,
            byte_size, width, height, approved_by, is_cover, created_at
     FROM place_photos
     WHERE approval_status = 'approved'
     ORDER BY created_at ASC`
  );

  // Ordenar candidatos para conservar siempre el dueño más legítimo primero
  const sorted = [...(rows || [])].sort((a, b) => {
    const aAuto = a.approved_by === 'auto_verifier' ? 1 : 0;
    const bAuto = b.approved_by === 'auto_verifier' ? 1 : 0;
    if (bAuto !== aAuto) return bAuto - aAuto;

    const aMatch = String(a.photo_url || '').includes(String(a.place_id || '')) ? 1 : 0;
    const bMatch = String(b.photo_url || '').includes(String(b.place_id || '')) ? 1 : 0;
    if (bMatch !== aMatch) return bMatch - aMatch;

    return String(a.created_at || '').localeCompare(String(b.created_at || ''));
  });

  const seenKeys = new Set();
  const toRetractIds = [];

  for (const row of sorted) {
    const keys = [];
    if (row.content_hash && String(row.content_hash).trim()) {
      keys.push(`hash:${String(row.content_hash).trim().toLowerCase()}`);
    }
    if (row.photo_url && String(row.photo_url).trim()) {
      keys.push(`url:${String(row.photo_url).trim()}`);
    }
    if (row.source_page_url && String(row.source_page_url).trim()) {
      keys.push(`src:${String(row.source_page_url).trim().toLowerCase()}`);
    }
    if (row.external_photo_id && String(row.external_photo_id).trim()) {
      keys.push(`ext:${String(row.external_photo_id).trim().toLowerCase()}`);
    }
    if (Number(row.byte_size) > 0 && Number(row.width) > 0 && Number(row.height) > 0) {
      keys.push(`size:${Number(row.byte_size)}x${Number(row.width)}x${Number(row.height)}`);
    }

    const isDuplicate = keys.some((k) => seenKeys.has(k));
    if (isDuplicate) {
      toRetractIds.push(row.id);
    } else {
      for (const k of keys) seenKeys.add(k);
    }
  }

  const batchSize = 100;
  for (let i = 0; i < toRetractIds.length; i += batchSize) {
    const chunk = toRetractIds.slice(i, i + batchSize);
    const placeholders = chunk.map(() => '?').join(',');
    await execute(
      `UPDATE place_photos
       SET approval_status = 'retracted', is_cover = 0
       WHERE id IN (${placeholders})`,
      chunk
    );
  }

  const remaining = await query(
    `SELECT COUNT(*) AS total_photos, COUNT(DISTINCT place_id) AS distinct_places
     FROM place_photos
     WHERE approval_status = 'approved'`
  );

  console.log('[DeduplicatePhotos] Resumen:', JSON.stringify({
    approved_before: (rows || []).length,
    duplicate_rows_retracted: toRetractIds.length,
    approved_after: Number(remaining?.[0]?.total_photos || 0),
    distinct_places_with_unique_photo: Number(remaining?.[0]?.distinct_places || 0),
  }, null, 2));

  process.exit(0);
}

main().catch((err) => {
  console.error('[DeduplicatePhotos] Error:', err);
  process.exit(1);
});
