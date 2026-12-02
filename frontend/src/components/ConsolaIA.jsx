import React, { useCallback, useEffect, useState } from 'react';
import { Card } from './ui/Card';
import { Button } from './ui/Button';
import { Badge } from './ui/Badge';
import {
  Sparkles,
  Send,
  Bot,
  CheckCircle2,
  ShieldCheck,
  Activity,
  Play,
  Database,
  Lock,
  RefreshCw,
  AlertTriangle,
  Cpu,
  Terminal,
  X
} from 'lucide-react';
import { api } from '../shared/services/api-client';
import { useIdioma } from '../context/IdiomaContext';

export const CATALOGO_8_AGENTES_IA = [
  {
    id: 'argos-concierge',
    nombre: '1. Copiloto Argos (Concierge & Rutas GAM)',
    rolAutorizado: 'Cliente / Administrador',
    modelo: 'Google Gemini 3.8 Flash',
    objetivo: 'Generar itinerarios personalizados y recomendaciones contextuales cruzando clima, asfalto, acústica y perfil de mascota.',
    entrada: 'Consulta en lenguaje natural, zona GAM, presupuesto y perfil canino.',
    salida: 'Plan sugerido con paradas verificadas, ventana seca y nivel de confort térmico.',
    proteccionDatos: 'Anonimización de correo/teléfono antes del prompt; solo envía raza, peso y zona aproximada.',
    promptDemo: 'Analiza el estado actual de locales verificados, cola de revisión de mascotas y correcciones pendientes para priorizar operaciones hoy'
  },
  {
    id: 'video-vet-analyzer',
    nombre: '2. Analizador Educativo de Videos Veterinarios',
    rolAutorizado: 'Cliente / Administrador',
    modelo: 'Google Gemini 3.8 Flash',
    objetivo: 'Analizar videos de cuidado animal de YouTube y responder preguntas puntuales devolviendo fragmentos y recomendaciones verificadas.',
    entrada: 'ID de video de YouTube, metadatos del canal y pregunta del tutor.',
    salida: 'Respuesta veterinaria estructurada, minuto de referencia y consejos prácticos.',
    proteccionDatos: 'Sin envío de datos personales del tutor; procesamiento exclusivo sobre transcripción pública.',
    promptDemo: 'Evalúa recomendaciones operativas y prioridades de contenido veterinario y seguridad para el catálogo actual'
  },
  {
    id: 'cartographer-autotagger',
    nombre: '3. Agente Cartógrafo & Auto-Tagger IA',
    rolAutorizado: 'Administrador',
    modelo: 'DeepSeek Chat / Gemini Flash',
    objetivo: 'Clasificar automáticamente comercios de OpenStreetMap/Foursquare y detectar duplicados difusos por coordenadas y nombre.',
    entrada: 'Nombre del comercio, coordenadas GPS, etiquetas OSM y categoría bruta.',
    salida: 'Etiquetas normalizadas Pet-OS (terraza, sombra, agua, decibelios estimados) y score de similitud.',
    proteccionDatos: 'Procesa únicamente datos públicos de establecimientos comerciales.',
    promptDemo: 'Revisa los locales sin verificar por admin y sugiere si conviene ejecutar la detección de pistas pet-friendly o un agente'
  },
  {
    id: 'plan-operations-b',
    nombre: '4. Agente Operativo de Planes & Plan B Climático',
    rolAutorizado: 'Cliente / Administrador',
    modelo: 'Google Gemini 3.8 Flash',
    objetivo: 'Monitorear planes grupales confirmados y proponer automáticamente un Plan B techado si cambia el pronóstico de lluvia o aforo.',
    entrada: 'ID del plan activo, coordenadas de paradas, radar IMN/Open-Meteo y votos del grupo.',
    salida: 'Propuesta alternativa con terraza techada cercana (< 1.5 km) y notificación a invitados.',
    proteccionDatos: 'Identificadores de invitados tokenizados; no expone contactos personales.',
    promptDemo: 'Evalúa el estado operativo de los jobs autónomos de planes, clima y notificaciones en cola'
  },
  {
    id: 'weather-editor-briefing',
    nombre: '5. Editor Meteorológico & Térmico de Calzada',
    rolAutorizado: 'Cliente / Administrador',
    modelo: 'Google Gemini 3.8 Flash',
    objetivo: 'Redactar el boletín diario de seguridad podal calculando temperatura de asfalto, índice UV, feriados y precios RECOPE.',
    entrada: 'Telemetría Open-Meteo, radiación solar, humedad y calendario nacional.',
    salida: 'Boletín ejecutivo con semáforo térmico para almohadillas caninas y horarios óptimos de paseo.',
    proteccionDatos: 'Datos 100% ambientales y abiertos; cero datos personales.',
    promptDemo: 'Resume el estado de los agentes meteorológicos y recomienda si ejecutar el job de sincronización ambiental'
  },
  {
    id: 'lost-pet-visual-matcher',
    nombre: '6. Agente de Rescate SOS & Coincidencia Canina',
    rolAutorizado: 'Cliente / Administrador',
    modelo: 'Google Gemini 3.8 Flash Vision',
    objetivo: 'Cruzar reportes comunitarios de mascotas extraviadas o avistadas en la Red SOS GAM por raza, manto, zona y collar QR.',
    entrada: 'Reporte SOS (tipo, raza, color de manto, ubicación en GAM y descripción).',
    salida: 'Porcentaje de coincidencia con alertas activas y ruta prioritaria de búsqueda.',
    proteccionDatos: 'El teléfono del tutor permanece oculto hasta confirmar coincidencia verificada.',
    promptDemo: 'Audita la cola de eventos de mascotas y notificaciones fallidas que requieran reintento manual'
  },
  {
    id: 'invoice-price-extractor',
    nombre: '7. Extractor Contable de Precios & Facturas Comerciales',
    rolAutorizado: 'Administrador',
    modelo: 'DeepSeek Chat / Gemini Flash',
    objetivo: 'Auditar tiquetes/menús reportados en comercios aliados para estimar el presupuesto promedio (₡) y validar cumplimiento.',
    entrada: 'Texto estructurado de menú o resumen de comprobante comercial.',
    salida: 'Rango de presupuesto certificado (económico/medio/alto) y desglose promedio en colones (CRC).',
    proteccionDatos: 'Eliminación automática de nombres o cédulas de clientes antes del análisis contable.',
    promptDemo: 'Resume correcciones pendientes de comercios y prioridades administrativas del catálogo'
  },
  {
    id: 'compliance-privacy-auditor',
    nombre: '8. Asistente de Cumplimiento & Privacidad (Ley N.º 8968)',
    rolAutorizado: 'Administrador',
    modelo: 'DeepSeek Chat (Gobernanza)',
    objetivo: 'Verificar solicitudes de supresión ARCO, auditar anonimización de bitácoras y vigilar el vencimiento semestral de evidencias.',
    entrada: 'Estado de solicitudes de baja, registros de consentimiento y fechas de vigencia de locales.',
    salida: 'Dictamen de cumplimiento Ley N.º 8968, alertas de políticas por vencer y hash de auditoría.',
    proteccionDatos: 'Opera exclusivamente sobre hashes y metadatos de gobernanza.',
    promptDemo: 'Ejecuta un diagnóstico de políticas de mascotas por vencer, eventos abiertos y cumplimiento operativo'
  }
];

function formatResultFallback(result) {
  if (!result) return null;
  if (typeof result === 'string') return { resumen: result, hallazgos: [], prioridades: [] };

  const resumen =
    result.resumen_ejecutivo ||
    result.summary ||
    result.response ||
    result.recommendation ||
    result.message ||
    null;
  const hallazgos = Array.isArray(result.hallazgos)
    ? result.hallazgos
    : Array.isArray(result.findings)
      ? result.findings
      : [];
  const prioridades = Array.isArray(result.prioridades)
    ? result.prioridades
    : Array.isArray(result.priorities)
      ? result.priorities
      : [];

  return { resumen, hallazgos, prioridades, raw: result };
}

export function ConsolaIA() {
  const { t, idiomaActual } = useIdioma();
  const localeTiempo = idiomaActual?.ttsLang || 'es-CR';

  const sugerenciasAdmin = [
    'Resumen operativo actual: locales sin verificar, cola de mascotas y notificaciones fallidas',
    '¿Qué acciones administrativas recomiendas ejecutar ahora según el snapshot?',
    'Revisa eventos de automatización de mascotas abiertos y políticas desactualizadas',
    'Evalúa el estado de jobs autónomos disponibles y si conviene disparar alguno'
  ];

  const [consulta, setConsulta] = useState('');
  const [modeloSeleccionado, setModeloSeleccionado] = useState('deepseek-chat');
  const [incluirContexto, setIncluirContexto] = useState(true);

  const [contextoAdmin, setContextoAdmin] = useState(null);
  const [cargandoContexto, setCargandoContexto] = useState(true);
  const [errorContexto, setErrorContexto] = useState('');

  const [cargandoConsulta, setCargandoConsulta] = useState(false);
  const [errorConsulta, setErrorConsulta] = useState('');
  const [agenteEjecutando, setAgenteEjecutando] = useState(null);
  const [respuestaAdmin, setRespuestaAdmin] = useState(null);

  const [accionPendienteConfirmacion, setAccionPendienteConfirmacion] = useState(null);
  const [ejecutandoAccion, setEjecutandoAccion] = useState(false);
  const [resultadoAccion, setResultadoAccion] = useState(null);
  const [errorAccion, setErrorAccion] = useState('');

  const [bitacoraEjecuciones, setBitacoraEjecuciones] = useState([]);

  const registrarEnBitacora = useCallback((nombreAgente, modelo, estadoTexto, isLive = true) => {
    const nuevoRegistro = {
      id: `ADM-IA-${Math.floor(100 + Math.random() * 900)}`,
      agente: nombreAgente,
      modelo,
      estado: estadoTexto,
      isLive,
      hora: new Date().toLocaleTimeString(localeTiempo, {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      })
    };
    setBitacoraEjecuciones((prev) => [nuevoRegistro, ...prev.slice(0, 9)]);
  }, [localeTiempo]);

  const cargarContexto = useCallback(async () => {
    setCargandoContexto(true);
    setErrorContexto('');
    try {
      const data = await api.get('/admin/ai/context');
      setContextoAdmin(data);
    } catch (err) {
      setErrorContexto(err?.message || 'No se pudo cargar /api/admin/ai/context.');
    } finally {
      setCargandoContexto(false);
    }
  }, []);

  useEffect(() => {
    cargarContexto();
  }, [cargarContexto]);

  const procesarConsulta = async (texto, agenteMeta = null) => {
    const textoOriginal = (texto || consulta).trim();
    if (!textoOriginal) return;

    setCargandoConsulta(true);
    setErrorConsulta('');
    setResultadoAccion(null);
    setErrorAccion('');
    if (agenteMeta) setAgenteEjecutando(agenteMeta.id);
    if (texto) setConsulta(texto);

    const nombreOrigen = agenteMeta
      ? t(`consolaIA.agentes.${agenteMeta.id}.nombre`)
      : 'Copiloto Administrativo';

    try {
      const data = await api.post('/admin/ai/query', {
        prompt: textoOriginal,
        model: modeloSeleccionado,
        include_context: incluirContexto
      });

      setRespuestaAdmin({
        ...data,
        prompt: textoOriginal,
        origenNombre: nombreOrigen
      });

      registrarEnBitacora(
        nombreOrigen,
        data?.model || modeloSeleccionado,
        data?.is_live ? 'IA Remota (DeepSeek Cloud)' : 'Fallback Local (Backend)',
        Boolean(data?.is_live)
      );
    } catch (err) {
      setErrorConsulta(
        err?.message || 'Error de conexión al consultar /api/admin/ai/query. Verifica tu sesión de administrador.'
      );
      registrarEnBitacora(
        nombreOrigen,
        modeloSeleccionado,
        `Error (${err?.status || 'red'})`,
        false
      );
    } finally {
      setCargandoConsulta(false);
      setAgenteEjecutando(null);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    procesarConsulta();
  };

  const confirmarYEjecutarAccion = async () => {
    if (!accionPendienteConfirmacion) return;
    setEjecutandoAccion(true);
    setErrorAccion('');
    setResultadoAccion(null);

    try {
      const res = await api.post('/admin/ai/execute-action', {
        action_type: accionPendienteConfirmacion.action_type,
        params: accionPendienteConfirmacion.params || {},
        confirmed: true
      });
      setResultadoAccion(res);
      registrarEnBitacora(
        `Acción: ${accionPendienteConfirmacion.action_type}`,
        'Admin Execute API',
        'Ejecutado con confirmación',
        true
      );
      setAccionPendienteConfirmacion(null);
      cargarContexto();
    } catch (err) {
      setErrorAccion(
        err?.message || 'No se pudo ejecutar la acción administrativa solicitada.'
      );
    } finally {
      setEjecutandoAccion(false);
    }
  };

  const snapshot = contextoAdmin?.operational_snapshot;
  const parseado = formatResultFallback(respuestaAdmin?.result);

  return (
    <Card className="consola-ia-card border-slate-200/80 dark:border-white/10 p-6 space-y-6 shadow-sm bg-white dark:bg-[#111827] text-slate-800 dark:text-[#E8EDF5]">
      {/* Cabecera */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#501228] flex items-center justify-center text-white">
            <Sparkles className="w-4 h-4 text-[#FDF2F4]" />
          </div>
          <div>
            <h3 className="font-serif font-bold text-base sm:text-lg text-[#111827] dark:text-white">
              Consola de IA Administrativa
            </h3>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Copiloto operacional conectado a /api/admin/ai/* con confirmación humana obligatoria
            </span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {contextoAdmin && (
            <Badge variant={contextoAdmin.is_key_configured ? 'success' : 'warning'}>
              {contextoAdmin.is_key_configured
                ? `${contextoAdmin.provider || 'DeepSeek Cloud'} Activo`
                : 'Sin API Key (Fallback Local)'}
            </Badge>
          )}
          <Button
            type="button"
            size="sm"
            variant="secondary"
            icon={RefreshCw}
            onClick={cargarContexto}
            disabled={cargandoContexto}
          >
            {cargandoContexto ? 'Actualizando...' : 'Actualizar snapshot'}
          </Button>
        </div>
      </div>

      {/* Snapshot operacional vivo */}
      {errorContexto && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorContexto}</span>
        </div>
      )}

      {snapshot && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#162032] border border-slate-200/70 dark:border-white/10">
            <p className="text-[10px] uppercase tracking-wide text-slate-500 dark:text-slate-400">Locales</p>
            <p className="text-base font-bold text-[#111827] dark:text-white">{snapshot.places?.total ?? 0}</p>
            <p className="text-[10px] text-emerald-600 dark:text-emerald-400">
              {snapshot.places?.verified_by_admin ?? 0} verificados
            </p>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#162032] border border-slate-200/70 dark:border-white/10">
            <p className="text-[10px] uppercase tracking-wide text-slate-500 dark:text-slate-400">Cola Mascotas</p>
            <p className="text-base font-bold text-[#111827] dark:text-white">{snapshot.pet_review_queue?.total_open ?? 0}</p>
            <p className="text-[10px] text-amber-600 dark:text-amber-400">Eventos abiertos</p>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#162032] border border-slate-200/70 dark:border-white/10">
            <p className="text-[10px] uppercase tracking-wide text-slate-500 dark:text-slate-400">Correcciones</p>
            <p className="text-base font-bold text-[#111827] dark:text-white">{snapshot.corrections?.pending_count ?? 0}</p>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">Pendientes</p>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#162032] border border-slate-200/70 dark:border-white/10">
            <p className="text-[10px] uppercase tracking-wide text-slate-500 dark:text-slate-400">Usuarios</p>
            <p className="text-base font-bold text-[#111827] dark:text-white">{snapshot.users?.total ?? 0}</p>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">Registrados</p>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#162032] border border-slate-200/70 dark:border-white/10">
            <p className="text-[10px] uppercase tracking-wide text-slate-500 dark:text-slate-400">Jobs Agentes</p>
            <p className="text-base font-bold text-[#111827] dark:text-white">
              {snapshot.agents?.available_jobs?.length ?? 0}
            </p>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">Disponibles</p>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#162032] border border-slate-200/70 dark:border-white/10">
            <p className="text-[10px] uppercase tracking-wide text-slate-500 dark:text-slate-400">Acciones Admin</p>
            <p className="text-base font-bold text-[#111827] dark:text-white">
              {contextoAdmin?.allowed_actions?.length ?? 0}
            </p>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">Permitidas</p>
          </div>
        </div>
      )}

      {/* Sugerencias rápidas */}
      <div className="flex flex-wrap gap-2">
        {sugerenciasAdmin.map((sug, i) => (
          <button
            key={i}
            type="button"
            disabled={cargandoConsulta}
            onClick={() => procesarConsulta(sug)}
            className="text-xs px-3 py-1.5 rounded-full bg-white dark:bg-[#162032] text-slate-700 dark:text-slate-200 border border-slate-200/90 dark:border-white/10 hover:border-[#501228] dark:hover:border-white/30 hover:text-[#501228] dark:hover:text-white transition-all shadow-2xs disabled:opacity-50"
          >
            {sug}
          </button>
        ))}
      </div>

      {/* Controles del modelo + formulario */}
      <form onSubmit={handleSubmit} className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <Cpu className="w-3.5 h-3.5 text-[#501228] dark:text-[#F27B91]" />
            <label htmlFor="admin-ai-model" className="font-semibold text-slate-600 dark:text-slate-300">
              Modelo:
            </label>
            <select
              id="admin-ai-model"
              value={modeloSeleccionado}
              onChange={(e) => setModeloSeleccionado(e.target.value)}
              className="rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#162032] px-2.5 py-1 text-xs font-medium text-[#111827] dark:text-white"
            >
              <option value="deepseek-chat">deepseek-chat</option>
              <option value="deepseek-reasoner">deepseek-reasoner</option>
            </select>
          </div>

          <label className="flex items-center gap-2 cursor-pointer text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={incluirContexto}
              onChange={(e) => setIncluirContexto(e.target.checked)}
              className="rounded border-slate-300 accent-[#501228]"
            />
            <span>Incluir snapshot operacional en tiempo real</span>
          </label>
        </div>

        <div className="relative">
          <input
            type="text"
            value={consulta}
            onChange={(e) => setConsulta(e.target.value)}
            placeholder="Escribe una consulta operativa para el Copiloto Administrativo..."
            className="w-full bg-white dark:bg-[#162032] text-sm text-[#111827] dark:text-white rounded-xl border border-slate-200 dark:border-white/10 pl-4 pr-12 py-3 shadow-xs focus:outline-none focus:ring-2 focus:ring-[#501228]/20 dark:focus:ring-white/20 focus:border-[#501228] dark:focus:border-white/30 transition-all"
          />
          <button
            type="submit"
            disabled={cargandoConsulta || !consulta.trim()}
            aria-label={t('consolaIA.enviarAria')}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg bg-[#501228] text-white hover:bg-[#6E1E3A] disabled:opacity-40 transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </form>

      {/* Error real de consulta (sin respuestas falsas) */}
      {errorConsulta && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">No se pudo completar la consulta administrativa</p>
            <p className="mt-0.5">{errorConsulta}</p>
          </div>
        </div>
      )}

      {/* Panel de respuesta administrativa */}
      <div className="p-4 rounded-xl bg-slate-50/80 dark:bg-[#162032] border border-slate-200/80 dark:border-white/10 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200/60 dark:border-white/10">
          <div className="flex items-center gap-2">
            <Bot className="w-4 h-4 text-[#501228] dark:text-[#F27B91]" />
            <span className="font-semibold text-xs text-[#111827] dark:text-white">
              {cargandoConsulta
                ? 'Consultando /api/admin/ai/query...'
                : respuestaAdmin
                  ? respuestaAdmin.origenNombre
                  : 'Esperando consulta administrativa'}
            </span>
          </div>

          {respuestaAdmin && !cargandoConsulta && (
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                  respuestaAdmin.is_live
                    ? 'text-emerald-800 dark:text-emerald-300 bg-emerald-500/15 border border-emerald-500/30'
                    : 'text-amber-800 dark:text-amber-300 bg-amber-500/15 border border-amber-500/30'
                }`}
              >
                {respuestaAdmin.is_live
                  ? `IA Remota · ${respuestaAdmin.provider || 'DeepSeek Cloud'}`
                  : `Respuesta Local (${respuestaAdmin.provider || 'Fallback Heurístico del Backend'})`}
              </span>
              {respuestaAdmin.model && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-200/70 dark:bg-white/10">
                  {respuestaAdmin.model}
                </span>
              )}
            </div>
          )}
        </div>

        {cargandoConsulta ? (
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            Analizando estado operacional en vivo y preparando propuestas...
          </p>
        ) : !respuestaAdmin ? (
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            Envía una consulta o selecciona un agente para consultar el diagnóstico real del backend. Si DeepSeek Cloud no tiene API key configurada, se indicará explícitamente si el backend respondió con fallback local.
          </p>
        ) : (
          <div className="space-y-3">
            {!respuestaAdmin.is_live && (
              <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-200 text-[11px] flex items-center gap-2">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Aviso de origen: esta respuesta proviene del modo heurístico local del backend (no se usó inferencia remota en la nube).
                </span>
              </div>
            )}

            {parseado?.resumen && (
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                {parseado.resumen}
              </p>
            )}

            {parseado?.hallazgos?.length > 0 && (
              <div className="space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Hallazgos
                </p>
                <ul className="list-disc pl-5 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                  {parseado.hallazgos.map((item, idx) => (
                    <li key={idx}>{typeof item === 'string' ? item : JSON.stringify(item)}</li>
                  ))}
                </ul>
              </div>
            )}

            {parseado?.prioridades?.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Prioridades sugeridas
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {parseado.prioridades.map((prio, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-lg bg-white dark:bg-[#0D131F] border border-slate-200/80 dark:border-white/10 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#111827] dark:text-white">{prio.titulo || `Prioridad ${idx + 1}`}</span>
                        {prio.impacto && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300">
                            {prio.impacto}
                          </span>
                        )}
                      </div>
                      {prio.accion_sugerida && (
                        <p className="text-[11px] text-slate-600 dark:text-slate-300">{prio.accion_sugerida}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {!parseado?.resumen && !parseado?.hallazgos?.length && !parseado?.prioridades?.length && parseado?.raw && (
              <pre className="p-3 rounded-lg bg-slate-900 text-slate-100 text-[11px] overflow-x-auto">
                {JSON.stringify(parseado.raw, null, 2)}
              </pre>
            )}

            {/* Acciones propuestas que requieren confirmación explícita */}
            {Array.isArray(respuestaAdmin.proposed_actions) && respuestaAdmin.proposed_actions.length > 0 && (
              <div className="pt-2 border-t border-slate-200/70 dark:border-white/10 space-y-2">
                <p className="text-xs font-bold text-[#501228] dark:text-[#F27B91] flex items-center gap-1.5">
                  <Terminal className="w-3.5 h-3.5" />
                  Acciones propuestas por la IA (requieren confirmación explícita)
                </p>
                <div className="space-y-2">
                  {respuestaAdmin.proposed_actions.map((accion, idx) => (
                    <div
                      key={`${accion.action_type}-${idx}`}
                      className="p-3 rounded-xl bg-white dark:bg-[#0D131F] border border-[#F9E2E8] dark:border-[#55152D]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 text-xs min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-[#111827] dark:text-white">
                            {accion.label || accion.action_type}
                          </span>
                          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/10">
                            {accion.action_type}
                          </span>
                          <Badge variant={accion.risk_level === 'medium' ? 'warning' : 'info'}>
                            Riesgo: {accion.risk_level || 'low'}
                          </Badge>
                        </div>
                        {accion.reason && (
                          <p className="text-[11px] text-slate-600 dark:text-slate-300">{accion.reason}</p>
                        )}
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="primary"
                        onClick={() => {
                          setErrorAccion('');
                          setAccionPendienteConfirmacion(accion);
                        }}
                      >
                        Revisar y ejecutar
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Resultado de ejecución o error de acción */}
      {errorAccion && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorAccion}</span>
        </div>
      )}

      {resultadoAccion && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs space-y-2">
          <div className="flex items-center gap-2 font-bold">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Acción ejecutada y confirmada: {resultadoAccion.action_type}</span>
          </div>
          <pre className="p-2.5 rounded-lg bg-slate-900/90 text-slate-100 text-[11px] overflow-x-auto">
            {JSON.stringify(resultadoAccion.result, null, 2)}
          </pre>
        </div>
      )}

      {/* Diálogo inline de confirmación explícita */}
      {accionPendienteConfirmacion && (
        <div
          role="dialog"
          aria-modal="true"
          className="p-4 rounded-2xl border-2 border-amber-500/60 bg-amber-50/90 dark:bg-[#1E1B14] space-y-3"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <div>
                <h4 className="font-bold text-sm">Confirmar ejecución de acción administrativa</h4>
                <p className="text-[11px] opacity-85">
                  Revisa el tipo de acción, nivel de riesgo y parámetros exactos antes de ejecutar en backend.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setAccionPendienteConfirmacion(null)}
              disabled={ejecutandoAccion}
              className="p-1 rounded-lg hover:bg-black/10 dark:hover:bg-white/10"
              aria-label="Cerrar confirmación"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 rounded-lg bg-white/80 dark:bg-black/30 border border-amber-500/20">
              <span className="text-[10px] uppercase opacity-70 block">action_type</span>
              <span className="font-mono font-bold">{accionPendienteConfirmacion.action_type}</span>
            </div>
            <div className="p-2.5 rounded-lg bg-white/80 dark:bg-black/30 border border-amber-500/20">
              <span className="text-[10px] uppercase opacity-70 block">risk_level</span>
              <span className="font-bold uppercase">{accionPendienteConfirmacion.risk_level || 'low'}</span>
            </div>
          </div>

          <div>
            <span className="text-[10px] uppercase font-bold opacity-75 block mb-1">Parámetros JSON</span>
            <pre className="p-2.5 rounded-lg bg-slate-900 text-slate-100 text-[11px] overflow-x-auto">
              {JSON.stringify(accionPendienteConfirmacion.params || {}, null, 2)}
            </pre>
          </div>

          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={ejecutandoAccion}
              onClick={() => setAccionPendienteConfirmacion(null)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              variant="primary"
              disabled={ejecutandoAccion}
              onClick={confirmarYEjecutarAccion}
            >
              {ejecutandoAccion ? 'Ejecutando...' : 'Confirmar ejecución'}
            </Button>
          </div>
        </div>
      )}

      {/* Catálogo de los 8 Agentes de IA conectados al Copiloto Administrativo */}
      <div className="space-y-3 pt-2 border-t border-slate-200/70 dark:border-white/10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h4 className="font-serif font-bold text-sm sm:text-base text-[#111827] dark:text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#F27B91]" />
              <span>{t('consolaIA.catalogoTitulo')}</span>
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {t('consolaIA.catalogoSub')}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {CATALOGO_8_AGENTES_IA.map((ag) => (
            <div
              key={ag.id}
              className="p-3.5 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#162032]/70 flex flex-col justify-between gap-2.5"
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <span className="font-bold text-xs text-[#111827] dark:text-white">
                    {t(`consolaIA.agentes.${ag.id}.nombre`)}
                  </span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#FDF2F4] dark:bg-[#55152D]/50 text-[#501228] dark:text-[#F27B91] shrink-0">
                    {ag.modelo}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                  {t(`consolaIA.agentes.${ag.id}.obj`)}
                </p>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 space-y-0.5 pt-1">
                  <p><strong>{t('consolaIA.lblRol')}</strong> {t(`consolaIA.agentes.${ag.id}.rol`)}</p>
                  <p><strong>{t('consolaIA.lblEntrada')}</strong> {ag.entrada}</p>
                  <p><strong>{t('consolaIA.lblSalida')}</strong> {ag.salida}</p>
                  <p className="text-emerald-700 dark:text-emerald-400 flex items-center gap-1 pt-0.5">
                    <Lock className="w-3 h-3 shrink-0" />
                    <span>{ag.proteccionDatos}</span>
                  </p>
                </div>
              </div>

              <div className="pt-1 flex justify-end">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={cargandoConsulta}
                  icon={Play}
                  onClick={() => procesarConsulta(ag.promptDemo, ag)}
                  className="text-[11px] py-1 px-2.5"
                >
                  {agenteEjecutando === ag.id ? t('consolaIA.btnEjecutando') : t('consolaIA.btnEjecutar')}
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bitácora real de consultas y acciones de esta sesión */}
      <div className="p-3.5 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-[#0D131F] space-y-2">
        <div className="flex items-center justify-between text-xs font-bold text-[#111827] dark:text-white">
          <span className="flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5 text-[#F27B91]" />
            <span>{t('consolaIA.bitacoraTitulo')}</span>
          </span>
          <span className="text-[10px] font-normal text-slate-500 dark:text-slate-400">
            {t('consolaIA.bitacoraSub', { n: bitacoraEjecuciones.length })}
          </span>
        </div>
        {bitacoraEjecuciones.length === 0 ? (
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Sin consultas ejecutadas en esta sesión todavía.
          </p>
        ) : (
          <div className="space-y-1.5 max-h-40 overflow-y-auto gotox-scrollbar">
            {bitacoraEjecuciones.map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-white dark:bg-[#162032] border border-slate-200/60 dark:border-white/10 text-[11px]"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-300">
                    {log.id}
                  </span>
                  <span className="font-semibold truncate">{log.agente}</span>
                </div>
                <div className="flex items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400">
                  <span>{log.modelo}</span>
                  <span>&bull;</span>
                  <span
                    className={`font-semibold flex items-center gap-1 ${
                      log.isLive
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    <ShieldCheck className="w-3 h-3" />
                    {log.estado}
                  </span>
                  <span>&bull;</span>
                  <span>{log.hora}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
