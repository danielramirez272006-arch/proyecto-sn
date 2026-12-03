/**
 * Proveedores de Inteligencia Artificial (Synodos Pet OS)
 * - Google Gemini: Copiloto Argos, Triaje Visual, Búsqueda Inteligente y Videos Veterinarios.
 * - DeepSeek Cloud: Copiloto Administrativo (Human-in-the-Loop) y Agentes Operativos.
 */
const geminiClient = require('../../shared/config/gemini-config');
const deepSeekClient = require('../../shared/config/deepseek-config');
const geminiVideoClient = require('../../shared/clients/gemini-video-client');

module.exports = {
  geminiClient,
  deepSeekClient,
  geminiVideoClient,
};
