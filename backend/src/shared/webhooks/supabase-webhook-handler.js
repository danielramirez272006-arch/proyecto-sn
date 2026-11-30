const crypto = require('node:crypto');
const sseBroadcaster = require('../realtime/sse-broadcaster');
const auditService = require('../audit/audit-service');
const { ttlCache } = require('../cache/ttl-cache-service');
const { formatSuccess, formatError } = require('../utils/http-response');
const env = require('../config/env-config');

const SENSITIVE_FIELDS = new Set([
  'password',
  'password_hash',
  'token_hash',
  'refresh_token',
  'secret',
  'secret_key',
  'api_key',
  'microchip_id',
]);

function timingSafeMatch(provided, expected) {
  const a = Buffer.from(String(provided || ''), 'utf8');
  const b = Buffer.from(String(expected || ''), 'utf8');
  if (a.length === 0 || a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function sanitizeRecordForBroadcast(record) {
  if (!record || typeof record !== 'object' || Array.isArray(record)) return null;
  const clean = {};
  for (const [key, val] of Object.entries(record)) {
    if (SENSITIVE_FIELDS.has(String(key).toLowerCase())) continue;
    clean[key] = val;
  }
  return clean;
}

class SupabaseWebhookHandler {
  async handleWebhook(req, res) {
    try {
      const webhookSecret = (process.env.SUPABASE_WEBHOOK_SECRET || process.env.WEBHOOK_SECRET || '').trim();
      const signature = (req.headers['x-supabase-webhook-signature'] || req.headers['x-webhook-secret'] || '').trim();

      // En producción el secreto es obligatorio para impedir inyecciones de eventos anónimas
      if (env.isProd && !webhookSecret) {
        return res.status(503).json(formatError('WEBHOOK_NOT_CONFIGURED', 'Webhook de Supabase no configurado en producción'));
      }

      if (webhookSecret && !timingSafeMatch(signature, webhookSecret)) {
        return res.status(401).json(formatError('INVALID_WEBHOOK_SIGNATURE', 'Firma o token de webhook de Supabase inválido'));
      }

      const payload = req.body || {};
      const { type, table, schema, record } = payload;

      console.log(`[Supabase Webhook] Recibido evento ${type || 'UNKNOWN'} en ${schema || 'app_private'}.${table || 'unknown'}`);

      // 1. Invalidar cachés relacionadas
      if (table === 'places') {
        ttlCache.clear('places');
      } else if (table === 'events') {
        ttlCache.clear('events');
      }

      // 2. Retransmitir a clientes frontend conectados vía SSE (sin campos sensibles)
      sseBroadcaster.broadcast('supabase:sync', {
        type: type || 'UPDATE',
        table: table || 'general',
        schema: schema || 'app_private',
        record: sanitizeRecordForBroadcast(record),
        timestamp: new Date().toISOString(),
      });

      // 3. Si un evento se canceló, alertar al agente de operaciones
      let agentTriggered = false;
      if (table === 'events' && record && record.status === 'cancelled') {
        try {
          const affectedPlansJob = require('../../autonomous-agents/plan-operations-agent/affected-plans-job');
          affectedPlansJob.checkAndProposeForAffectedPlans().catch((err) => {
            console.error('[Supabase Webhook] Error disparando agente de planes:', err.message);
          });
          agentTriggered = true;
        } catch (_) {}
      }

      // 4. Registrar en pista de auditoría inmutable
      try {
        await auditService.recordAction({
          action_type: 'SUPABASE_WEBHOOK_DISPATCHED',
          entity_type: table || 'database',
          entity_id: record?.id || 'batch',
          performed_by: 'supabase_system',
          payload_snapshot: { type, table, record_id: record?.id, agent_triggered: agentTriggered },
        });
      } catch (_) {}

      return res.status(200).json(formatSuccess({
        received: true,
        type: type || 'PING',
        table: table || null,
        agent_triggered: agentTriggered,
        timestamp: new Date().toISOString(),
      }, 'Webhook de Supabase procesado exitosamente'));
    } catch (err) {
      console.error('[Supabase Webhook] Error procesando webhook:', err?.message || err);
      return res.status(500).json(
        formatError('WEBHOOK_PROCESSING_ERROR', env.isProd ? 'Error interno procesando webhook' : (err?.message || 'Error interno'))
      );
    }
  }
}

module.exports = new SupabaseWebhookHandler();
module.exports.timingSafeMatch = timingSafeMatch;
module.exports.sanitizeRecordForBroadcast = sanitizeRecordForBroadcast;
