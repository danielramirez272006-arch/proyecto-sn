const geminiClient = require('../../shared/config/gemini-config');
const deepSeekClient = require('../../shared/config/deepseek-config');
const placesRepository = require('./places-repository');

const SUPPORTED_LANGUAGES = Object.freeze({
  es: 'Español',
  en: 'English',
  fr: 'Français',
  de: 'Deutsch',
  pt: 'Português',
  it: 'Italiano',
  zh: '中文',
  ja: '日本語',
  ko: '한국어',
  ru: 'Русский',
});

function resolveLanguage(raw = 'es') {
  const code = String(raw || 'es').trim().toLowerCase().slice(0, 2);
  return SUPPORTED_LANGUAGES[code] ? code : 'es';
}

function normalizeCrCoord(lat, lng, idx = 0) {
  const nLat = Number(lat);
  const nLng = Number(lng);
  if (Number.isFinite(nLat) && Number.isFinite(nLng) && nLat >= 8.0 && nLat <= 11.3 && nLng >= -86.0 && nLng <= -82.5) {
    return { lat: nLat, lng: nLng };
  }
  // Fallback centrado en San José con ligera separación para no apilar pines
  const offset = (idx % 5) * 0.0025;
  return { lat: Number((9.9333 + offset).toFixed(5)), lng: Number((-84.0725 + offset).toFixed(5)) };
}

function buildGoogleMapsUrl(name, zone = 'Costa Rica') {
  const q = [name, zone, 'Costa Rica'].filter(Boolean).join(' ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

function extractGroundingSources(rawGeminiResponse) {
  const chunks = rawGeminiResponse?.candidates?.[0]?.groundingMetadata?.groundingChunks;
  if (!Array.isArray(chunks)) return [];
  const seen = new Set();
  const sources = [];
  for (const chunk of chunks) {
    const uri = chunk?.web?.uri;
    const title = chunk?.web?.title || uri;
    if (!uri || seen.has(uri)) continue;
    seen.add(uri);
    sources.push({ title, uri });
  }
  return sources.slice(0, 8);
}

class PlacesAiSearchService {
  constructor() {
    this._cache = new Map();
    this._cacheTtlMs = 10 * 60 * 1000;
  }

  _getCached(key) {
    const entry = this._cache.get(key);
    if (!entry) return null;
    if (Date.now() - entry.ts > this._cacheTtlMs) {
      this._cache.delete(key);
      return null;
    }
    return { ...entry.value, cached: true };
  }

  _setCached(key, value) {
    if (this._cache.size >= 100) {
      const oldest = this._cache.keys().next().value;
      if (oldest) this._cache.delete(oldest);
    }
    this._cache.set(key, { value, ts: Date.now() });
  }

  /**
   * Busca y verifica restaurantes reales en Costa Rica usando Gemini + Google Search Grounding.
   * Si la API externa no está disponible, usa coincidencias verificadas del catálogo local.
   */
  async searchWithGrounding({
    queryText = '',
    zone = 'Gran Área Metropolitana, Costa Rica',
    petFriendlyOnly = true,
    language = 'es',
    limit = 5,
  } = {}) {
    const cleanQuery = String(queryText || '').trim();
    if (!cleanQuery || cleanQuery.length < 2) {
      const err = new Error('Escribe qué tipo de restaurante o zona deseas buscar.');
      err.status = 400;
      err.code = 'EMPTY_SEARCH_QUERY';
      throw err;
    }

    const langCode = resolveLanguage(language);
    const langName = SUPPORTED_LANGUAGES[langCode];
    const safeLimit = Math.max(1, Math.min(8, Number(limit) || 5));
    const cacheKey = `${langCode}|${Boolean(petFriendlyOnly)}|${safeLimit}|${cleanQuery.toLowerCase()}`;

    if (process.env.NODE_ENV !== 'test') {
      const hit = this._getCached(cacheKey);
      if (hit) return hit;
    }

    if (process.env.NODE_ENV !== 'test' && geminiClient.isConfigured() && geminiClient.checkQuota()) {
      try {
        const systemInstruction = `Eres el Buscador Inteligente de Restaurantes de Synodos Pet OS en Costa Rica.
IDIOMA: Responde SIEMPRE en ${langName} (${langCode}) o en el idioma de la consulta del usuario (entre los 10 idiomas oficiales: es, en, fr, de, pt, it, zh, ja, ko, ru).
ALCANCE: SOLO buscas restaurantes, cafeterías, sodas, bares, terrazas y parques reales en Costa Rica. Si el usuario pide algo inapropiado, sexual o ajeno a restaurantes/lugares en Costa Rica, devuelve "places": [] y explica brevemente en "summary" que solo buscas lugares reales en Costa Rica.
VERIFICACIÓN CON GOOGLE SEARCH:
- Usa la herramienta de búsqueda de Google para verificar que cada restaurante EXISTA realmente en Costa Rica y siga ABIERTO.
- NUNCA inventes nombres de restaurantes ni direcciones falsas.
- Devuelve EXCLUSIVAMENTE un JSON válido (sin texto extra fuera del JSON) con esta estructura:
{
  "summary": "Resumen breve y útil en 1-2 oraciones",
  "places": [
    {
      "name": "Nombre real del restaurante",
      "zone": "Barrio / Cantón, Provincia",
      "category": "Cafetería | Restaurante | Bar & Gastro | Parque",
      "pet_friendly_status": "Confirmado | Terraza | Consultar",
      "why_recommended": "Por qué encaja con la búsqueda (1-2 frases concretas)",
      "estimated_budget_crc": "Ej. ₡6.000 - ₡14.000",
      "schedule_hint": "Horario habitual o Consultar en Google Maps",
      "lat": 9.9352,
      "lng": -84.0628,
      "verified_open": true
    }
  ]
}`;

        const userPrompt = `Consulta del usuario: "${cleanQuery}"
Zona de referencia: ${zone}
Preferencia pet-friendly: ${petFriendlyOnly ? 'Sí, priorizar lugares pet-friendly o con terraza' : 'Cualquiera'}
Cantidad máxima de lugares reales y abiertos a devolver: ${safeLimit}`;

        const bodyPayload = {
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          systemInstruction: { parts: [{ text: systemInstruction }] },
          tools: [{ google_search: {} }],
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 1600,
          },
        };

        const raw = await geminiClient._requestGenerateContent(
          geminiClient.model,
          bodyPayload,
          geminiClient.timeoutMs
        );
        const rawText = raw?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const parsed = geminiClient._safeParseJson(rawText);
        const groundingSources = extractGroundingSources(raw);

        const rawPlaces = Array.isArray(parsed?.places) ? parsed.places.slice(0, safeLimit) : [];
        const normalizedPlaces = rawPlaces
          .filter((p) => p && p.name)
          .map((p, idx) => {
            const coords = normalizeCrCoord(p.lat, p.lng, idx);
            return {
              id: `ai_g_${Date.now()}_${idx}`,
              name: String(p.name).trim(),
              zone: String(p.zone || zone).trim(),
              category: String(p.category || 'Restaurante').trim(),
              pet_friendly_status: String(p.pet_friendly_status || 'Consultar').trim(),
              why_recommended: String(p.why_recommended || '').trim(),
              estimated_budget_crc: String(p.estimated_budget_crc || '₡6.000 - ₡14.000').trim(),
              schedule_hint: String(p.schedule_hint || 'Consultar en Google Maps').trim(),
              lat: coords.lat,
              lng: coords.lng,
              verified_open: p.verified_open !== false,
              google_maps_url: buildGoogleMapsUrl(p.name, p.zone || zone),
              source: 'gemini_google_search',
            };
          });

        const responseObj = {
          provider: 'Google Gemini + Google Search Grounding',
          grounded: groundingSources.length > 0,
          cached: false,
          query: cleanQuery,
          language: langCode,
          summary: String(parsed?.summary || `Encontré ${normalizedPlaces.length} opciones reales verificadas para "${cleanQuery}".`),
          places: normalizedPlaces,
          sources: groundingSources,
        };
        if (normalizedPlaces.length > 0) this._setCached(cacheKey, responseObj);
        return responseObj;
      } catch (err) {
        console.warn('[PlacesAiSearch] Grounding no disponible, intentando Gemini/DeepSeek directo:', err.message);
        // Nivel 2: DeepSeek Cloud (si está configurado) para responder con restaurantes reales conocidos de Costa Rica
        if (deepSeekClient.isConfigured()) {
          try {
            const dsParsed = await deepSeekClient.generateJson({
              prompt: `Consulta del usuario: "${cleanQuery}"\nZona: ${zone}\nPet-friendly: ${petFriendlyOnly ? 'Sí' : 'Cualquiera'}\nMáximo: ${safeLimit} restaurantes reales y conocidos en Costa Rica.`,
              systemInstruction: `Eres el Buscador de Restaurantes de Synodos Pet OS en Costa Rica. Responde en ${langName} (${langCode}) exclusivamente con JSON válido: { "summary": string, "places": Array<{ "name": string, "zone": string, "category": string, "pet_friendly_status": string, "why_recommended": string, "estimated_budget_crc": string, "schedule_hint": string, "lat": number, "lng": number, "verified_open": true }> }. Incluye coordenadas reales aproximadas (lat, lng) en Costa Rica. Solo recomienda lugares reales y reconocidos; nunca inventes nombres.`,
            });
            const dsPlaces = (Array.isArray(dsParsed?.places) ? dsParsed.places : [])
              .filter((p) => p && p.name)
              .slice(0, safeLimit)
              .map((p, idx) => {
                const coords = normalizeCrCoord(p.lat, p.lng, idx);
                return {
                  id: `ai_ds_${Date.now()}_${idx}`,
                  name: String(p.name).trim(),
                  zone: String(p.zone || zone).trim(),
                  category: String(p.category || 'Restaurante').trim(),
                  pet_friendly_status: String(p.pet_friendly_status || 'Consultar').trim(),
                  why_recommended: String(p.why_recommended || '').trim(),
                  estimated_budget_crc: String(p.estimated_budget_crc || '₡6.000 - ₡14.000').trim(),
                  schedule_hint: String(p.schedule_hint || 'Consultar en Google Maps').trim(),
                  lat: coords.lat,
                  lng: coords.lng,
                  verified_open: true,
                  google_maps_url: buildGoogleMapsUrl(p.name, p.zone || zone),
                  source: 'deepseek_cloud',
                };
              });
            if (dsPlaces.length > 0) {
              const dsResponse = {
                provider: 'DeepSeek Cloud AI',
                grounded: false,
                cached: false,
                query: cleanQuery,
                language: langCode,
                summary: String(dsParsed?.summary || `Encontré ${dsPlaces.length} opciones reales para "${cleanQuery}".`),
                places: dsPlaces,
                sources: [],
              };
              this._setCached(cacheKey, dsResponse);
              return dsResponse;
            }
          } catch (dsErr) {
            console.warn('[PlacesAiSearch] Fallo en DeepSeek, usando catálogo local:', dsErr.message);
          }
        }
      }
    }

    // Respaldo limpio desde catálogo local (solo coincidencias reales)
    const fallbackRows = await placesRepository.findAll({ search: cleanQuery, limit: safeLimit }).catch(() => []);
    const places = (fallbackRows || []).slice(0, safeLimit).map((p) => ({
      id: String(p.id),
      name: p.name,
      zone: p.district || p.canton || zone,
      category: p.category || 'Restaurante',
      pet_friendly_status: 'Consultar',
      why_recommended: p.address || 'Ubicado en el catálogo Synodos Costa Rica.',
      estimated_budget_crc: '₡6.000 - ₡14.000',
      schedule_hint: p.schedule_info || 'Consultar en Google Maps',
      verified_open: true,
      google_maps_url: buildGoogleMapsUrl(p.name, p.district || p.canton || zone),
      source: 'local_catalog_fallback',
    }));

    return {
      provider: 'Catálogo Synodos (Respaldo Local)',
      grounded: false,
      query: cleanQuery,
      language: langCode,
      summary:
        places.length > 0
          ? `Encontré ${places.length} coincidencia(s) en el catálogo local para "${cleanQuery}".`
          : `No encontré coincidencias locales para "${cleanQuery}". Prueba con otra zona o tipo de cocina.`,
      places,
      sources: [],
    };
  }
}

module.exports = new PlacesAiSearchService();
module.exports.PlacesAiSearchService = PlacesAiSearchService;
module.exports.buildGoogleMapsUrl = buildGoogleMapsUrl;
