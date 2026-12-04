import { api } from './api-client';

/**
 * Convierte un File de imagen a Data URL comprimida (máx. 1600px) para respetar
 * el límite del backend y acelerar la inferencia multimodal con Gemini Vision.
 */
export function fileToCompressedDataUrl(file, maxDimension = 1600, quality = 0.86) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type?.startsWith('image/')) {
      reject(new Error('Selecciona un archivo de imagen válido (JPG, PNG o WebP).'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer el archivo seleccionado.'));
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const img = new Image();
      img.onerror = () => resolve(dataUrl);
      img.onload = () => {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (!w || !h || (w <= maxDimension && h <= maxDimension && file.size <= 1.8 * 1024 * 1024)) {
          resolve(dataUrl);
          return;
        }
        const scale = Math.min(1, maxDimension / Math.max(w, h));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(w * scale));
        canvas.height = Math.max(1, Math.round(h * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const outMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(outMime, quality));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export const petVisionService = {
  async getFocusAreas() {
    const data = await api.get('/pets/analyze-photo/focus-areas');
    return Array.isArray(data?.focus_areas) ? data.focus_areas : [];
  },

  async analyzePhotos({
    imagesBase64 = [],
    photoUrl = '',
    focusArea = 'general',
    symptoms = '',
    notes = '',
    petContext = {},
    lat,
    lng
  }) {
    const payload = {
      focus_area: focusArea,
      symptoms,
      notes,
      pet_context: petContext
    };

    if (Array.isArray(imagesBase64) && imagesBase64.length > 0) {
      payload.images_base64 = imagesBase64.slice(0, 3);
      payload.image_base64 = imagesBase64[0];
    } else if (photoUrl) {
      payload.photo_url = photoUrl.trim();
    }

    if (Number.isFinite(Number(lat)) && Number.isFinite(Number(lng))) {
      payload.lat = Number(lat);
      payload.lng = Number(lng);
    }

    return api.post('/pets/analyze-photo', payload);
  },

  async compareFollowUp({
    previousAnalysisId,
    imagesBase64 = [],
    photoUrl = '',
    focusArea = 'general',
    symptoms = '',
    notes = '',
    petContext = {},
    lat,
    lng
  }) {
    const payload = {
      previous_analysis_id: previousAnalysisId,
      focus_area: focusArea,
      symptoms,
      notes,
      pet_context: petContext
    };

    if (Array.isArray(imagesBase64) && imagesBase64.length > 0) {
      payload.images_base64 = imagesBase64.slice(0, 3);
      payload.image_base64 = imagesBase64[0];
    } else if (photoUrl) {
      payload.photo_url = photoUrl.trim();
    }

    if (Number.isFinite(Number(lat)) && Number.isFinite(Number(lng))) {
      payload.lat = Number(lat);
      payload.lng = Number(lng);
    }

    return api.post('/pets/analyze-photo/follow-up', payload);
  },

  async getHistory(limit = 10) {
    const data = await api.get(`/pets/analyze-photo/history?limit=${encodeURIComponent(limit)}`);
    return Array.isArray(data?.analyses) ? data.analyses : [];
  },

  async getAnalysisById(analysisId) {
    return api.get(`/pets/analyze-photo/${encodeURIComponent(analysisId)}`);
  }
};
