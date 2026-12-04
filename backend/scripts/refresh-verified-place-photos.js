#!/usr/bin/env node
/**
 * Retira fotografías antiguas no verificadas por el motor de confianza (auto_verifier)
 * y ejecuta la verificación automática sin costo (Sitio oficial + Wikidata + Wikimedia Commons + Panoramax + Mapillary)
 * sobre los restaurantes en Supabase, guardando únicamente las que alcanzan >= 60 puntos.
 */
const { query, execute } = require('../src/shared/config/database');
const verifiedPhotoService = require('../src/modules/places/verified-place-photo-service');

async function main() {
  const limitArg = Number(process.argv[2] || 0);
  const concurrency = Math.max(1, Math.min(10, Number(process.argv[3] || 6)));

  console.log('[RefreshPhotos] Retirando fotos antiguas no verificadas por auto_verifier...');
  const retracted = await execute(
    `UPDATE place_photos
     SET approval_status = 'retracted', is_cover = 0
     WHERE approval_status = 'approved'
       AND (approved_by IS NULL OR approved_by != 'auto_verifier')`
  );
  console.log(`[RefreshPhotos] Fotos antiguas retiradas: ${retracted?.affectedRows ?? retracted?.changes ?? 'OK'}`);

  const sql = limitArg > 0
    ? `SELECT id, name, lat, lng, attributes_metadata FROM places ORDER BY verified_by_admin DESC, name ASC LIMIT ${Math.floor(limitArg)}`
    : `SELECT id, name, lat, lng, attributes_metadata FROM places ORDER BY verified_by_admin DESC, name ASC`;

  const places = await query(sql);
  console.log(`[RefreshPhotos] Evaluando ${places.length} restaurantes (concurrencia=${concurrency})...`);

  const stats = {
    total: places.length,
    approved: 0,
    no_photo: 0,
    errors: 0,
    by_provider: {},
  };

  let cursor = 0;
  async function worker() {
    while (cursor < places.length) {
      const idx = cursor++;
      const row = places[idx];
      let meta = {};
      try {
        meta = typeof row.attributes_metadata === 'string'
          ? JSON.parse(row.attributes_metadata)
          : row.attributes_metadata || {};
      } catch {
        meta = {};
      }

      const place = {
        id: row.id,
        name: row.name,
        lat: Number(row.lat),
        lng: Number(row.lng),
        website: meta.website || meta.osm_tags?.website || null,
        attributes_metadata: meta,
      };

      try {
        const res = await verifiedPhotoService.verifyAndCatalogPlacePhoto(place, {
          persist: true,
          osmTags: meta.osm_tags || {},
        });
        if (res.status === 'approved' && res.persisted) {
          stats.approved += 1;
          const prov = res.photo?.provider || 'unknown';
          stats.by_provider[prov] = (stats.by_provider[prov] || 0) + 1;
          console.log(`  [OK ${res.confidence_score}/100] ${place.name} -> ${prov}`);
        } else {
          stats.no_photo += 1;
        }
      } catch (err) {
        stats.errors += 1;
      }

      if ((idx + 1) % 50 === 0 || idx + 1 === places.length) {
        console.log(`[RefreshPhotos] Progreso: ${idx + 1}/${places.length} | Aprobadas: ${stats.approved} | Sin foto: ${stats.no_photo}`);
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  console.log('[RefreshPhotos] RESUMEN FINAL:', JSON.stringify(stats, null, 2));
  process.exit(0);
}

main().catch((err) => {
  console.error('[RefreshPhotos] Error fatal:', err);
  process.exit(1);
});
