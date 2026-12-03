/**
 * Punto de entrada unificado de la capa de Inteligencia Artificial (Synodos Pet OS)
 * Organizado por dominio:
 * - providers/ : Clientes resilientes (Google Gemini y DeepSeek Cloud)
 * - client-ai/ : Servicios IA para usuarios (Argos, RAG híbrido, Triaje Visual, Smart Search)
 * - admin-ai/  : Servicios IA para administradores (Copiloto DeepSeek Human-in-the-Loop, detector pet-friendly)
 * - agents/    : Orquestador y los 8 Agentes de IA con RBAC y redacción PII
 */
const providers = require('./providers');
const clientAi = require('./client-ai');
const adminAi = require('./admin-ai');
const agents = require('./agents');

module.exports = {
  providers,
  clientAi,
  adminAi,
  agents,
};
