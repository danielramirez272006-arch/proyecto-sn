import { api } from './api-client';

const REFRESH_TOKEN_KEY = 'sn_refresh_token';
const CONSENT_STORAGE_KEY = 'synodos_ley8968_consent';

function saveAuthTokens({ token, refresh_token: refreshToken } = {}) {
  if (token) {
    api.setToken(token);
    api.setGuestToken(null);
  }
  if (typeof localStorage !== 'undefined') {
    if (refreshToken) {
      localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    } else if (refreshToken === null) {
      localStorage.removeItem(REFRESH_TOKEN_KEY);
    }
  }
}

function clearAuthTokens() {
  api.setToken(null);
  api.setGuestToken(null);
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  }
}

/**
 * Servicio de autenticación listo para conectar las pantallas de Login, Registro,
 * Recuperación de Contraseña y Baja de Cuenta (Ley N.º 8968 CR) contra /api/auth/*.
 */
export const authService = {
  /**
   * Inicia sesión con correo y contraseña registrados en el backend.
   * @param {{ email: string, password: string }} credentials
   */
  async login({ email, password }) {
    const data = await api.post('/auth/login', { email, password });
    saveAuthTokens(data);
    return data;
  },

  async getGoogleConfig() {
    return api.get('/auth/google/config');
  },

  async loginWithGoogle({ credential }) {
    const data = await api.post('/auth/google', { credential });
    saveAuthTokens(data);
    return data;
  },

  /**
   * Registra una nueva cuenta en el backend incluyendo el consentimiento explícito Ley 8968.
   */
  async register({
    name,
    email,
    password,
    phone,
    zone,
    hasPet,
    pet,
    acceptTerms = true,
    acceptPrivacy = true,
    termsVersion = '2026.11-CR-8968',
    cookiesPreferences = null
  }) {
    const consentRecord = {
      email,
      acceptTerms: Boolean(acceptTerms),
      acceptPrivacy: Boolean(acceptPrivacy),
      termsVersion,
      acceptedAt: new Date().toISOString()
    };

    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(consentRecord));
      } catch {}
    }

    const data = await api.post('/auth/register', {
      name,
      email,
      password,
      phone,
      zone,
      hasPet,
      pet,
      acceptTerms: Boolean(acceptTerms),
      acceptPrivacy: Boolean(acceptPrivacy),
      termsVersion,
      cookiesPreferences
    });
    saveAuthTokens(data);
    return data;
  },

  /**
   * Solicita un código/token de recuperación de contraseña al backend (Brevo / correo).
   * Propaga errores reales de conexión o HTTP sin simular éxitos falsos.
   */
  async forgotPassword({ email }) {
    try {
      const data = await api.post('/auth/forgot-password', { email });
      const isProd = Boolean(import.meta.env?.PROD);
      return {
        ok: true,
        message:
          data?.message ||
          'Si el correo está registrado, recibirás instrucciones en tu correo electrónico para restablecer tu contraseña.',
        demoToken: !isProd ? data?.dev_reset_token || null : null
      };
    } catch (err) {
      if (!err?.status) {
        throw new Error('No se pudo conectar con el servidor. Verifica tu conexión e inténtalo de nuevo.');
      }
      throw err;
    }
  },

  /**
   * Restablece la contraseña validando el código/token de recuperación en el backend.
   * Propaga errores reales de conexión o validación sin simular éxitos falsos.
   */
  async resetPassword({ email, token, newPassword }) {
    try {
      const data = await api.post('/auth/reset-password', {
        email,
        token,
        newPassword
      });
      return {
        ok: true,
        message: data?.message || 'Tu contraseña ha sido actualizada exitosamente. Ya puedes iniciar sesión.'
      };
    } catch (err) {
      if (!err?.status) {
        throw new Error('No se pudo conectar con el servidor. Verifica tu conexión e inténtalo de nuevo.');
      }
      throw err;
    }
  },

  /**
   * Establece por primera vez una contraseña local para usuarios que iniciaron con Google
   * (sin pedir contraseña previa) o actualiza la contraseña actual si ya tenían una.
   */
  async setPassword({ newPassword, currentPassword = '' }) {
    const data = await api.post('/auth/set-password', {
      newPassword,
      ...(currentPassword ? { currentPassword } : {})
    });
    return {
      ok: true,
      hasPassword: true,
      message:
        data?.message ||
        'Contraseña guardada con éxito. Ahora puedes iniciar sesión tanto con Google como con tu correo y contraseña.'
    };
  },

  /**
   * Solicita la baja del sistema y eliminación/anonimización de datos personales (Ley N.º 8968 CR)
   * previa confirmación de identidad. Solo limpia la sesión cuando el backend confirma la baja.
   */
  async deleteAccount({
    email,
    password = '',
    confirmEmail = '',
    googleCredential = '',
    reason = 'Solicitud de supresión ARCO (Ley N.º 8968)'
  }) {
    try {
      const payload = {
        email,
        ...(password ? { password } : {}),
        ...(confirmEmail ? { confirmEmail } : {}),
        ...(googleCredential ? { google_credential: googleCredential } : {}),
        reason
      };
      const data = await api.post('/auth/delete-account', payload);
      clearAuthTokens();
      return {
        ok: true,
        receiptId: data?.receiptId || data?.request_id || `DEL-8968-${Date.now().toString().slice(-6)}`,
        processedAt: data?.processedAt || data?.processed_at || new Date().toISOString(),
        message:
          data?.message ||
          'Tu solicitud de eliminación y anonimización de datos personales ha sido procesada conforme a la Ley N.º 8968.'
      };
    } catch (err) {
      if (!err?.status) {
        throw new Error('No se pudo conectar con el servidor para confirmar la eliminación de tu cuenta. Tu sesión sigue intacta.');
      }
      if (err?.status === 401 || err?.status === 403) {
        throw new Error(
          err?.message ||
            (confirmEmail
              ? 'El correo ingresado no coincide con el correo de tu cuenta.'
              : 'No se pudo confirmar tu identidad. Verifica tu contraseña actual.')
        );
      }
      throw err;
    }
  },

  /**
   * Renueva el token JWT usando el refresh_token almacenado.
   */
  async refreshSession() {
    const refreshToken =
      typeof localStorage !== 'undefined' ? localStorage.getItem(REFRESH_TOKEN_KEY) : null;
    if (!refreshToken) {
      throw new Error('No hay refresh_token disponible');
    }
    const data = await api.post('/auth/refresh', { refresh_token: refreshToken });
    saveAuthTokens(data);
    return data;
  },

  /**
   * Obtiene el usuario autenticado actual desde el backend (JWT o guest_token).
   */
  async getMe() {
    return api.get('/auth/me');
  },

  /**
   * Cierra sesión en el backend revocando el refresh_token y limpia el almacenamiento local.
   */
  async logout() {
    const refreshToken =
      typeof localStorage !== 'undefined' ? localStorage.getItem(REFRESH_TOKEN_KEY) : null;
    try {
      if (refreshToken || api.token) {
        await api.post('/auth/logout', { refresh_token: refreshToken || null });
      }
    } finally {
      clearAuthTokens();
    }
  },

  /**
   * Crea una sesión temporal de invitado en el backend.
   */
  async createGuestSession(alias = '') {
    const data = await api.post('/auth/guest-session', { alias });
    if (data?.guest_token) {
      api.setGuestToken(data.guest_token);
    }
    return data;
  },

  getStoredTokens() {
    return {
      token: api.token,
      refreshToken:
        typeof localStorage !== 'undefined' ? localStorage.getItem(REFRESH_TOKEN_KEY) : null,
      guestToken: api.guestToken
    };
  }
};

export default authService;
