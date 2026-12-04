#!/usr/bin/env node
/**
 * Consulta OpenStreetMap (Overpass API, 100% gratuito) para obtener etiquetas reales
 * (website, contact:website, wikidata, wikimedia_commons, mapillary) de restaurantes/cafés/bares en el GAM,
 * cruza por nombre + proximidad (<= 180m) con `places` en Supabase, guarda los metadatos
 * y ejecuta el motor de fotografías verificadas (og:image oficial + Wikidata + Commons).
 */
const { query, execute } = require('../src/shared/config/database');
const { haversineDistanceKm } = require('../src/shared/utils/geo-math');
const verifiedPhotoService = require('../src/modules/places/verified-place-photo-service');

const OVERPASS_MIRRORS = [
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass-api.de/api/interpreter',
  'https://lz4.overpass-api.de/api/interpreter',
];

function normalizeName(v) {
  return String(v || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchOsmEnrichedNodes() {
  const ql = `
    [out:json][timeout:25];
    (
      node["amenity"~"restaurant|cafe|bar"]["website"](9.88,-84.20,10.02,-84.00);
      node["amenity"~"restaurant|cafe|bar"]["contact:website"](9.88,-84.20,10.02,-84.00);
      node["amenity"~"restaurant|cafe|bar"]["wikidata"](9.88,-84.20,10.02,-84.00);
      node["amenity"~"restaurant|cafe|bar"]["wikimedia_commons"](9.88,-84.20,10.02,-84.00);
    );
    out tags;
  `;

  let lastErr;
  for (const url of OVERPASS_MIRRORS) {
    try {
      const resp = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': 'Synodos-PetOS/1.0 (+https://synodos-pet-os.onrender.com)',
        },
        body: `data=${encodeURIComponent(ql)}`,
        signal: AbortSignal.timeout(25000),
      });
      if (!resp.ok) {
        lastErr = new Error(`Overpass HTTP ${resp.status} (${url})`);
        continue;
      }
      const json = await resp.json();
      return Array.isArray(json?.elements) ? json.elements : [];
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('Overpass no disponible');
}

async function main() {
  console.log('[EnrichOSM] Consultando Overpass API (restaurantes/cafés con website/wikidata en GAM)...');
  const osmElements = await fetchOsmEnrichedNodes();
  console.log(`[EnrichOSM] Elementos OSM con etiquetas útiles encontrados: ${osmElements.length}`);

  const dbPlaces = await query('SELECT id, name, lat, lng, attributes_metadata FROM places');
  console.log(`[EnrichOSM] Locales en Supabase: ${dbPlaces.length}`);

  const matched = [];
  for (const el of osmElements) {
    const tags = el.tags || {};
    const osmName = normalizeName(tags.name);
    const osmLat = Number(el.lat ?? el.center?.lat);
    const osmLng = Number(el.lon ?? el.center?.lon);
    if (!osmName || !Number.isFinite(osmLat) || !Number.isFinite(osmLng)) continue;

    for (const dbPlace of dbPlaces) {
      const dbLat = Number(dbPlace.lat);
      const dbLng = Number(dbPlace.lng);
      if (!Number.isFinite(dbLat) || !Number.isFinite(dbLng)) continue;
      const distKm = haversineDistanceKm(osmLat, osmLng, dbLat, dbLng);
      if (distKm > 0.18) continue;

      const dbName = normalizeName(dbPlace.name);
      if (dbName === osmName || dbName.includes(osmName) || osmName.includes(dbName)) {
        matched.push({ dbPlace, tags, distKm });
        break;
      }
    }
  }

  console.log(`[EnrichOSM] Coincidencias exactas con locales de Supabase: ${matched.length}`);

  let updatedMeta = 0;
  let approvedPhotos = 0;

  for (const item of matched) {
    let meta = {};
    try {
      meta = typeof item.dbPlace.attributes_metadata === 'string'
        ? JSON.parse(item.dbPlace.attributes_metadata)
        : item.dbPlace.attributes_metadata || {};
    } catch {
      meta = {};
    }

    const website = item.tags.website || item.tags['contact:website'] || meta.website || null;
    const nextMeta = {
      ...meta,
      website,
      osm_tags: {
        ...(meta.osm_tags || {}),
        website: website || undefined,
        wikidata: item.tags.wikidata || undefined,
        wikimedia_commons: item.tags.wikimedia_commons || undefined,
        mapillary: item.tags.mapillary || undefined,
      },
    };

    try {
      await execute(
        'UPDATE places SET attributes_metadata = ? WHERE id = ?',
        [JSON.stringify(nextMeta), item.dbPlace.id]
      );
      updatedMeta += 1;
    } catch {
      // Continuar incluso si falla actualización de metadatos
    }

    const res = await verifiedPhotoService.verifyAndCatalogPlacePhoto(
      {
        id: item.dbPlace.id,
        name: item.dbPlace.name,
        lat: Number(item.dbPlace.lat),
        lng: Number(item.dbPlace.lng),
        website,
        attributes_metadata: nextMeta,
      },
      { persist: true, osmTags: nextMeta.osm_tags }
    );

    if (res.status === 'approved' && res.persisted) {
      approvedPhotos += 1;
      console.log(`  [OK ${res.confidence_score}/100] ${item.dbPlace.name} -> ${res.photo.provider} (${res.photo.photo_url.slice(0, 60)}...)`);
    }
  }

  console.log('[EnrichOSM] RESUMEN FINAL:', JSON.stringify({
    osm_candidates: osmElements.length,
    matched_in_supabase: matched.length,
    metadata_updated: updatedMeta,
    verified_photos_saved: approvedPhotos,
  }, null, 2));

  process.exit(0);
}

main().catch((err) => {
  console.error('[EnrichOSM] Error:', err.message);
  process.exit(1);
});
