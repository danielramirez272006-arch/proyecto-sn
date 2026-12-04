const { haversineDistanceKm } = require('../utils/geo-math');

const PANORAMAX_SEARCH_URL = 'https://api.panoramax.xyz/api/search';
const USER_AGENT = 'Synodos-PetOS/1.0 (https://synodos-pet-os.onrender.com)';

function buildBbox(lat, lng, radiusMeters = 65) {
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

class PanoramaxPlacesClient {
  constructor({ timeoutMs = 6000, enabled = true } = {}) {
    this.timeoutMs = timeoutMs;
    this.enabled = enabled;
  }

  /**
   * Consulta fotografías reales de calle/fachada en Panoramax (API STAC 100% abierta y gratuita).
   */
  async findFacadePhotos({ lat, lng, radiusMeters = 65, limit = 5, fetchImpl = fetch } = {}) {
    if (!this.enabled) return [];
    const numLat = Number(lat);
    const numLng = Number(lng);
    if (!Number.isFinite(numLat) || !Number.isFinite(numLng)) return [];

    const params = new URLSearchParams({
      bbox: buildBbox(numLat, numLng, radiusMeters),
      limit: String(Math.min(10, Math.max(1, Number(limit) || 5))),
    });

    let resp;
    try {
      resp = await fetchImpl(`${PANORAMAX_SEARCH_URL}?${params.toString()}`, {
        headers: {
          'User-Agent': USER_AGENT,
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch {
      return [];
    }

    if (!resp.ok) return [];
    const json = await resp.json().catch(() => null);
    const features = Array.isArray(json?.features) ? json.features : [];

    return features
      .map((feature) => {
        const coords = Array.isArray(feature?.geometry?.coordinates) ? feature.geometry.coordinates : null;
        const itemLng = coords ? Number(coords[0]) : null;
        const itemLat = coords ? Number(coords[1]) : null;
        const distKm =
          Number.isFinite(itemLat) && Number.isFinite(itemLng)
            ? haversineDistanceKm(numLat, numLng, itemLat, itemLng)
            : null;

        const assets = feature?.assets || {};
        const photoAsset = assets.hd || assets.sd || assets.thumb || null;
        const photoUrl = photoAsset?.href || null;
        if (!photoUrl) return null;

        const props = feature?.properties || {};
        const producer = Array.isArray(props.providers) && props.providers.length > 0
          ? props.providers[0]?.name
          : props['pers:interior_orientation'] ? 'Panoramax Contributor' : 'Panoramax';

        const license = props.license || 'CC-BY-SA-4.0';
        const collectionId = feature.collection || '';
        const itemId = feature.id || '';

        return {
          provider: 'panoramax',
          external_photo_id: itemId ? `panoramax:${itemId}` : null,
          photo_url: photoUrl,
          author: producer || 'Panoramax Contributor',
          license,
          license_url: 'https://creativecommons.org/licenses/by-sa/4.0/',
          source_page_url:
            collectionId && itemId
              ? `https://api.panoramax.xyz/#focus=pic&pic=${encodeURIComponent(itemId)}`
              : 'https://api.panoramax.xyz/',
          description: props.title || 'Fotografía callejera de fachada (Panoramax)',
          captured_at: props.datetime || null,
          lat: itemLat,
          lng: itemLng,
          distance_km: distKm,
          has_exact_identifier: false,
        };
      })
      .filter(Boolean)
      .sort((a, b) => (a.distance_km ?? 99) - (b.distance_km ?? 99));
  }
}

module.exports = new PanoramaxPlacesClient();
module.exports.PanoramaxPlacesClient = PanoramaxPlacesClient;
