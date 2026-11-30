const express = require('express');
const router = express.Router();
const conciergeController = require('./concierge-controller');
const { aiLimiter } = require('../../shared/middlewares/rate-limiter');

router.get('/status', (req, res, next) => conciergeController.getAiStatus(req, res, next));
router.post('/voice-intent', aiLimiter, (req, res, next) => conciergeController.handleVoiceIntent(req, res, next));
router.post('/chat', aiLimiter, (req, res, next) => conciergeController.handleChat(req, res, next));
router.post('/tts', aiLimiter, (req, res, next) => conciergeController.handleTextToSpeech(req, res, next));
router.post('/multi-day-itinerary', aiLimiter, (req, res, next) => conciergeController.handleMultiDayItinerary(req, res, next));
router.post('/deep-reason', aiLimiter, (req, res, next) => conciergeController.handleDeepReason(req, res, next));
router.post('/vision-scan', aiLimiter, (req, res, next) => conciergeController.handleVisionScan(req, res, next));
router.post('/plan-drafts', aiLimiter, (req, res, next) => conciergeController.createPlanDraft(req, res, next));

module.exports = router;
