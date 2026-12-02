import { api } from './api-client';

const BASE_URL = import.meta.env?.VITE_API_BASE_URL || '/api';

async function descargarIcsDesdeUrl(url, nombreArchivo) {
  const headers = { Accept: 'text/calendar' };
  if (api.token) {
    headers['Authorization'] = `Bearer ${api.token}`;
  }
  const resp = await fetch(url, { method: 'GET', headers });
  if (!resp.ok) {
    const errJson = await resp.json().catch(() => null);
    throw new Error(errJson?.error?.message || `No se pudo exportar el calendario (.ics) (HTTP ${resp.status}).`);
  }
  const icsContent = await resp.text();
  if (!icsContent || !icsContent.includes('BEGIN:VCALENDAR')) {
    throw new Error('El servidor devolvió un archivo de calendario inválido.');
  }

  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = nombreArchivo;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(objectUrl);
  return true;
}

export const eventsService = {
  async listEvents({ status, category, fromDate, limit = 50, offset = 0 } = {}) {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    if (category) params.set('category', category);
    if (fromDate) params.set('fromDate', fromDate);
    if (limit !== undefined) params.set('limit', String(limit));
    if (offset !== undefined) params.set('offset', String(offset));

    const qs = params.toString();
    const res = await api.get(`/events${qs ? `?${qs}` : ''}`);
    return Array.isArray(res) ? res : [];
  },

  async getEventById(id) {
    if (!id) throw new Error('ID de evento requerido.');
    return api.get(`/events/${encodeURIComponent(id)}`);
  },

  async downloadAllEventsIcs() {
    return descargarIcsDesdeUrl(`${BASE_URL}/events/export/ics`, 'eventos-costa-rica.ics');
  },

  async downloadEventIcs(id) {
    if (!id) throw new Error('ID de evento requerido.');
    return descargarIcsDesdeUrl(
      `${BASE_URL}/events/${encodeURIComponent(id)}/export/ics`,
      `evento-${encodeURIComponent(id)}.ics`
    );
  }
};

export default eventsService;
