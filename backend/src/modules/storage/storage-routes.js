const express = require('express');
const router = express.Router();
const storageController = require('./storage-controller');
const { requireAuth } = require('../../shared/middlewares/auth-role-guard');
const { forbidden } = require('../../shared/utils/http-response');

router.post('/upload', requireAuth, (req, res, next) => {
  if (req.body?.bucket === 'places') {
    if (req.user.currentRole !== 'admin') {
      return forbidden(res, 'Solo un administrador puede subir archivos al bucket places');
    }
  }
  next();
}, (req, res) => storageController.uploadFile(req, res));
router.get('/status', (req, res) => storageController.getStorageStatus(req, res));

module.exports = router;

