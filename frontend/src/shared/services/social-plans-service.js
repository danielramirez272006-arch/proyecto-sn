import { api } from './api-client';

const BASE_URL = import.meta.env?.VITE_API_BASE_URL || '/api';
const CLAVE_CODIGOS_PLANES = 'sn_group_plan_codes';
const CLAVE_TOKENS_INVITADO = 'sn_group_plan_guests';

function emitirEventoPlanes() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('gotox:planes'));
  }
}

function normalizarCodigo(code) {
  return String(code || '').trim().toUpperCase();
}

export function getSavedPlanCodes() {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CLAVE_CODIGOS_PLANES);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr.filter((c) => typeof c === 'string' && c.trim()) : [];
  } catch {
    return [];
  }
}

export function rememberPlanCode(code) {
  const clean = normalizarCodigo(code);
  if (!clean || typeof localStorage === 'undefined') return getSavedPlanCodes();
  const prev = getSavedPlanCodes();
  const next = [clean, ...prev.filter((c) => c !== clean)];
  try {
    localStorage.setItem(CLAVE_CODIGOS_PLANES, JSON.stringify(next));
    emitirEventoPlanes();
  } catch {
    // ignorar si el almacenamiento está bloqueado
  }
  return next;
}

export function forgetPlanCode(code) {
  const clean = normalizarCodigo(code);
  if (!clean || typeof localStorage === 'undefined') return getSavedPlanCodes();
  const next = getSavedPlanCodes().filter((c) => c !== clean);
  try {
    localStorage.setItem(CLAVE_CODIGOS_PLANES, JSON.stringify(next));
    emitirEventoPlanes();
  } catch {
    // ignorar si el almacenamiento está bloqueado
  }
  return next;
}

function readGuestMap() {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem(CLAVE_TOKENS_INVITADO);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function getPlanGuestInfo(code) {
  const clean = normalizarCodigo(code);
  if (!clean) return null;
  const map = readGuestMap();
  return map[clean] || null;
}

export function getPlanGuestToken(code) {
  return getPlanGuestInfo(code)?.guest_token || null;
}

export function savePlanGuestToken(code, guestObj) {
  const clean = normalizarCodigo(code);
  if (!clean || !guestObj?.guest_token || typeof localStorage === 'undefined') return null;
  const map = readGuestMap();
  map[clean] = {
    id: guestObj.id || null,
    name: guestObj.name || '',
    guest_token: guestObj.guest_token,
    attendance_status: guestObj.attendance_status || 'confirmed',
    savedAt: new Date().toISOString()
  };
  try {
    localStorage.setItem(CLAVE_TOKENS_INVITADO, JSON.stringify(map));
  } catch {
    // ignorar si el almacenamiento está bloqueado
  }
  return map[clean];
}

export const socialPlansService = {
  getSavedPlanCodes,
  rememberPlanCode,
  forgetPlanCode,
  getPlanGuestInfo,
  getPlanGuestToken,
  savePlanGuestToken,

  async createPlan({ title, budget_crc = 0, options = [] }) {
    const data = await api.post('/social/plans', { title, budget_crc, options });
    if (data?.code) {
      rememberPlanCode(data.code);
    }
    return data;
  },

  async getPlan(code) {
    const clean = normalizarCodigo(code);
    if (!clean) throw new Error('El código del plan es requerido.');
    return api.get(`/social/plans/${encodeURIComponent(clean)}`);
  },

  async updatePlan(code, { title, budgetCrc, selectedOptionId } = {}) {
    const clean = normalizarCodigo(code);
    return api.put(`/social/plans/${encodeURIComponent(clean)}`, {
      title,
      budgetCrc,
      selectedOptionId
    });
  },

  async joinAsGuest(code, { name, email = null, phone = null }) {
    const clean = normalizarCodigo(code);
    const guest = await api.post(`/social/plans/${encodeURIComponent(clean)}/guests`, {
      name,
      email: email || null,
      phone: phone || null
    });
    if (guest?.guest_token) {
      savePlanGuestToken(clean, guest);
    }
    return guest;
  },

  async voteOption(code, optionId, { vote_type, guestToken }) {
    const clean = normalizarCodigo(code);
    const token = guestToken || getPlanGuestToken(clean);
    if (!token) {
      throw new Error('Primero debes unirte como invitado a este plan para emitir tu voto.');
    }
    return api.put(
      `/social/plans/${encodeURIComponent(clean)}/votes/${encodeURIComponent(optionId)}`,
      { vote_type },
      { headers: { 'x-guest-token': token } }
    );
  },

  async confirmPlan(code, selected_option_id) {
    const clean = normalizarCodigo(code);
    return api.post(`/social/plans/${encodeURIComponent(clean)}/confirm`, {
      selected_option_id
    });
  },

  async decideProposal(code, proposalId, { decision, expected_revision }) {
    const clean = normalizarCodigo(code);
    return api.post(
      `/social/plans/${encodeURIComponent(clean)}/proposals/${encodeURIComponent(proposalId)}/decision`,
      {
        decision,
        ...(decision === 'accept' ? { expected_revision } : {})
      }
    );
  },

  subscribePlanStream(code, { onEvent, onStatus } = {}) {
    const clean = normalizarCodigo(code);
    if (!clean || typeof EventSource === 'undefined') {
      onStatus?.('unsupported');
      return () => {};
    }

    const streamUrl = `${BASE_URL}/social/plans/${encodeURIComponent(clean)}/stream`;
    const source = new EventSource(streamUrl);
    const eventNames = [
      'GUEST_JOINED',
      'VOTE_UPDATED',
      'PLAN_CONFIRMED',
      'PROPOSAL_ACCEPTED',
      'PROPOSAL_REJECTED',
      'PLAN_UPDATED'
    ];

    onStatus?.('connecting');

    source.onopen = () => {
      onStatus?.('connected');
    };

    const handleIncoming = (type) => (evt) => {
      let payload = null;
      try {
        payload = evt?.data ? JSON.parse(evt.data) : null;
      } catch {
        payload = evt?.data || null;
      }
      onEvent?.({ type, payload });
    };

    eventNames.forEach((evtName) => {
      source.addEventListener(evtName, handleIncoming(evtName));
    });

    source.onmessage = handleIncoming('MESSAGE');

    source.onerror = () => {
      onStatus?.(source.readyState === EventSource.CLOSED ? 'closed' : 'reconnecting');
    };

    return () => {
      source.close();
      onStatus?.('closed');
    };
  }
};

export default socialPlansService;
