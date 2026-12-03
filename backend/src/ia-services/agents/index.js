/**
 * Hub y Catálogo de los 8 Agentes de IA de Synodos Pet OS
 * Todos los agentes pasan por RBAC, anonimización de PII, defensa anti-prompt-injection
 * y registro de auditoría en app_private.ai_interaction_logs.
 */
const aiAgentsHubService = require('../../services/ai-agents-hub-service');
const autoTaggerAi = require('../../autonomous-agents/cartographer-agent/auto-tagger-ai');
const proposeAlternative = require('../../autonomous-agents/plan-operations-agent/propose-alternative');
const dailyBriefingJob = require('../../autonomous-agents/weather-editor-agent/daily-briefing-job');
const lostPetVisualMatcher = require('../../autonomous-agents/consensus-moderator-agent/lost-pet-visual-matcher');
const invoicePriceExtractor = require('../../autonomous-agents/consensus-moderator-agent/invoice-price-extractor');
const reportConsensusJob = require('../../autonomous-agents/consensus-moderator-agent/report-consensus-job');

module.exports = {
  aiAgentsHubService,
  autoTaggerAi,
  proposeAlternative,
  dailyBriefingJob,
  lostPetVisualMatcher,
  invoicePriceExtractor,
  reportConsensusJob,
};
