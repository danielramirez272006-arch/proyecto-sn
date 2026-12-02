const adminService = require('./admin-service');
const adminAiCopilotService = require('./admin-ai-copilot-service');
const petVerificationService = require('./pet-verification-service');
const petPolicyHintDetector = require('./pet-policy-hint-detector');
const placesRepository = require('../places/places-repository');
const notificationService = require('../notifications/notification-service');
const deepSeekClient = require('../../shared/config/deepseek-config');
const { scheduler } = require('../../autonomous-agents');
const { success, created, notFound, badRequest } = require('../../shared/utils/http-response');

class AdminController {
  async patchEvent(req, res, next) {
    try {
      const { status, start_time, end_time } = req.body;
      if (!status) return badRequest(res, 'El campo status es requerido');

      const result = await adminService.updateEventStatus(req.params.id, status, start_time, end_time);
      return success(res, result);
    } catch (err) {
      if (err.message === 'EVENT_NOT_FOUND') return notFound(res, 'Evento no encontrado');
      next(err);
    }
  }

  async createPlace(req, res, next) {
    try {
      const place = await placesRepository.create(req.body);
      return created(res, place);
    } catch (err) {
      next(err);
    }
  }

  async updatePlace(req, res, next) {
    try {
      const updated = await placesRepository.update(req.params.id, req.body);
      if (!updated) return notFound(res, 'Lugar no encontrado');
      return success(res, updated);
    } catch (err) {
      next(err);
    }
  }

  async setPlaceLock(req, res, next) {
    try {
      const { verified_by_admin } = req.body;
      const updated = await adminService.setPlaceVerificationLock(req.params.id, Boolean(verified_by_admin));
      return success(res, updated);
    } catch (err) {
      next(err);
    }
  }

  async getDuplicateCandidates(req, res, next) {
    try {
      const dupes = await adminService.findDuplicatePlaces();
      return success(res, dupes);
    } catch (err) {
      next(err);
    }
  }

  async mergePlaces(req, res, next) {
    try {
      const { primary_id, duplicate_id } = req.body;
      if (!primary_id || !duplicate_id) return badRequest(res, 'primary_id y duplicate_id son requeridos');

      const result = await adminService.mergePlaces(primary_id, duplicate_id);
      return success(res, result);
    } catch (err) {
      next(err);
    }
  }

  async getNotificationsStatus(req, res, next) {
    try {
      const status = await notificationService.getQueueStatus();
      return success(res, status);
    } catch (err) {
      next(err);
    }
  }

  async retryNotification(req, res, next) {
    try {
      const result = await notificationService.retryFailedNotification(req.params.id);
      return success(res, result);
    } catch (err) {
      next(err);
    }
  }

  async getCopilotTelemetry(req, res) {
    return success(res, {
      ai_metrics: deepSeekClient.getMetrics(),
      agent_scheduler: scheduler.getStatus(),
    });
  }

  async getAdminAiContext(req, res, next) {
    try {
      const snapshot = await adminAiCopilotService.buildOperationalSnapshot();
      return success(res, {
        provider: 'DeepSeek Cloud (Admin)',
        is_key_configured: deepSeekClient.isConfigured(),
        allowed_actions: adminAiCopilotService.getAllowedActionsCatalog(),
        operational_snapshot: snapshot,
      });
    } catch (err) {
      next(err);
    }
  }

  async runAdminAiQuery(req, res, next) {
    try {
      const { prompt, model, include_context } = req.body || {};
      const data = await adminAiCopilotService.runAdminQuery({
        prompt,
        model: model || null,
        includeContext: include_context !== false,
        actorUserId: req.user?.id || null,
        req,
      });
      return success(res, data);
    } catch (err) {
      if (err.status === 400) return badRequest(res, err.message);
      next(err);
    }
  }

  async executeAdminAiAction(req, res, next) {
    try {
      const { action_type, params, confirmed } = req.body || {};
      const data = await adminAiCopilotService.executeApprovedAction({
        actionType: action_type,
        params: params || {},
        confirmed: confirmed === true,
        actorUserId: req.user?.id || null,
        req,
      });
      return success(res, data);
    } catch (err) {
      if (err.status === 400) return badRequest(res, err.message);
      if (err.status === 404) return notFound(res, err.message);
      next(err);
    }
  }

  async getAgentsStatus(req, res) {
    return success(res, scheduler.getStatus());
  }

  async runAgentJob(req, res, next) {
    try {
      const { jobName } = req.params;
      const result = await scheduler.runJob(jobName);
      return success(res, result);
    } catch (err) {
      if (err.message.includes('Tarea de agente no encontrada')) {
        return notFound(res, err.message);
      }
      next(err);
    }
  }

  async getAuditLogs(req, res, next) {
    try {
      const logs = await adminService.getAuditLogs();
      return success(res, logs);
    } catch (err) {
      next(err);
    }
  }

  async listUsers(req, res, next) {
    try {
      const { role, search } = req.query || {};
      const users = await adminService.listUsers({ role, search });
      return success(res, { users, total: users.length });
    } catch (err) {
      next(err);
    }
  }

  async updateUserRole(req, res, next) {
    try {
      const { role } = req.body || {};
      if (!role) return badRequest(res, 'El campo role es requerido');

      const updated = await adminService.updateUserRole(req.params.id, role, req.user?.id || null, req);
      return success(res, { user: updated });
    } catch (err) {
      if (err.message === 'INVALID_ROLE') {
        return badRequest(res, 'Rol inválido. Roles permitidos: admin, organizer, merchant, business_owner, client');
      }
      if (err.message === 'CANNOT_DEMOTE_SELF') {
        return badRequest(res, 'No puedes quitarte el rol admin a tu propia sesión');
      }
      if (err.message === 'USER_NOT_FOUND') {
        return notFound(res, 'Usuario no encontrado');
      }
      next(err);
    }
  }

  async updateUserStatus(req, res, next) {
    try {
      const { suspended } = req.body || {};
      if (typeof suspended !== 'boolean') {
        return badRequest(res, 'El campo suspended (boolean) es requerido');
      }
      const updated = await adminService.updateUserStatus(
        req.params.id,
        suspended,
        req.user?.id || null,
        req
      );
      return success(res, { user: updated });
    } catch (err) {
      if (err.message === 'CANNOT_SUSPEND_SELF') {
        return badRequest(res, 'No puedes suspender tu propia cuenta administrativa');
      }
      if (err.message === 'USER_NOT_FOUND') {
        return notFound(res, 'Usuario no encontrado');
      }
      next(err);
    }
  }

  async upsertPlacePetPolicy(req, res, next) {
    try {
      const result = await petVerificationService.upsertPetPolicy(
        req.params.id,
        req.body,
        req.user?.id || 'usr_admin_1',
        req
      );
      return success(res, result);
    } catch (err) {
      if (err.status === 404) return notFound(res, err.message);
      if (err.status === 400) return badRequest(res, err.message);
      next(err);
    }
  }

  async confirmPlacePetPolicy(req, res, next) {
    try {
      const result = await petVerificationService.confirmVerification(
        req.params.id,
        req.body,
        req.user?.id || 'usr_admin_1',
        req
      );
      return success(res, result);
    } catch (err) {
      if (err.status === 404) return notFound(res, err.message);
      if (err.status === 400) return badRequest(res, err.message);
      next(err);
    }
  }

  async markPlacePetOutdated(req, res, next) {
    try {
      const result = await petVerificationService.markOutdated(
        req.params.id,
        req.body,
        req.user?.id || 'usr_admin_1',
        req
      );
      return success(res, result);
    } catch (err) {
      if (err.status === 404) return notFound(res, err.message);
      next(err);
    }
  }

  async resolvePlacePetConflict(req, res, next) {
    try {
      const result = await petVerificationService.resolveConflict(
        req.params.id,
        req.body,
        req.user?.id || 'usr_admin_1',
        req
      );
      return success(res, result);
    } catch (err) {
      if (err.status === 404) return notFound(res, err.message);
      if (err.status === 400) return badRequest(res, err.message);
      next(err);
    }
  }

  async withdrawPlacePetConfirmation(req, res, next) {
    try {
      const result = await petVerificationService.withdrawConfirmation(
        req.params.id,
        req.body,
        req.user?.id || 'usr_admin_1',
        req
      );
      return success(res, result);
    } catch (err) {
      if (err.status === 404) return notFound(res, err.message);
      next(err);
    }
  }

  async scanPetAutomationEvents(req, res, next) {
    try {
      const result = await petVerificationService.scanAndEmitAutomationEvents({
        expiringWithinDays: req.query.expiring_within_days,
      });
      return success(res, result);
    } catch (err) {
      next(err);
    }
  }

  async runPetHintDetectionBatch(req, res, next) {
    try {
      const body = req.body || {};
      const result = await petPolicyHintDetector.runBatchDetection({
        placeIds: Array.isArray(body.place_ids) ? body.place_ids : null,
        limit: body.limit !== undefined ? Math.max(1, Math.min(50, Number(body.limit) || 20)) : 20,
        expiringWithinDays: body.expiring_within_days !== undefined ? Number(body.expiring_within_days) : 14,
        timeoutMs: body.timeout_ms !== undefined ? Math.max(1000, Math.min(15000, Number(body.timeout_ms) || 6000)) : 6000,
        maxRetries: body.max_retries !== undefined ? Math.max(0, Math.min(2, Number(body.max_retries) || 1)) : 2,
        actorUserId: req.user?.id || 'n8n_workflow',
      });
      return success(res, result);
    } catch (err) {
      next(err);
    }
  }

  async recordPetAutomationConfirmation(req, res, next) {
    try {
      const result = await petVerificationService.recordConfirmationFromWorkflow(
        req.body,
        req.user?.id || 'n8n_workflow',
        req
      );
      return success(res, result);
    } catch (err) {
      if (err.status === 404) return notFound(res, err.message);
      if (err.status === 400) return badRequest(res, err.message);
      next(err);
    }
  }

  async getPetReviewQueue(req, res, next) {
    try {
      const result = await petVerificationService.getReviewQueue({
        limit: req.query.limit,
        eventType: req.query.event_type || null,
      });
      return success(res, result);
    } catch (err) {
      next(err);
    }
  }

  async acknowledgePetAutomationEvent(req, res, next) {
    try {
      const result = await petVerificationService.acknowledgeAutomationEvent(
        req.params.id,
        req.user?.id || 'usr_admin_1',
        req
      );
      return success(res, result);
    } catch (err) {
      if (err.status === 404) return notFound(res, err.message);
      next(err);
    }
  }
}

module.exports = new AdminController();
