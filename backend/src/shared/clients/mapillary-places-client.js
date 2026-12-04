const { haversineDistanceKm } = require('../utils/geo-math');

const MAPILLARY_API_URL = 'https://graph.mapillary.com/images';

function buildBbox(lat, lng, radiusMeters = 50) {
  const latDelta = radiusMeters / 111320;
  const cosLat = Math.max(0.2, Math.cos((lat * Math.PI) / 180));
  const lngDelta = radiusMeters / (111320 * cosLat);
  return [
    (lng - lngDelta).toFixed(6),
    (lat - latDelta).toFixed(6),
    (lng + lngDelta).toFixed(6),
    (lat + latDelta).toFixed(6),
  ].join(',');
}

class MapillaryPlacesClient {
  constructor({ accessToken = process.env.MAPILLARY_ACCESS_TOKEN || '', timeoutMs = 6000 } = {}) {
    this.accessToken = String(accessToken || '').trim();
    this.timeoutMs = timeoutMs;
  }

  isConfigured() {
    return this.accessToken.length > 0;
  }

  /**
   * Busca imágenes de fachadas en Mapillary (solo si MAPILLARY_ACCESS_TOKEN gratuito está configurado).
   */
  async findFacadePhotos({ lat, lng, radiusMeters = 50, limit = 5, explicitId = null, fetchImpl = fetch } = {}) {
    if (!this.isConfigured()) return [];

    if (explicitId) {
      const cleanId = String(explicitId).replace(/^mapillary:/i, '').trim();
      if (!cleanId) return [];
      try {
        const resp = await fetchImpl(
          `https://graph.mapillary.com/${encodeURIComponent(cleanId)}?fields=id,thumb_1024_url,captured_at,geometry,creator`,
          {
            headers: {
              Authorization: `OAuth ${this.accessToken}`,
              Accept: 'application/json',
            },
            signal: AbortSignal.timeout(this.timeoutMs),
          }
        );
        if (!resp.ok) return [];
        const item = await resp.json().catch(() => null);
        if (!item?.thumb_1024_url) return [];
        const coords = Array.isArray(item?.geometry?.coordinates) ? item.geometry.coordinates : null;
        const itemLng = coords ? Number(coords[0]) : null;
        const itemLat = coords ? Number(coords[1]) : null;
        const distKm =
          Number.isFinite(Number(lat)) && Number.isFinite(Number(lng)) && Number.isFinite(itemLat) && Number.isFinite(itemLng)
            ? haversineDistanceKm(Number(lat), Number(lng), itemLat, itemLng)
            : null;
        return [{
          provider: 'mapillary',
          external_photo_id: `mapillary:${item.id}`,
          photo_url: item.thumb_1024_url,
          author: item.creator?.username || 'Mapillary Contributor',
          license: 'CC-BY-SA-4.0',
          license_url: 'https://creativecommons.org/licenses/by-sa/4.0/',
          source_page_url: `https://www.mapillary.com/app/?pKey=${encodeURIComponent(item.id)}`,
          description: 'Fotografía de fachada vinculada vía Mapillary',
          captured_at: item.captured_at || null,
          lat: itemLat,
          lng: itemLng,
          distance_km: distKm,
          has_exact_identifier: true,
        }];
      } catch {
        return [];
      }
    }

    const numLat = Number(lat);
    const numLng = Number(lng);
    if (!Number.isFinite(numLat) || !Number.isFinite(numLng)) return [];

    const params = new URLSearchParams({
      fields: 'id,thumb_1024_url,captured_at,geometry,creator',
      bbox: buildBbox(numLat, numLng, radiusMeters),
      limit: String(Math.min(10, Math.max(1, Number(limit) || 5))),
    });

    let resp;
    try {
      resp = await fetchImpl(`${MAPILLARY_API_URL}?${params.toString()}`, {
        headers: {
          Authorization: `OAuth ${this.accessToken}`,
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch {
      return [];
    }

    if (!resp.ok) return [];
    const json = await resp.json().catch(() => null);
    const items = Array.isArray(json?.data) ? json.data : [];

    return items
      .filter((item) => item?.thumb_1024_url)
      .map((item) => {
        const coords = Array.isArray(item?.geometry?.coordinates) ? item.geometry.coordinates : null;
        const itemLng = coords ? Number(coords[0]) : null;
        const itemLat = coords ? Number(coords[1]) : null;
        const distKm =
          Number.isFinite(itemLat) && Number.isFinite(itemLng)
            ? haversineDistanceKm(numLat, numLng, itemLat, itemLng)
            : null;
        return {
          provider: 'mapillary',
          external_photo_id: `mapillary:${item.id}`,
          photo_url: item.thumb_1024_url,
          author: item.creator?.username || 'Mapillary Contributor',
          license: 'CC-BY-SA-4.0',
          license_url: 'https://creativecommons.org/licenses/by-sa/4.0/',
          source_page_url: `https://www.mapillary.com/app/?pKey=${encodeURIComponent(item.id)}`,
          description: 'Fotografía callejera cercana en Mapillary',
          captured_at: item.captured_at || null,
          lat: itemLat,
          lng: itemLng,
          distance_km: distKm,
          has_exact_identifier: false,
        };
      })
      .sort((a, b) => (a.distance_km ?? 99) - (b.distance_km ?? 99));
  }
}

module.exports = new MapillaryPlacesClient();
module.exports.MapillaryPlacesClient = MapillaryPlacesClient;
