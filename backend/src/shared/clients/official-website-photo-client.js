const USER_AGENT = 'Synodos-PetOS/1.0 (+https://synodos-pet-os.onrender.com)';

function isBlockedHost(hostname) {
  const host = String(hostname || '').trim().toLowerCase();
  if (!host) return true;
  if (
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === '::1' ||
    host === '[::1]'
  ) {
    return true;
  }
  // Bloquear IPs privadas/reservadas IPv4
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    const parts = host.split('.').map(Number);
    if (
      parts[0] === 10 ||
      parts[0] === 127 ||
      parts[0] === 0 ||
      (parts[0] === 169 && parts[1] === 254) ||
      (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) ||
      (parts[0] === 192 && parts[1] === 168)
    ) {
      return true;
    }
  }
  return false;
}

function normalizeWebsiteUrl(rawUrl) {
  const text = String(rawUrl || '').trim();
  if (!text) return null;
  const withProto = /^https?:\/\//i.test(text) ? text : `https://${text}`;
  try {
    const parsed = new URL(withProto);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (isBlockedHost(parsed.hostname)) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

function extractMetaContent(html, attrName, attrValue) {
  const escaped = attrValue.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const patternA = new RegExp(
    `<meta[^>]+${attrName}=["']${escaped}["'][^>]+content=["']([^"']+)["']`,
    'i'
  );
  const patternB = new RegExp(
    `<meta[^>]+content=["']([^"']+)["'][^>]+${attrName}=["']${escaped}["']`,
    'i'
  );
  const match = html.match(patternA) || html.match(patternB);
  return match ? match[1].trim() : null;
}

function isLikelyGenericIcon(imageUrl) {
  const lower = String(imageUrl || '').toLowerCase();
  return /(\.svg(\?|$)|\.ico(\?|$)|favicon|sprite|pixel|spacer|placeholder|default-avatar)/i.test(lower);
}

class OfficialWebsitePhotoClient {
  constructor({ timeoutMs = 5000 } = {}) {
    this.timeoutMs = timeoutMs;
  }

  /**
   * Extrae la imagen pública og:image / twitter:image desde el sitio web oficial del restaurante.
   * Incluye protección anti-SSRF y descarta íconos/favicons/SVG.
   */
  async extractOfficialPhoto({ websiteUrl, placeName = '', fetchImpl = fetch } = {}) {
    const safeUrl = normalizeWebsiteUrl(websiteUrl);
    if (!safeUrl) return null;

    let resp;
    try {
      resp = await fetchImpl(safeUrl, {
        headers: {
          'User-Agent': USER_AGENT,
          Accept: 'text/html,application/xhtml+xml',
        },
        redirect: 'follow',
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch {
      return null;
    }

    if (!resp.ok) return null;
    const contentType = String(resp.headers?.get?.('content-type') || '');
    if (contentType && !/text\/html|application\/xhtml/i.test(contentType)) {
      return null;
    }

    const html = String(await resp.text().catch(() => '')).slice(0, 65536);
    if (!html) return null;

    const rawImage =
      extractMetaContent(html, 'property', 'og:image:secure_url') ||
      extractMetaContent(html, 'property', 'og:image') ||
      extractMetaContent(html, 'name', 'twitter:image');

    if (!rawImage || isLikelyGenericIcon(rawImage)) return null;

    let resolvedPhotoUrl;
    try {
      const parsedImg = new URL(rawImage, safeUrl);
      if (parsedImg.protocol !== 'https:') return null;
      if (isBlockedHost(parsedImg.hostname)) return null;
      resolvedPhotoUrl = parsedImg.toString();
    } catch {
      return null;
    }

    const ogTitle =
      extractMetaContent(html, 'property', 'og:title') ||
      (html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1] || '').trim() ||
      placeName;
    const ogDesc =
      extractMetaContent(html, 'property', 'og:description') ||
      extractMetaContent(html, 'name', 'description') ||
      `Imagen oficial de ${placeName || ogTitle}`;

    const siteHost = new URL(safeUrl).hostname.replace(/^www\./i, '');

    return {
      provider: 'official_website',
      external_photo_id: `website:${siteHost}`,
      photo_url: resolvedPhotoUrl,
      author: siteHost,
      license: 'Sitio web oficial del comercio',
      license_url: safeUrl,
      source_page_url: safeUrl,
      matched_name: ogTitle || placeName,
      description: ogDesc,
      has_exact_identifier: true,
    };
  }
}

module.exports = new OfficialWebsitePhotoClient();
module.exports.OfficialWebsitePhotoClient = OfficialWebsitePhotoClient;
module.exports.normalizeWebsiteUrl = normalizeWebsiteUrl;
