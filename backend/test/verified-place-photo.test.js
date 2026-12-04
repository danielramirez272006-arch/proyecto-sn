const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

process.env.NODE_ENV = 'test';

const {
  assertZeroCostProvider,
  scorePhotoCandidate,
  verifyAndCatalogPlacePhoto,
  MIN_APPROVAL_SCORE,
} = require('../src/modules/places/verified-place-photo-service');

describe('Pipeline de fotografías verificadas sin costo (OSM + Wikidata + Commons + Panoramax)', () => {
  it('bloquea proveedores con facturación o experimentales (google_places, foursquare, yelp, meta)', () => {
    for (const blocked of ['google_places', 'foursquare', 'yelp', 'meta']) {
      assert.throws(
        () => assertZeroCostProvider(blocked),
        (err) => err.code === 'COST_POLICY_BLOCKED' && err.status === 403
      );
    }

    for (const freeProvider of ['openstreetmap', 'wikidata', 'wikimedia_commons', 'panoramax', 'mapillary']) {
      const policy = assertZeroCostProvider(freeProvider);
      assert.equal(policy.allowed, true);
      assert.equal(policy.requiresBilling, false);
    }
  });

  it('calcula exactamente 100 puntos cuando coinciden identificador (40), nombre (25), ubicación (20), procedencia (10) y metadatos (5)', () => {
    const place = { id: 'plc_franco', name: 'Franco Café', lat: 9.9352, lng: -84.0628 };
    const candidate = {
      provider: 'wikidata',
      external_photo_id: 'wikidata:Q12345:Franco.jpg',
      has_exact_identifier: true,
      matched_name: 'Franco Café',
      description: 'Cafetería en Barrio Escalante, San José',
      photo_url: 'https://upload.wikimedia.org/wikipedia/commons/franco.jpg',
      source_page_url: 'https://commons.wikimedia.org/wiki/File:Franco.jpg',
      author: 'Ana Mora',
      license: 'CC-BY-SA-4.0',
      lat: 9.93525,
      lng: -84.06282,
    };

    const result = scorePhotoCandidate(place, candidate);
    assert.equal(result.total_score, 100);
    assert.equal(result.approved, true);
    assert.deepEqual(result.breakdown, {
      exact_identifier: 40,
      name_match: 25,
      location_match: 20,
      verifiable_provenance: 10,
      compatible_metadata: 5,
    });
  });

  it('rechaza imágenes con baja coincidencia y responde "Fotografía no disponible"', async () => {
    const place = { id: 'plc_soda', name: 'Soda La Esquina Tica', lat: 9.93, lng: -84.08 };
    const mockFetch = async () => ({
      ok: true,
      json: async () => ({
        features: [
          {
            id: 'px_1',
            collection: 'col_1',
            geometry: { coordinates: [-84.085, 9.935] },
            assets: { hd: { href: 'https://api.panoramax.xyz/img/1.jpg' } },
            properties: { title: 'Calle genérica sin relación', license: 'CC-BY-SA-4.0' },
          },
        ],
      }),
    });

    const outcome = await verifyAndCatalogPlacePhoto(place, {
      persist: false,
      fetchImpl: mockFetch,
    });

    assert.equal(outcome.status, 'no_reliable_photo');
    assert.equal(outcome.display_message, 'Fotografía no disponible');
    assert.equal(outcome.persisted, false);
    assert.ok(outcome.best_candidate_score < MIN_APPROVAL_SCORE);
  });

  it('aprueba automáticamente cuando Wikidata + Commons alcanzan puntuación >= 60', async () => {
    const place = { id: 'plc_teatro', name: 'Café Teatro Nacional', lat: 9.9333, lng: -84.0771 };
    const mockFetch = async (url) => {
      if (String(url).includes('wikidata.org')) {
        return {
          ok: true,
          json: async () => ({
            entities: {
              Q999: {
                labels: { es: { value: 'Café Teatro Nacional' } },
                descriptions: { es: { value: 'Cafetería histórica en San José' } },
                claims: {
                  P18: [{ mainsnak: { datavalue: { value: 'Cafe_Teatro_Nacional.jpg' } } }],
                  P625: [{ mainsnak: { datavalue: { value: { latitude: 9.93331, longitude: -84.07712 } } } }],
                },
              },
            },
          }),
        };
      }
      if (String(url).includes('commons.wikimedia.org')) {
        return {
          ok: true,
          json: async () => ({
            query: {
              pages: {
                1: {
                  imageinfo: [
                    {
                      thumburl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/Cafe_Teatro.jpg',
                      descriptionurl: 'https://commons.wikimedia.org/wiki/File:Cafe_Teatro_Nacional.jpg',
                      extmetadata: {
                        Artist: { value: 'Carlos Jiménez' },
                        LicenseShortName: { value: 'CC-BY-SA-4.0' },
                        ImageDescription: { value: 'Fachada Café Teatro Nacional' },
                      },
                    },
                  ],
                },
              },
            },
          }),
        };
      }
      return { ok: true, json: async () => ({ features: [], query: { pages: {} } }) };
    };

    const outcome = await verifyAndCatalogPlacePhoto(place, {
      persist: false,
      osmTags: { wikidata: 'Q999' },
      fetchImpl: mockFetch,
    });

    assert.equal(outcome.status, 'approved');
    assert.equal(outcome.confidence_score, 100);
    assert.equal(outcome.photo.provider, 'wikidata');
    assert.equal(outcome.photo.author, 'Carlos Jiménez');
    assert.equal(outcome.photo.license, 'CC-BY-SA-4.0');
  });

  it('extrae og:image del sitio web oficial del restaurante y bloquea URLs privadas (anti-SSRF)', async () => {
    const { normalizeWebsiteUrl } = require('../src/shared/clients/official-website-photo-client');
    assert.equal(normalizeWebsiteUrl('http://127.0.0.1/admin'), null);
    assert.equal(normalizeWebsiteUrl('http://192.168.1.5/test'), null);
    assert.equal(normalizeWebsiteUrl('http://localhost:4000'), null);

    const place = {
      id: 'plc_cafe_miel',
      name: 'Café Miel Garage',
      lat: 9.934,
      lng: -84.065,
      website: 'https://cafemiel.cr',
    };
    const mockFetch = async (url) => {
      if (String(url).startsWith('https://cafemiel.cr')) {
        return {
          ok: true,
          headers: { get: () => 'text/html; charset=utf-8' },
          text: async () => `
            <html><head>
              <meta property="og:title" content="Café Miel Garage — San José" />
              <meta property="og:description" content="Café de especialidad y terraza pet-friendly" />
              <meta property="og:image" content="https://cafemiel.cr/images/terraza-real.jpg" />
            </head></html>
          `,
        };
      }
      return { ok: true, json: async () => ({ features: [], query: { pages: {}, search: [] } }) };
    };

    const outcome = await verifyAndCatalogPlacePhoto(place, {
      persist: false,
      fetchImpl: mockFetch,
    });

    assert.equal(outcome.status, 'approved');
    assert.equal(outcome.confidence_score, 100);
    assert.equal(outcome.photo.provider, 'official_website');
    assert.equal(outcome.photo.photo_url, 'https://cafemiel.cr/images/terraza-real.jpg');
  });

  it('rechaza una foto candidata si Gemini Vision detecta que es un logo o banner genérico', async () => {
    const place = {
      id: 'plc_logo_test',
      name: 'Café Logo',
      lat: 9.934,
      lng: -84.065,
      website: 'https://cafelogo.cr',
    };
    const mockFetch = async (url) => {
      if (String(url).startsWith('https://cafelogo.cr')) {
        return {
          ok: true,
          headers: { get: () => 'text/html' },
          text: async () => `<html><head><meta property="og:title" content="Café Logo" /><meta property="og:image" content="https://cafelogo.cr/banner.jpg" /></head></html>`,
        };
      }
      return { ok: true, json: async () => ({ features: [], query: { pages: {}, search: [] } }) };
    };

    const outcome = await verifyAndCatalogPlacePhoto(place, {
      persist: false,
      fetchImpl: mockFetch,
      verifyWithVision: true,
      visionValidator: async () => ({ valid: false, reason: 'Solo muestra un banner promocional' }),
    });

    assert.equal(outcome.status, 'rejected_by_vision');
    assert.equal(outcome.display_message, 'Fotografía no disponible');
    assert.equal(outcome.persisted, false);
  });
});
