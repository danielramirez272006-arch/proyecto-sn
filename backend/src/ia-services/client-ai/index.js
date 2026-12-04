/**
 * Servicios de IA orientados al Usuario Final (Google Gemini + Motor RAG Híbrido + DeepSeek Failover)
 */
const conciergeService = require('../../modules/voice-ai-concierge/concierge-service');
const ragService = require('../../modules/rag/rag-service');
const petVisionTriageService = require('../../services/pet-vision-triage-service');
const placesSmartSearch = require('../../modules/places/places-smart-search');
const placesAiSearchService = require('../../modules/places/places-ai-search-service');
const verifiedPlacePhotoService = require('../../modules/places/verified-place-photo-service');
const petVideoSmartSearch = require('../../modules/vet-hub/pet-care-videos/pet-video-smart-search');

module.exports = {
  conciergeService,
  ragService,
  petVisionTriageService,
  placesSmartSearch,
  placesAiSearchService,
  verifiedPlacePhotoService,
  petVideoSmartSearch,
};
