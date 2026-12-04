const crypto = require('node:crypto');
const { query, execute } = require('../../shared/config/database');
const { haversineDistanceKm } = require('../../shared/utils/geo-math');
const wikimediaPlacesClient = require('../../shared/clients/wikimedia-places-client');
const panoramaxPlacesClient = require('../../shared/clients/panoramax-places-client');
const mapillaryPlacesClient = require('../../shared/clients/mapillary-places-client');
const officialWebsitePhotoClient = require('../../shared/clients/official-website-photo-client');
const geminiClient = require('../../shared/config/gemini-config');
const photoSecurityValidator = require('./photo-security-validator');
const supabasePhotoStorage = require('./supabase-photo-storage');

const MIN_APPROVAL_SCORE = 60;

/**
 * Política de costos estricta para fuentes de fotografías:
 * Bloquea cualquier proveedor que requiera facturación, suscripción o créditos.
 * Yelp y Meta permanecen bloqueados por defecto como experimentales hasta comprobar cobertura y condiciones sin costo.
 */
const PROVIDER_COST_POLICY = Object.freeze({
  openstreetmap: {
    id: 'openstreetmap',
    tier: 'primary_free',
    requiresBilling: false,
    requiresCredits: false,
    requiresSubscription: false,
    experimental: false,
    allowed: true,
    notes: 'Datos abiertos ODbL (etiquetas wikidata, wikimedia_commons, image, panoramax, mapillary).',
  },
  wikidata: {
    id: 'wikidata',
    tier: 'primary_free',
    requiresBilling: false,
    requiresCredits: false,
    requiresSubscription: false,
    experimental: false,
    allowed: true,
    notes: 'Base estructurada CC0 gratuita (propiedad P18 y coordenadas P625).',
  },
  wikimedia_commons: {
    id: 'wikimedia_commons',
    tier: 'primary_free',
    requiresBilling: false,
    requiresCredits: false,
    requiresSubscription: false,
    experimental: false,
    allowed: true,
    notes: 'Repositorio abierto gratuito con autor y licencia explícita (CC-BY / CC-BY-SA / CC0).',
  },
  panoramax: {
    id: 'panoramax',
    tier: 'primary_free',
    requiresBilling: false,
    requiresCredits: false,
    requiresSubscription: false,
    experimental: false,
    allowed: true,
    notes: 'API STAC abierta y gratuita para fachadas geolocalizadas.',
  },
  mapillary: {
    id: 'mapillary',
    tier: 'primary_free_token',
    requiresBilling: false,
    requiresCredits: false,
    requiresSubscription: false,
    experimental: false,
    allowed: true,
    notes: 'Gratuita con token de desarrollador sin facturación (MAPILLARY_ACCESS_TOKEN).',
  },
  official_website: {
    id: 'official_website',
    tier: 'primary_free',
    requiresBilling: false,
    requiresCredits: false,
    requiresSubscription: false,
    experimental: false,
    allowed: true,
    notes: 'Metaetiqueta pública og:image / twitter:image desde el sitio web oficial del restaurante (con protección anti-SSRF).',
  },
  yelp: {
    id: 'yelp',
    tier: 'experimental_blocked',
    requiresBilling: true,
    requiresCredits: true,
    requiresSubscription: true,
    experimental: true,
    allowed: false,
    notes: 'Fuente experimental bloqueada: requiere revisión de términos y límites sin facturación.',
  },
  meta: {
    id: 'meta',
    tier: 'experimental_blocked',
    requiresBilling: true,
    requiresCredits: false,
    requiresSubscription: true,
    experimental: true,
    allowed: false,
    notes: 'Fuente experimental bloqueada: requiere revisión de permisos Graph API y condiciones comerciales.',
  },
  google_places: {
    id: 'google_places',
    tier: 'paid_blocked',
    requiresBilling: true,
    requiresCredits: true,
    requiresSubscription: false,
    experimental: false,
    allowed: false,
    notes: 'Bloqueado por regla de costos (facturación por solicitud / Google Cloud Billing).',
  },
  foursquare: {
    id: 'foursquare',
    tier: 'paid_blocked',
    requiresBilling: true,
    requiresCredits: true,
    requiresSubscription: true,
    experimental: false,
    allowed: false,
    notes: 'Bloqueado por regla de costos en pipeline de fotografías verificadas.',
  },
});

const OPEN_LICENSE_REGEX = /(cc|creative commons|cc0|public domain|pd|by-sa|by-4\.0|by-3\.0|gfdl|etalab|open|sitio web oficial)/i;

function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenizeName(value) {
  const stopWords = new Set([
    'de', 'la', 'el', 'los', 'las', 'y', 'en', 'del', 'san', 'jose',
    'costa', 'rica', 'restaurante', 'restaurant', 'cafe', 'bar', 'soda',
  ]);
  return new Set(
    normalizeText(value)
      .split(' ')
      .filter((t) => t.length >= 2 && !stopWords.has(t))
  );
}

function calculateNameSimilarity(nameA, nameB) {
  const normA = normalizeText(nameA);
  const normB = normalizeText(nameB);
  if (!normA || !normB) return 0;
  if (normA === normB) return 1;
  if (normA.includes(normB) || normB.includes(normA)) return 0.9;

  const setA = tokenizeName(nameA);
  const setB = tokenizeName(nameB);
  if (setA.size === 0 || setB.size === 0) return 0;

  let hits = 0;
  for (const token of setA) {
    if (setB.has(token)) hits += 1;
  }
  return hits / Math.min(setA.size, setB.size);
}

function assertZeroCostProvider(providerId) {
  const key = String(providerId || '').trim().toLowerCase();
  const policy = PROVIDER_COST_POLICY[key];
  if (!policy) {
    const err = new Error(`Proveedor de imágenes no registrado en política de costos: ${key || 'desconocido'}`);
    err.code = 'COST_POLICY_UNVERIFIED_PROVIDER';
    err.status = 403;
    throw err;
  }
  if (!policy.allowed || policy.requiresBilling || policy.requiresCredits || policy.requiresSubscription) {
    const err = new Error(`Proveedor bloqueado por regla de costos o fase experimental: ${key}`);
    err.code = 'COST_POLICY_BLOCKED';
    err.status = 403;
    throw err;
  }
  return policy;
}

function isValidHttpsUrl(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || '').trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Calcula la puntuación de confianza (0 a 100 puntos):
 * - Identificador exacto: 40 puntos
 * - Nombre coincidente: 25 puntos
 * - Ubicación coincidente: 20 puntos
 * - Procedencia verificable: 10 puntos
 * - Metadatos compatibles: 5 puntos
 */
function scorePhotoCandidate(place, candidate) {
  const exactIdentifier = candidate.has_exact_identifier ? 40 : 0;

  const candidateText = [
    candidate.matched_name,
    candidate.description,
    candidate.external_photo_id,
  ].filter(Boolean).join(' ');
  const nameSim = calculateNameSimilarity(place?.name, candidateText);
  let nameMatch = 0;
  if (nameSim >= 0.85) nameMatch = 25;
  else if (nameSim >= 0.6) nameMatch = 18;
  else if (nameSim >= 0.4) nameMatch = 10;

  let locationMatch = 0;
  let distanceKm = Number.isFinite(Number(candidate.distance_km)) ? Number(candidate.distance_km) : null;
  if (
    distanceKm === null &&
    Number.isFinite(Number(place?.lat)) &&
    Number.isFinite(Number(place?.lng)) &&
    Number.isFinite(Number(candidate?.lat)) &&
    Number.isFinite(Number(candidate?.lng))
  ) {
    distanceKm = haversineDistanceKm(
      Number(place.lat),
      Number(place.lng),
      Number(candidate.lat),
      Number(candidate.lng)
    );
  }

  if (distanceKm !== null) {
    if (distanceKm <= 0.06) locationMatch = 20;
    else if (distanceKm <= 0.15) locationMatch = 14;
    else if (distanceKm <= 0.35) locationMatch = 8;
  }

  const policy = PROVIDER_COST_POLICY[String(candidate.provider || '').toLowerCase()];
  const hasValidProvenance =
    Boolean(policy?.allowed) &&
    isValidHttpsUrl(candidate.photo_url) &&
    isValidHttpsUrl(candidate.source_page_url);
  const verifiableProvenance = hasValidProvenance ? 10 : 0;

  const hasAuthor = Boolean(candidate.author && String(candidate.author).trim().length >= 2);
  const hasOpenLicense = Boolean(candidate.license && OPEN_LICENSE_REGEX.test(String(candidate.license)));
  const hasDescription = Boolean(candidate.description && String(candidate.description).trim().length >= 4);
  let compatibleMetadata = 0;
  if (hasAuthor && hasOpenLicense && hasDescription) compatibleMetadata = 5;
  else if (hasAuthor && (hasOpenLicense || hasDescription)) compatibleMetadata = 3;

  const totalScore =
    exactIdentifier +
    nameMatch +
    locationMatch +
    verifiableProvenance +
    compatibleMetadata;

  return {
    total_score: totalScore,
    approved: totalScore >= MIN_APPROVAL_SCORE && hasValidProvenance && hasOpenLicense,
    distance_km: distanceKm !== null ? Number(distanceKm.toFixed(4)) : null,
    name_similarity: Number(nameSim.toFixed(3)),
    breakdown: {
      exact_identifier: exactIdentifier,
      name_match: nameMatch,
      location_match: locationMatch,
      verifiable_provenance: verifiableProvenance,
      compatible_metadata: compatibleMetadata,
    },
  };
}

class VerifiedPlacePhotoService {
  getProviderCostPolicy() {
    return Object.values(PROVIDER_COST_POLICY).map((entry) => ({
      ...entry,
      configured:
        entry.id === 'mapillary'
          ? mapillaryPlacesClient.isConfigured()
          : entry.allowed,
    }));
  }

  async _collectCandidatesFromOpenSources(place, { osmTags = {}, externalLinks = [], fetchImpl = fetch } = {}) {
    const candidates = [];

    const wikidataId =
      osmTags.wikidata ||
      externalLinks.find((l) => l.provider === 'wikidata')?.external_id ||
      place?.attributes_metadata?.osm_tags?.wikidata ||
      null;

    const commonsTag =
      osmTags.wikimedia_commons ||
      place?.attributes_metadata?.osm_tags?.wikimedia_commons ||
      null;

    const mapillaryTag =
      osmTags.mapillary ||
      place?.attributes_metadata?.osm_tags?.mapillary ||
      null;

    const officialWebsite =
      osmTags.website ||
      osmTags['contact:website'] ||
      place?.website ||
      place?.attributes_metadata?.website ||
      place?.attributes_metadata?.osm_tags?.website ||
      null;

    // 0. Sitio web oficial del restaurante (og:image / twitter:image con anti-SSRF)
    if (officialWebsite && assertZeroCostProvider('official_website').allowed) {
      const siteCandidate = await officialWebsitePhotoClient.extractOfficialPhoto({
        websiteUrl: officialWebsite,
        placeName: place?.name || '',
        fetchImpl,
      });
      if (siteCandidate) {
        candidates.push({
          ...siteCandidate,
          lat: place?.lat ?? null,
          lng: place?.lng ?? null,
          distance_km: 0,
        });
      }
    }

    // 1. Wikidata (QID exacto vinculado al restaurante)
    if (wikidataId && assertZeroCostProvider('wikidata').allowed) {
      const wdCandidate = await wikimediaPlacesClient.fetchWikidataEntityPhoto(wikidataId, { fetchImpl });
      if (wdCandidate) {
        candidates.push({ ...wdCandidate, has_exact_identifier: true });
      }
    }

    // 2. Wikimedia Commons (archivo explícito en OSM o búsqueda geográfica por nombre + coordenadas)
    if (assertZeroCostProvider('wikimedia_commons').allowed) {
      if (commonsTag && /^File:/i.test(String(commonsTag).trim())) {
        const cmCandidate = await wikimediaPlacesClient.fetchCommonsFileMetadata(commonsTag, { fetchImpl });
        if (cmCandidate) {
          candidates.push({ ...cmCandidate, has_exact_identifier: true });
        }
      }

      if (place?.name && Number.isFinite(Number(place.lat)) && Number.isFinite(Number(place.lng))) {
        const wikiGeo = await wikimediaPlacesClient.findPlacePhoto({
          name: place.name,
          lat: place.lat,
          lng: place.lng,
          maxDistanceKm: 0.4,
          fetchImpl,
        });
        if (wikiGeo?.photo_url) {
          candidates.push({
            provider: 'wikimedia_commons',
            external_photo_id: wikiGeo.external_id ? `wikimedia:${wikiGeo.external_id}` : null,
            photo_url: wikiGeo.photo_url,
            author: wikiGeo.author || 'Wikimedia Commons',
            license: wikiGeo.license || 'CC-BY-SA',
            license_url: 'https://creativecommons.org/licenses/by-sa/4.0/',
            source_page_url: wikiGeo.source_url,
            matched_name: wikiGeo.matched_name,
            description: wikiGeo.matched_name,
            lat: place.lat,
            lng: place.lng,
            distance_km: 0.08,
            has_exact_identifier: false,
          });
        }
      }

      // 2b. Búsqueda directa en Wikimedia Commons por nombre + Costa Rica (sin depender de artículo en Wikipedia)
      if (place?.name) {
        const directCommons = await wikimediaPlacesClient.searchCommonsFiles({
          name: place.name,
          region: 'Costa Rica',
          limit: 2,
          fetchImpl,
        });
        for (const item of directCommons) {
          candidates.push(item);
        }
      }
    }

    // 3. Panoramax (fachadas reales geolocalizadas)
    if (assertZeroCostProvider('panoramax').allowed && Number.isFinite(Number(place?.lat)) && Number.isFinite(Number(place?.lng))) {
      const panoramaxList = await panoramaxPlacesClient.findFacadePhotos({
        lat: place.lat,
        lng: place.lng,
        radiusMeters: 65,
        limit: 3,
        fetchImpl,
      });
      for (const item of panoramaxList) {
        candidates.push(item);
      }
    }

    // 4. Mapillary (fachadas reales si hay token gratuito configurado o ID exacto en OSM)
    if (assertZeroCostProvider('mapillary').allowed && mapillaryPlacesClient.isConfigured()) {
      const mapillaryList = await mapillaryPlacesClient.findFacadePhotos({
        lat: place?.lat,
        lng: place?.lng,
        radiusMeters: 50,
        limit: 3,
        explicitId: mapillaryTag,
        fetchImpl,
      });
      for (const item of mapillaryList) {
        candidates.push(item);
      }
    }

    return candidates;
  }

  async _verifyPhotoWithVision({ placeName, photoUrl, fetchImpl = fetch, visionValidator = null }) {
    if (typeof visionValidator === 'function') {
      return visionValidator({ placeName, photoUrl });
    }
    if (process.env.NODE_ENV === 'test' || !geminiClient.isConfigured()) {
      return { valid: true, skipped: true, reason: 'vision_not_required_or_offline' };
    }
    try {
      const resp = await fetchImpl(photoUrl, { signal: AbortSignal.timeout(6000) });
      if (!resp.ok) return { valid: false, skipped: false, reason: `image_http_${resp.status}` };
      const buf = Buffer.from(await resp.arrayBuffer());
      if (buf.length < 2048 || buf.length > 6 * 1024 * 1024) {
        return { valid: false, skipped: false, reason: 'image_size_out_of_range' };
      }
      const mimeType = resp.headers?.get?.('content-type')?.split(';')[0] || 'image/jpeg';
      const base64 = buf.toString('base64');
      const raw = await geminiClient._requestGenerateContent(
        geminiClient.model,
        {
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `Evalúa esta imagen para el restaurante "${placeName}". Responde SOLO JSON válido: {"is_valid_place_photo": true|false, "reason": "breve"}. Marca true SOLO si muestra una fachada real, terraza, interior de restaurante/café o plato real. Marca false si es un logo genérico, banner de texto, calle vacía tapada por carros o imagen inapropiada.`,
                },
                { inlineData: { mimeType, data: base64 } },
              ],
            },
          ],
          generationConfig: { temperature: 0.1, maxOutputTokens: 200, responseMimeType: 'application/json' },
        },
        12000
      );
      const parsed = geminiClient._safeParseJson(raw?.candidates?.[0]?.content?.parts?.[0]?.text || '{}');
      return {
        valid: parsed?.is_valid_place_photo !== false,
        skipped: false,
        reason: parsed?.reason || 'vision_checked',
      };
    } catch {
      return { valid: true, skipped: true, reason: 'vision_fallback_allow' };
    }
  }

  async _mirrorApprovedPhotoToStorage({ placeId, photoUrl, fetchImpl = fetch }) {
    if (!supabasePhotoStorage.isConfigured() || process.env.NODE_ENV === 'test') {
      return null;
    }
    try {
      const resp = await fetchImpl(photoUrl, { signal: AbortSignal.timeout(8000) });
      if (!resp.ok) return null;
      const rawBuffer = Buffer.from(await resp.arrayBuffer());
      const sanitized = photoSecurityValidator.validateAndSanitizeBuffer(rawBuffer, {
        minWidth: 300,
        minHeight: 200,
      });
      const uploaded = await supabasePhotoStorage.uploadPrivatePending({
        placeId,
        contentHash: sanitized.contentHash,
        ext: sanitized.ext,
        buffer: sanitized.sanitizedBuffer,
        contentType: sanitized.mimeType,
      });
      const published = await supabasePhotoStorage.promoteToPublic({
        objectPath: uploaded.path,
        contentType: sanitized.mimeType,
      });
      return {
        publicUrl: published.publicUrl,
        storageBucket: published.publicBucket,
        storagePath: published.objectPath,
        contentHash: sanitized.contentHash,
        mimeType: sanitized.mimeType,
        byteSize: sanitized.byteSize,
        width: sanitized.width,
        height: sanitized.height,
      };
    } catch {
      return null;
    }
  }

  async _persistApprovedPhoto(place, candidate, scoring, { mirrorToStorage = true, fetchImpl = fetch } = {}) {
    const id = `ph_${crypto.randomBytes(8).toString('hex')}`;
    const mirrored = mirrorToStorage
      ? await this._mirrorApprovedPhotoToStorage({ placeId: place.id, photoUrl: candidate.photo_url, fetchImpl })
      : null;

    const finalUrl = mirrored?.publicUrl || candidate.photo_url;
    const attributionText = `${candidate.author} · ${candidate.license} · ${candidate.provider}`;
    const requirementsJson = JSON.stringify({
      confidence_score: scoring.total_score,
      breakdown: scoring.breakdown,
      distance_km: scoring.distance_km,
      mirrored_to_storage: Boolean(mirrored?.publicUrl),
      original_url: candidate.photo_url,
      verified_by: 'auto_confidence_engine_v1',
    });

    try {
      await execute(
        `UPDATE place_photos SET is_cover = 0 WHERE place_id = ?`,
        [place.id]
      );
      await execute(
        `INSERT INTO place_photos (
          id, place_id, provider, external_photo_id, photo_url, author, source_page_url,
          license, license_url, attribution_text, attribution_requirements, photo_type,
          content_hash, storage_bucket, storage_path, mime_type, byte_size, width, height, exif_stripped,
          alt_text, is_cover, approval_status, approved_by, reviewed_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'fachada', ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'approved', 'auto_verifier', CURRENT_TIMESTAMP)`,
        [
          id,
          place.id,
          candidate.provider,
          candidate.external_photo_id || null,
          finalUrl,
          candidate.author,
          candidate.source_page_url,
          candidate.license,
          candidate.license_url || null,
          attributionText,
          requirementsJson,
          mirrored?.contentHash || null,
          mirrored?.storageBucket || null,
          mirrored?.storagePath || null,
          mirrored?.mimeType || null,
          mirrored?.byteSize || null,
          mirrored?.width || null,
          mirrored?.height || null,
          mirrored ? 1 : 0,
          `${place.name} - fachada verificada (${candidate.provider})`,
        ]
      );
      return { saved: true, photo_id: id, mirrored: Boolean(mirrored?.publicUrl), photo_url: finalUrl };
    } catch (err) {
      return { saved: false, error: err.message };
    }
  }

  async isVerifiedPlaceOwner(placeId, userId) {
    if (!placeId || !userId) return false;
    try {
      const rows = await query(
        `SELECT id FROM place_owners WHERE place_id = ? AND user_id = ? AND status = 'verified' LIMIT 1`,
        [placeId, userId]
      );
      return Array.isArray(rows) && rows.length > 0;
    } catch {
      return false;
    }
  }

  /**
   * Permite que un usuario registrado aporte una fotografía real del restaurante.
   * Si es dueño verificado en `place_owners`, se publica como oficial (`owner_verified`);
   * si es usuario normal, queda como `pending_review` para moderación admin.
   */
  async submitCommunityPhoto({ place, userId, imageBase64, photoType = 'terraza', altText = '' }) {
    if (!place || !place.id) {
      const err = new Error('Restaurante inválido.');
      err.status = 400;
      err.code = 'INVALID_PLACE_INPUT';
      throw err;
    }
    const cleanB64 = String(imageBase64 || '').replace(/^data:image\/[a-z0-9.+-]+;base64,/i, '').trim();
    if (!cleanB64) {
      const err = new Error('El campo image_base64 es obligatorio.');
      err.status = 400;
      err.code = 'MISSING_IMAGE';
      throw err;
    }

    const rawBuffer = Buffer.from(cleanB64, 'base64');
    const sanitized = photoSecurityValidator.validateAndSanitizeBuffer(rawBuffer, {
      minWidth: 300,
      minHeight: 200,
    });

    const isOwner = await this.isVerifiedPlaceOwner(place.id, userId);
    const allowedTypes = new Set(['fachada', 'interior', 'terraza', 'plato', 'otro']);
    const safeType = allowedTypes.has(String(photoType).toLowerCase()) ? String(photoType).toLowerCase() : 'terraza';
    const id = `${isOwner ? 'ph_own_' : 'ph_comm_'}${crypto.randomBytes(8).toString('hex')}`;

    let storageBucket = null;
    let storagePath = null;
    let photoUrl = `pending://${isOwner ? 'owner' : 'community'}/${place.id}/${sanitized.contentHash}.${sanitized.ext}`;

    if (supabasePhotoStorage.isConfigured() && process.env.NODE_ENV !== 'test') {
      const uploaded = await supabasePhotoStorage.uploadPrivatePending({
        placeId: place.id,
        contentHash: sanitized.contentHash,
        ext: sanitized.ext,
        buffer: sanitized.sanitizedBuffer,
        contentType: sanitized.mimeType,
      });
      if (isOwner) {
        const published = await supabasePhotoStorage.promoteToPublic({
          objectPath: uploaded.path,
          contentType: sanitized.mimeType,
        });
        storageBucket = published.publicBucket;
        storagePath = published.objectPath;
        photoUrl = published.publicUrl || `storage://${uploaded.bucket}/${uploaded.path}`;
      } else {
        storageBucket = uploaded.bucket;
        storagePath = uploaded.path;
        photoUrl = `storage://${uploaded.bucket}/${uploaded.path}`;
      }
    }

    const provider = isOwner ? 'owner_verified' : 'community_upload';
    const approvalStatus = isOwner ? 'approved' : 'pending_review';
    const isCover = isOwner ? 1 : 0;

    if (isOwner) {
      await execute(`UPDATE place_photos SET is_cover = 0 WHERE place_id = ?`, [place.id]);
    }

    await execute(
      `INSERT INTO place_photos (
        id, place_id, provider, photo_url, author, license, attribution_text,
        photo_type, content_hash, storage_bucket, storage_path, mime_type,
        byte_size, width, height, exif_stripped, alt_text, is_cover, approval_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`,
      [
        id,
        place.id,
        provider,
        photoUrl,
        isOwner ? `owner:${userId}` : `usuario:${userId || 'anon'}`,
        isOwner ? 'Fotografía oficial del comercio' : 'Aporte comunitario Synodos',
        isOwner ? 'Fotografía oficial subida por el dueño verificado' : 'Aporte de la comunidad Synodos (pendiente de moderación)',
        safeType,
        sanitized.contentHash,
        storageBucket,
        storagePath,
        sanitized.mimeType,
        sanitized.byteSize,
        sanitized.width,
        sanitized.height,
        altText ? String(altText).slice(0, 180) : `${place.name} - ${safeType}`,
        isCover,
        approvalStatus,
      ]
    );

    return {
      photo_id: id,
      place_id: place.id,
      provider,
      is_verified_owner: isOwner,
      approval_status: approvalStatus,
      photo_type: safeType,
      photo_url: photoUrl,
      exif_stripped: true,
      width: sanitized.width,
      height: sanitized.height,
      byte_size: sanitized.byteSize,
      storage_bucket: storageBucket,
    };
  }

  /**
   * Evalúa y verifica una fotografía real para un restaurante usando únicamente fuentes sin costo.
   * Nunca guarda ni devuelve imágenes con baja coincidencia.
   */
  async verifyAndCatalogPlacePhoto(
    place,
    { persist = false, osmTags = {}, fetchImpl = fetch, requestedProvider = null, verifyWithVision = false, visionValidator = null, mirrorToStorage = true } = {}
  ) {
    if (requestedProvider) {
      assertZeroCostProvider(requestedProvider);
    }

    if (!place || !place.id || !place.name) {
      const err = new Error('El restaurante debe incluir id y name para verificar fotografía.');
      err.status = 400;
      err.code = 'INVALID_PLACE_INPUT';
      throw err;
    }

    let externalLinks = [];
    try {
      externalLinks = await query(
        `SELECT provider, external_id FROM place_external_links WHERE place_id = ? AND match_status != 'rejected'`,
        [place.id]
      );
    } catch {
      externalLinks = [];
    }

    const rawCandidates = await this._collectCandidatesFromOpenSources(place, {
      osmTags,
      externalLinks,
      fetchImpl,
    });

    const filteredCandidates = requestedProvider
      ? rawCandidates.filter((c) => c.provider === requestedProvider)
      : rawCandidates;

    const evaluated = filteredCandidates
      .map((candidate) => ({
        candidate,
        scoring: scorePhotoCandidate(place, candidate),
      }))
      .sort((a, b) => b.scoring.total_score - a.scoring.total_score);

    const best = evaluated[0] || null;
    if (!best || !best.scoring.approved) {
      return {
        place_id: place.id,
        place_name: place.name,
        status: 'no_reliable_photo',
        display_message: 'Fotografía no disponible',
        min_approval_score: MIN_APPROVAL_SCORE,
        best_candidate_score: best ? best.scoring.total_score : 0,
        best_breakdown: best ? best.scoring.breakdown : null,
        evaluated_count: evaluated.length,
        persisted: false,
      };
    }

    if (verifyWithVision || typeof visionValidator === 'function') {
      const visionCheck = await this._verifyPhotoWithVision({
        placeName: place.name,
        photoUrl: best.candidate.photo_url,
        fetchImpl,
        visionValidator,
      });
      if (!visionCheck.valid) {
        return {
          place_id: place.id,
          place_name: place.name,
          status: 'rejected_by_vision',
          display_message: 'Fotografía no disponible',
          confidence_score: best.scoring.total_score,
          vision_reason: visionCheck.reason,
          evaluated_count: evaluated.length,
          persisted: false,
        };
      }
    }

    let persistence = { saved: false, photo_id: null, mirrored: false, photo_url: best.candidate.photo_url };
    if (persist) {
      persistence = await this._persistApprovedPhoto(place, best.candidate, best.scoring, {
        mirrorToStorage,
        fetchImpl,
      });
    }

    return {
      place_id: place.id,
      place_name: place.name,
      status: 'approved',
      display_message: null,
      confidence_score: best.scoring.total_score,
      breakdown: best.scoring.breakdown,
      distance_km: best.scoring.distance_km,
      photo: {
        provider: best.candidate.provider,
        external_photo_id: best.candidate.external_photo_id,
        photo_url: persistence.photo_url || best.candidate.photo_url,
        author: best.candidate.author,
        license: best.candidate.license,
        license_url: best.candidate.license_url || null,
        source_page_url: best.candidate.source_page_url,
      },
      evaluated_count: evaluated.length,
      persisted: persistence.saved,
      mirrored_to_storage: Boolean(persistence.mirrored),
      photo_id: persistence.photo_id || null,
    };
  }
}

const instance = new VerifiedPlacePhotoService();
instance.verifyAndCatalogPlacePhoto = instance.verifyAndCatalogPlacePhoto.bind(instance);
instance.getProviderCostPolicy = instance.getProviderCostPolicy.bind(instance);

module.exports = instance;
module.exports.VerifiedPlacePhotoService = VerifiedPlacePhotoService;
module.exports.PROVIDER_COST_POLICY = PROVIDER_COST_POLICY;
module.exports.MIN_APPROVAL_SCORE = MIN_APPROVAL_SCORE;
module.exports.assertZeroCostProvider = assertZeroCostProvider;
module.exports.scorePhotoCandidate = scorePhotoCandidate;
