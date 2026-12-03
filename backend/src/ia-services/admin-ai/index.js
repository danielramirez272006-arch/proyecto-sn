/**
 * Servicios de IA orientados a Administración y Operaciones (DeepSeek Cloud — Human-in-the-Loop)
 */
const adminAiCopilotService = require('../../modules/admin-control/admin-ai-copilot-service');
const petPolicyHintDetector = require('../../modules/admin-control/pet-policy-hint-detector');

module.exports = {
  adminAiCopilotService,
  petPolicyHintDetector,
};
