const express = require('express');
const router = express.Router();
const { requireAuth } = require('../../shared/middlewares/auth-role-guard');
const { success, badRequest, notFound } = require('../../shared/utils/http-response');
const service = require('./game-rewards-service');

router.get('/balance', requireAuth, async (req, res, next) => {
  try {
    return success(res, { balance: await service.getBalance(req.user.id) });
  } catch (err) {
    next(err);
  }
});

router.post('/game/start', requireAuth, (req, res) => {
  return success(res, { run_token: service.startRun(req.user.id) });
});

router.get('/catalog', requireAuth, async (req, res, next) => {
  try {
    return success(res, await service.getCatalog(req.user.id));
  } catch (err) {
    next(err);
  }
});

router.post('/redeem', requireAuth, async (req, res, next) => {
  try {
    const result = await service.redeemReward(req.user.id, req.body?.reward_code);
    if (!result.unlocked) return success(res, { ...result, message: 'Ya tienes este premio.' });
    return success(res, { ...result, message: '¡Insignia desbloqueada!' });
  } catch (err) {
    if (err.status === 400) return badRequest(res, err.message, { code: err.code });
    if (err.status === 404) return notFound(res, err.message);
    next(err);
  }
});

router.post('/game/claim', requireAuth, async (req, res, next) => {
  try {
    const { run_token: runToken, score } = req.body || {};
    if (!runToken) return badRequest(res, 'No se encontró la sesión de esta partida.');
    return success(res, await service.claimDailyReward(req.user.id, runToken, score));
  } catch (err) {
    if (err.status === 400) return badRequest(res, err.message, { code: err.code });
    next(err);
  }
});

module.exports = router;
