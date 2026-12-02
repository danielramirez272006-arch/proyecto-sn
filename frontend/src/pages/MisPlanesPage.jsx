import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { PageWrapper } from '../components/PageWrapper';
import { useDatabasePlaces } from '../shared/services/place-photos-service';
import { socialPlansService } from '../shared/services/social-plans-service';
import { eventsService } from '../shared/services/events-service';
import {
  obtenerEventosAgendadosIds,
  alternarEventoAgendado
} from '../servicios/almacenamientoCliente';
import { useTema } from '../context/TemaContext';
import { useIdioma } from '../context/IdiomaContext';
import { useSesion } from '../hooks/useSesion';
import {
  Calendar,
  Clock,
  MapPin,
  Plus,
  Trash2,
  Sparkles,
  CheckCircle2,
  ExternalLink,
  CalendarPlus,
  Users,
  Share2,
  Copy,
  RefreshCw,
  AlertTriangle,
  ThumbsUp,
  Check,
  XCircle,
  Edit3,
  Radio,
  Search,
  Download,
  ShieldAlert,
  X
} from 'lucide-react';

function formatearFechaHora(iso) {
  if (!iso) return 'Por definir';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString('es-CR', {
    dateStyle: 'medium',
    timeStyle: 'short'
  });
}

function etiquetaEstadoEvento(status) {
  const st = String(status || 'published').toLowerCase();
  if (st === 'cancelled') return { texto: 'Cancelado', clase: 'bg-rose-500/15 text-rose-400 border-rose-500/35' };
  if (st === 'rescheduled') return { texto: 'Reprogramado', clase: 'bg-amber-500/15 text-amber-400 border-amber-500/35' };
  return { texto: 'Publicado', clase: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/35' };
}

function crearHoraIso(fechaStr, horaStr) {
  const f = fechaStr || new Date().toISOString().slice(0, 10);
  const h = horaStr || '10:00';
  const d = new Date(`${f}T${h}:00`);
  if (Number.isNaN(d.getTime())) return new Date().toISOString();
  return d.toISOString();
}

export function MisPlanesPage() {
  const { esClaro, esMorado } = useTema();
  const { t } = useIdioma();
  const { usuario, isLoggedIn } = useSesion();
  const [searchParams, setSearchParams] = useSearchParams();

  // Catálogo real de lugares de la BD para evitar errores de FK en plan_stops.place_id
  const { lugaresDb, cargandoDb } = useDatabasePlaces({ limit: 150 });

  // Estado de Planes Grupales sincronizados con Backend
  const [planes, setPlanes] = useState([]);
  const [codigoActivo, setCodigoActivo] = useState('');
  const [cargandoPlanes, setCargandoPlanes] = useState(true);
  const [errorPlanes, setErrorPlanes] = useState('');
  const [avisoPlanes, setAvisoPlanes] = useState('');
  const [codigoBuscar, setCodigoBuscar] = useState('');
  const [buscandoPlan, setBuscandoPlan] = useState(false);

  // Estado SSE en vivo del plan activo
  const [estadoStream, setEstadoStream] = useState('idle');
  const [eventoEnVivo, setEventoEnVivo] = useState('');

  // Modal crear plan colaborativo
  const [modalNuevoPlan, setModalNuevoPlan] = useState(false);
  const [creandoPlan, setCreandoPlan] = useState(false);
  const [errorCrearPlan, setErrorCrearPlan] = useState('');
  const [nuevoTitulo, setNuevoTitulo] = useState('');
  const [presupuestoCrc, setPresupuestoCrc] = useState('25000');
  const [fechaPlan, setFechaPlan] = useState(() => new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [opcionesDraft, setOpcionesDraft] = useState([
    {
      title: 'Opción 1 · Terraza principal',
      estimated_cost_crc: '18000',
      place_id: '',
      start_hhmm: '10:00',
      end_hhmm: '12:00'
    }
  ]);

  // Unión de invitado y votación por plan
  const [guestForms, setGuestForms] = useState({});
  const [tokensInvitado, setTokensInvitado] = useState({});
  const [enviandoAccionPlan, setEnviandoAccionPlan] = useState('');

  // Edición manual por el organizador (PUT /api/social/plans/:code)
  const [editandoCodigo, setEditandoCodigo] = useState(null);
  const [editTitulo, setEditTitulo] = useState('');
  const [editPresupuesto, setEditPresupuesto] = useState('');

  // Estado de Eventos Reales (/api/events)
  const [eventos, setEventos] = useState([]);
  const [cargandoEventos, setCargandoEventos] = useState(true);
  const [errorEventos, setErrorEventos] = useState('');
  const [filtroEstadoEvt, setFiltroEstadoEvt] = useState('todos');
  const [filtroCategoriaEvt, setFiltroCategoriaEvt] = useState('todas');
  const [eventosAgendados, setEventosAgendados] = useState(obtenerEventosAgendadosIds);
  const [eventoDetalleModal, setEventoDetalleModal] = useState(null);
  const [cargandoDetalleEvt, setCargandoDetalleEvt] = useState(false);
  const [exportandoIcs, setExportandoIcs] = useState('');

  // Preseleccionar primer lugar real de la BD en el borrador
  useEffect(() => {
    if (lugaresDb.length === 0) return;
    setOpcionesDraft((prev) =>
      prev.map((opt) => (opt.place_id ? opt : { ...opt, place_id: lugaresDb[0].id }))
    );
  }, [lugaresDb]);

  // Refrescar un plan específico desde el backend
  const recargarPlan = useCallback(async (code) => {
    if (!code) return null;
    const planActualizado = await socialPlansService.getPlan(code);
    if (planActualizado) {
      socialPlansService.rememberPlanCode(planActualizado.code);
      setPlanes((prev) => {
        const existe = prev.some((p) => p.code === planActualizado.code);
        if (existe) {
          return prev.map((p) => (p.code === planActualizado.code ? planActualizado : p));
        }
        return [planActualizado, ...prev];
      });
      setTokensInvitado((prev) => ({
        ...prev,
        [planActualizado.code]: socialPlansService.getPlanGuestToken(planActualizado.code)
      }));
    }
    return planActualizado;
  }, []);

  // Cargar planes guardados + código por query param (?code=...)
  const cargarPlanesSincronizados = useCallback(async () => {
    setCargandoPlanes(true);
    setErrorPlanes('');

    const urlCode = searchParams.get('code');
    if (urlCode) {
      socialPlansService.rememberPlanCode(urlCode);
    }

    const codigos = socialPlansService.getSavedPlanCodes();
    if (codigos.length === 0) {
      setPlanes([]);
      setCargandoPlanes(false);
      return;
    }

    try {
      const resultados = await Promise.allSettled(
        codigos.map((code) => socialPlansService.getPlan(code))
      );

      const cargados = [];
      const tokenMap = {};
      let erroresRed = 0;

      resultados.forEach((res, idx) => {
        const code = codigos[idx];
        if (res.status === 'fulfilled' && res.value) {
          cargados.push(res.value);
          tokenMap[res.value.code] = socialPlansService.getPlanGuestToken(res.value.code);
        } else {
          const st = res.reason?.status;
          if (st === 404) {
            socialPlansService.forgetPlanCode(code);
          } else {
            erroresRed += 1;
          }
        }
      });

      setPlanes(cargados);
      setTokensInvitado((prev) => ({ ...prev, ...tokenMap }));

      if (urlCode && cargados.some((p) => p.code === urlCode.trim().toUpperCase())) {
        setCodigoActivo(urlCode.trim().toUpperCase());
      } else if (!codigoActivo && cargados.length > 0) {
        setCodigoActivo(cargados[0].code);
      }

      if (erroresRed > 0 && cargados.length === 0) {
        setErrorPlanes('No se pudo conectar con el servidor de planes grupales. Verifica tu conexión.');
      }
    } catch (err) {
      setErrorPlanes(err?.message || 'Error al sincronizar los planes desde el servidor.');
    } finally {
      setCargandoPlanes(false);
    }
  }, [searchParams]);

  useEffect(() => {
    cargarPlanesSincronizados();
  }, [cargarPlanesSincronizados]);

  // Suscripción SSE en tiempo real para el plan activo (/api/social/plans/:code/stream)
  useEffect(() => {
    if (!codigoActivo) {
      setEstadoStream('idle');
      return undefined;
    }

    const etiquetasEvento = {
      GUEST_JOINED: 'Un nuevo invitado se unió al plan.',
      VOTE_UPDATED: 'Se registró un voto en el grupo.',
      PLAN_CONFIRMED: 'El organizador confirmó el itinerario final.',
      PROPOSAL_ACCEPTED: 'Se aprobó una propuesta de cambio.',
      PROPOSAL_REJECTED: 'Se rechazó una propuesta de cambio.',
      PLAN_UPDATED: 'El plan fue actualizado por el organizador.'
    };

    const unsubscribe = socialPlansService.subscribePlanStream(codigoActivo, {
      onStatus: (st) => setEstadoStream(st),
      onEvent: ({ type }) => {
        if (etiquetasEvento[type]) {
          setEventoEnVivo(etiquetasEvento[type]);
          setTimeout(() => setEventoEnVivo(''), 4500);
        }
        recargarPlan(codigoActivo).catch(() => {});
      }
    });

    return () => {
      unsubscribe?.();
    };
  }, [codigoActivo, recargarPlan]);

  // Cargar catálogo real de eventos desde /api/events
  const cargarEventosReales = useCallback(async () => {
    setCargandoEventos(true);
    setErrorEventos('');
    try {
      const lista = await eventsService.listEvents({ limit: 50 });
      setEventos(lista);
    } catch (err) {
      setErrorEventos(err?.message || 'No se pudo cargar la agenda de eventos desde el servidor.');
    } finally {
      setCargandoEventos(false);
    }
  }, []);

  useEffect(() => {
    cargarEventosReales();
  }, [cargarEventosReales]);

  const categoriasEventos = useMemo(() => {
    const set = new Set();
    eventos.forEach((e) => {
      if (e?.category) set.add(e.category);
    });
    return Array.from(set);
  }, [eventos]);

  const eventosFiltrados = useMemo(() => {
    return eventos.filter((e) => {
      if (filtroEstadoEvt !== 'todos' && String(e.status || '').toLowerCase() !== filtroEstadoEvt) {
        return false;
      }
      if (filtroCategoriaEvt !== 'todas' && e.category !== filtroCategoriaEvt) {
        return false;
      }
      return true;
    });
  }, [eventos, filtroEstadoEvt, filtroCategoriaEvt]);

  // Buscar / Abrir plan compartido por código desde otro usuario/dispositivo
  const handleAbrirPorCodigo = async (e) => {
    e.preventDefault();
    const clean = codigoBuscar.trim().toUpperCase();
    if (!clean) return;
    setBuscandoPlan(true);
    setErrorPlanes('');
    setAvisoPlanes('');
    try {
      const plan = await recargarPlan(clean);
      setCodigoActivo(plan.code);
      setSearchParams({ tab: 'planes', code: plan.code }, { replace: true });
      setCodigoBuscar('');
      setAvisoPlanes(`Plan "${plan.title}" (${plan.code}) sincronizado en vivo.`);
      setTimeout(() => setAvisoPlanes(''), 4000);
    } catch (err) {
      setErrorPlanes(err?.message || `No se encontró ningún plan con el código ${clean}.`);
    } finally {
      setBuscandoPlan(false);
    }
  };

  // Crear plan colaborativo en backend (POST /api/social/plans)
  const handleCrearPlan = async (e) => {
    e.preventDefault();
    setErrorCrearPlan('');
    if (!nuevoTitulo.trim()) {
      setErrorCrearPlan('Ingresa un título para el plan.');
      return;
    }

    const validOptions = opcionesDraft
      .filter((o) => o.title.trim() && o.place_id)
      .map((o) => ({
        title: o.title.trim(),
        estimated_cost_crc: Number(o.estimated_cost_crc) || 0,
        stops: [
          {
            place_id: o.place_id,
            start_time: crearHoraIso(fechaPlan, o.start_hhmm),
            end_time: crearHoraIso(fechaPlan, o.end_hhmm)
          }
        ]
      }));

    if (validOptions.length === 0) {
      setErrorCrearPlan('Selecciona al menos una parada válida del catálogo real de locales.');
      return;
    }

    setCreandoPlan(true);
    try {
      const created = await socialPlansService.createPlan({
        title: nuevoTitulo.trim(),
        budget_crc: Number(presupuestoCrc) || 0,
        options: validOptions
      });
      await recargarPlan(created.code);
      setCodigoActivo(created.code);
      setSearchParams({ tab: 'planes', code: created.code }, { replace: true });
      setNuevoTitulo('');
      setModalNuevoPlan(false);
      setAvisoPlanes(`Plan creado con código compartible ${created.code}.`);
      setTimeout(() => setAvisoPlanes(''), 5000);
    } catch (err) {
      setErrorCrearPlan(err?.message || 'No se pudo crear el plan en el servidor. Verifica tu sesión e intenta de nuevo.');
    } finally {
      setCreandoPlan(false);
    }
  };

  const handleUnirseComoInvitado = async (code, e) => {
    if (e) e.preventDefault();
    const draft = guestForms[code] || {};
    const name = String(draft.name ?? usuario?.nombre ?? '').trim();
    const email = String(draft.email ?? usuario?.correo ?? '').trim();
    const phone = String(draft.phone ?? '').trim();

    if (!name) {
      setErrorPlanes('Ingresa tu nombre para unirte al plan como invitado.');
      return;
    }

    setEnviandoAccionPlan(`guest:${code}`);
    setErrorPlanes('');
    try {
      const guest = await socialPlansService.joinAsGuest(code, { name, email, phone });
      setTokensInvitado((prev) => ({ ...prev, [code]: guest.guest_token }));
      await recargarPlan(code);
      setAvisoPlanes(`Te uniste a ${code} como ${guest.name}. Ya puedes votar las opciones.`);
      setTimeout(() => setAvisoPlanes(''), 4000);
    } catch (err) {
      setErrorPlanes(err?.message || 'No se pudo registrar tu participación en el plan.');
    } finally {
      setEnviandoAccionPlan('');
    }
  };

  const handleVotar = async (code, optionId, voteType) => {
    setErrorPlanes('');
    let token = tokensInvitado[code] || socialPlansService.getPlanGuestToken(code);

    setEnviandoAccionPlan(`vote:${optionId}`);
    try {
      if (!token) {
        if (isLoggedIn && usuario?.nombre) {
          const guest = await socialPlansService.joinAsGuest(code, {
            name: usuario.nombre,
            email: usuario.correo || null
          });
          token = guest.guest_token;
          setTokensInvitado((prev) => ({ ...prev, [code]: token }));
        } else {
          setErrorPlanes('Primero únete como invitado en este plan para emitir tu voto.');
          setEnviandoAccionPlan('');
          return;
        }
      }

      await socialPlansService.voteOption(code, optionId, { vote_type: voteType, guestToken: token });
      await recargarPlan(code);
      setAvisoPlanes('Tu voto fue registrado en vivo.');
      setTimeout(() => setAvisoPlanes(''), 3000);
    } catch (err) {
      setErrorPlanes(err?.message || 'No se pudo registrar tu voto.');
    } finally {
      setEnviandoAccionPlan('');
    }
  };

  const handleConfirmarOpcion = async (code, optionId) => {
    setErrorPlanes('');
    setEnviandoAccionPlan(`confirm:${optionId}`);
    try {
      await socialPlansService.confirmPlan(code, optionId);
      await recargarPlan(code);
      setAvisoPlanes(`Plan ${code} confirmado con éxito.`);
      setTimeout(() => setAvisoPlanes(''), 4000);
    } catch (err) {
      setErrorPlanes(err?.message || 'No se pudo confirmar la opción del plan.');
    } finally {
      setEnviandoAccionPlan('');
    }
  };

  const handleGuardarEdicionPlan = async (code, e) => {
    e.preventDefault();
    setErrorPlanes('');
    setEnviandoAccionPlan(`edit:${code}`);
    try {
      await socialPlansService.updatePlan(code, {
        title: editTitulo.trim(),
        budgetCrc: Number(editPresupuesto) || 0
      });
      setEditandoCodigo(null);
      await recargarPlan(code);
      setAvisoPlanes('Cambios del plan guardados y transmitidos al grupo.');
      setTimeout(() => setAvisoPlanes(''), 3500);
    } catch (err) {
      setErrorPlanes(err?.message || 'Solo el organizador puede editar este plan.');
    } finally {
      setEnviandoAccionPlan('');
    }
  };

  const handleDecidirPropuesta = async (plan, decision) => {
    if (!plan?.active_proposal?.id) return;
    setErrorPlanes('');
    setEnviandoAccionPlan(`prop:${plan.active_proposal.id}`);
    try {
      await socialPlansService.decideProposal(plan.code, plan.active_proposal.id, {
        decision,
        expected_revision: plan.revision
      });
      await recargarPlan(plan.code);
      setAvisoPlanes(
        decision === 'accept'
          ? 'Propuesta aplicada al itinerario y notificada a los invitados.'
          : 'Propuesta rechazada.'
      );
      setTimeout(() => setAvisoPlanes(''), 4000);
    } catch (err) {
      if (err?.status === 409) {
        await recargarPlan(plan.code).catch(() => {});
        setErrorPlanes(
          'Conflicto de versión (HTTP 409): el plan cambió mientras revisabas. Recargamos la última versión.'
        );
      } else {
        setErrorPlanes(err?.message || 'No se pudo procesar la decisión sobre la propuesta.');
      }
    } finally {
      setEnviandoAccionPlan('');
    }
  };

  const handleVerDetalleEvento = async (evt) => {
    setEventoDetalleModal(evt);
    setCargandoDetalleEvt(true);
    try {
      const fresh = await eventsService.getEventById(evt.id);
      if (fresh) setEventoDetalleModal(fresh);
    } catch {
      // mantener datos ya cargados si falla la consulta individual
    } finally {
      setCargandoDetalleEvt(false);
    }
  };

  const handleExportarAgendaIcs = async () => {
    setExportandoIcs('all');
    setErrorEventos('');
    try {
      await eventsService.downloadAllEventsIcs();
    } catch (err) {
      setErrorEventos(err?.message || 'No se pudo descargar la agenda .ics.');
    } finally {
      setExportandoIcs('');
    }
  };

  const handleExportarEventoIcs = async (evtId) => {
    setExportandoIcs(evtId);
    setErrorEventos('');
    try {
      await eventsService.downloadEventIcs(evtId);
    } catch (err) {
      setErrorEventos(err?.message || 'No se pudo descargar el archivo .ics del evento.');
    } finally {
      setExportandoIcs('');
    }
  };

  const copiarAlPortapapeles = (texto, etiqueta) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(texto).then(() => {
        setAvisoPlanes(`${etiqueta} copiado al portapapeles.`);
        setTimeout(() => setAvisoPlanes(''), 3000);
      }).catch(() => {});
    }
  };

  const cardSurface = esClaro
    ? 'bg-white border-slate-200'
    : esMorado
    ? 'bg-[#180A14] border-[#F27B91]/25'
    : 'bg-[#111827] border-white/10';

  return (
    <PageWrapper className="space-y-8">
      {/* Encabezado y Buscador de Código Compartido */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-current/10">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#501228] text-white border border-[#F27B91]/30 mb-2">
            <Users className="w-3.5 h-3.5 text-[#F27B91]" />
            <span>{t('planes.tag')} · Tiempo Real SSE</span>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight">
            {t('planes.titulo')}
          </h1>
          <p className="text-sm opacity-75 mt-1 font-sans">
            Crea itinerarios grupales en el servidor, comparte tu código, vota paradas en vivo y sincroniza eventos reales del GAM.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <form onSubmit={handleAbrirPorCodigo} className="flex items-center gap-1.5">
            <div className="relative flex-1 sm:w-52">
              <Search className="w-3.5 h-3.5 opacity-50 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={codigoBuscar}
                onChange={(e) => setCodigoBuscar(e.target.value)}
                placeholder="Código (ej. PLAN-CR-...)"
                aria-label="Abrir plan por código"
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-current/20 bg-transparent text-xs outline-none focus:border-[#F27B91]"
              />
            </div>
            <button
              type="submit"
              disabled={buscandoPlan || !codigoBuscar.trim()}
              className="px-3.5 py-2 rounded-xl text-xs font-bold border border-current/20 hover:border-[#F27B91] disabled:opacity-40 transition-colors"
            >
              {buscandoPlan ? 'Buscando...' : 'Abrir código'}
            </button>
          </form>

          <button
            type="button"
            onClick={() => {
              setErrorCrearPlan('');
              setModalNuevoPlan(true);
            }}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-[#501228] text-white hover:bg-[#6E1E3A] border border-[#F27B91]/30 transition-all shadow-md active:scale-95"
          >
            <Plus className="w-4 h-4 text-[#F27B91]" />
            <span>{t('planes.crearNuevo')}</span>
          </button>
        </div>
      </div>

      {/* Avisos y Errores Globales de Planes */}
      {eventoEnVivo && (
        <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/35 text-emerald-500 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2">
          <Radio className="w-4 h-4 animate-pulse shrink-0" />
          <span>Actualización en vivo ({codigoActivo}): {eventoEnVivo}</span>
        </div>
      )}

      {avisoPlanes && (
        <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{avisoPlanes}</span>
        </div>
      )}

      {errorPlanes && (
        <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/35 text-rose-500 dark:text-rose-300 text-xs font-semibold flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorPlanes}</span>
          </span>
          <button type="button" onClick={() => setErrorPlanes('')} className="p-1 opacity-70 hover:opacity-100">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Lista de Planes Colaborativos Sincronizados */}
      <div className="space-y-6">
        {cargandoPlanes ? (
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div key={i} className="h-44 rounded-3xl border border-current/10 animate-pulse bg-current/5" />
            ))}
          </div>
        ) : planes.length === 0 ? (
          <div className="p-10 text-center rounded-3xl border border-current/10 space-y-4">
            <Calendar className="w-12 h-12 opacity-30 mx-auto" />
            <h3 className="font-serif font-bold text-lg">Aún no tienes planes grupales abiertos</h3>
            <p className="text-xs opacity-70 max-w-md mx-auto leading-relaxed">
              Crea tu primer plan colaborativo en el servidor o ingresa el código compartido por un amigo para votar las paradas en vivo.
            </p>
            <button
              type="button"
              onClick={() => setModalNuevoPlan(true)}
              className="px-5 py-2.5 rounded-xl text-xs font-bold bg-[#501228] text-white"
            >
              {t('planes.crearPrimero')}
            </button>
          </div>
        ) : (
          planes.map((plan) => {
            const esActivoStream = codigoActivo === plan.code;
            const guestToken = tokensInvitado[plan.code] || socialPlansService.getPlanGuestToken(plan.code);
            const puedeEditar = Boolean(plan.user_permissions?.can_edit);
            const puedeConfirmar = Boolean(plan.user_permissions?.can_confirm);
            const enlaceCompartible =
              typeof window !== 'undefined'
                ? `${window.location.origin}/#/usuario?tab=planes&code=${encodeURIComponent(plan.code)}`
                : plan.code;
            const draftGuest = guestForms[plan.code] || {
              name: usuario?.nombre || '',
              email: usuario?.correo || '',
              phone: ''
            };

            return (
              <div
                key={plan.id || plan.code}
                className={`p-6 sm:p-8 rounded-3xl border shadow-sm space-y-6 transition-all ${cardSurface} ${
                  esActivoStream ? 'ring-1 ring-[#F27B91]/40' : ''
                }`}
              >
                {/* Cabecera del Plan */}
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-4 border-b border-current/10">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-[#501228] text-white border border-[#F27B91]/40">
                        {plan.code}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                          plan.status === 'confirmed'
                            ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/35'
                            : 'bg-amber-500/15 text-amber-500 border-amber-500/35'
                        }`}
                      >
                        {plan.status === 'confirmed' ? 'Confirmado' : 'En votación'} &bull; rev. {plan.revision || 1}
                      </span>
                      {esActivoStream ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/30">
                          <Radio className="w-3 h-3 animate-pulse" />
                          <span>{estadoStream === 'connected' ? 'Stream en vivo' : 'Conectando SSE...'}</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setCodigoActivo(plan.code)}
                          className="text-[11px] font-semibold text-[#F27B91] hover:underline"
                        >
                          Activar actualizaciones en vivo
                        </button>
                      )}
                    </div>

                    {editandoCodigo === plan.code ? (
                      <form onSubmit={(e) => handleGuardarEdicionPlan(plan.code, e)} className="flex flex-wrap items-center gap-2 pt-1">
                        <input
                          type="text"
                          value={editTitulo}
                          onChange={(e) => setEditTitulo(e.target.value)}
                          required
                          className="px-3 py-1.5 rounded-xl border border-current/25 bg-transparent text-sm font-semibold"
                        />
                        <input
                          type="number"
                          value={editPresupuesto}
                          onChange={(e) => setEditPresupuesto(e.target.value)}
                          placeholder="Presupuesto CRC"
                          className="w-32 px-3 py-1.5 rounded-xl border border-current/25 bg-transparent text-xs"
                        />
                        <button
                          type="submit"
                          disabled={enviandoAccionPlan === `edit:${plan.code}`}
                          className="px-3 py-1.5 rounded-xl bg-[#501228] text-white text-xs font-bold"
                        >
                          Guardar
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditandoCodigo(null)}
                          className="px-2 py-1.5 text-xs opacity-70"
                        >
                          Cancelar
                        </button>
                      </form>
                    ) : (
                      <>
                        <h2 className="font-serif font-bold text-xl sm:text-2xl tracking-tight">
                          {plan.title}
                        </h2>
                        <p className="text-xs opacity-75">
                          Presupuesto grupal estimado:{' '}
                          <strong className="font-mono">₡{Number(plan.budget_crc || 0).toLocaleString('es-CR')}</strong>
                        </p>
                      </>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 self-start">
                    <button
                      type="button"
                      onClick={() => copiarAlPortapapeles(plan.code, 'Código')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-current/20 text-xs font-semibold hover:border-[#F27B91]"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copiar código</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => copiarAlPortapapeles(enlaceCompartible, 'Enlace compartible')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-current/20 text-xs font-semibold hover:border-[#F27B91]"
                    >
                      <Share2 className="w-3.5 h-3.5 text-[#F27B91]" />
                      <span>Copiar enlace</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => recargarPlan(plan.code)}
                      title="Sincronizar ahora"
                      className="p-2 rounded-xl border border-current/20 hover:border-[#F27B91]"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                    {puedeEditar && editandoCodigo !== plan.code && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditandoCodigo(plan.code);
                          setEditTitulo(plan.title);
                          setEditPresupuesto(String(plan.budget_crc || 0));
                        }}
                        title="Editar plan"
                        className="p-2 rounded-xl border border-current/20 hover:border-[#F27B91]"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        socialPlansService.forgetPlanCode(plan.code);
                        setPlanes((prev) => prev.filter((p) => p.code !== plan.code));
                        if (codigoActivo === plan.code) setCodigoActivo('');
                      }}
                      title="Quitar de mi vista"
                      className="p-2 rounded-xl text-rose-400 hover:bg-rose-500/10"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Propuesta Activa / Plan B para Aprobar o Rechazar */}
                {plan.active_proposal && (
                  <div className="p-4 rounded-2xl border border-amber-500/40 bg-amber-500/10 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-start gap-2">
                        <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                        <div className="text-xs space-y-0.5">
                          <span className="font-bold text-amber-500 uppercase tracking-wider text-[10px] block">
                            Propuesta de Plan B Climático / Cambio pendiente
                          </span>
                          <p className="font-semibold">{plan.active_proposal.reason || 'Ajuste sugerido para el itinerario'}</p>
                        </div>
                      </div>

                      {puedeEditar && (
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={enviandoAccionPlan === `prop:${plan.active_proposal.id}`}
                            onClick={() => handleDecidirPropuesta(plan, 'accept')}
                            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Aceptar cambio</span>
                          </button>
                          <button
                            type="button"
                            disabled={enviandoAccionPlan === `prop:${plan.active_proposal.id}`}
                            onClick={() => handleDecidirPropuesta(plan, 'reject')}
                            className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Rechazar</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Opciones de Itinerario y Votación en Vivo */}
                <div className="space-y-3">
                  <span className="text-xs font-bold uppercase tracking-wider opacity-60 block">
                    Opciones de Itinerario ({plan.options?.length || 0})
                  </span>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {(plan.options || []).map((opt) => {
                      const esElegida = plan.selected_option_id === opt.id;
                      const tally = opt.tally || { prefer: 0, can: 0, cannot: 0 };

                      return (
                        <div
                          key={opt.id}
                          className={`p-4 rounded-2xl border space-y-3 flex flex-col justify-between ${
                            esElegida
                              ? 'border-emerald-500 bg-emerald-500/5'
                              : 'border-current/15 bg-current/[0.02]'
                          }`}
                        >
                          <div className="space-y-2.5">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <h3 className="font-serif font-bold text-base flex items-center gap-2">
                                  <span>{opt.title}</span>
                                  {esElegida && (
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-500">
                                      Elegida ✓
                                    </span>
                                  )}
                                </h3>
                                <span className="text-[11px] opacity-65 font-mono">
                                  Costo est.: ₡{Number(opt.estimated_cost_crc || 0).toLocaleString('es-CR')}
                                </span>
                              </div>

                              <div className="flex items-center gap-1.5 text-[11px] font-mono">
                                <span className="px-2 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-500 font-bold" title="Prefiero">
                                  ★ {tally.prefer}
                                </span>
                                <span className="px-2 py-0.5 rounded-lg bg-sky-500/15 text-sky-400 font-bold" title="Puedo">
                                  ✓ {tally.can}
                                </span>
                                <span className="px-2 py-0.5 rounded-lg bg-rose-500/15 text-rose-400 font-bold" title="No puedo">
                                  ✕ {tally.cannot}
                                </span>
                              </div>
                            </div>

                            {/* Paradas de esta opción */}
                            <div className="space-y-2">
                              {(opt.stops || []).map((stp, sIdx) => (
                                <div
                                  key={stp.id || sIdx}
                                  className="p-2.5 rounded-xl bg-current/5 border border-current/10 text-xs flex items-start justify-between gap-2"
                                >
                                  <div className="space-y-0.5 min-w-0">
                                    <span className="font-bold block truncate">
                                      {sIdx + 1}. {stp.place_name || stp.confirmed_snapshot?.place_name || stp.place_id}
                                    </span>
                                    {(stp.place_address || stp.confirmed_snapshot?.place_address) && (
                                      <span className="text-[11px] opacity-70 flex items-center gap-1 truncate">
                                        <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                                        {stp.place_address || stp.confirmed_snapshot?.place_address}
                                      </span>
                                    )}
                                    {stp.event_title && (
                                      <span className="text-[11px] text-[#F27B91] block">
                                        Evento: {stp.event_title} ({stp.event_status || 'published'})
                                      </span>
                                    )}
                                  </div>
                                  <span className="text-[10px] font-mono opacity-75 shrink-0">
                                    {formatearFechaHora(stp.start_time)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Acciones de Voto y Confirmación */}
                          <div className="pt-2 border-t border-current/10 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-1">
                              {[
                                { id: 'prefer', label: 'Prefiero', cls: 'hover:bg-emerald-500/15 hover:text-emerald-500' },
                                { id: 'can', label: 'Puedo', cls: 'hover:bg-sky-500/15 hover:text-sky-400' },
                                { id: 'cannot', label: 'No puedo', cls: 'hover:bg-rose-500/15 hover:text-rose-400' }
                              ].map((v) => (
                                <button
                                  key={v.id}
                                  type="button"
                                  disabled={enviandoAccionPlan === `vote:${opt.id}`}
                                  onClick={() => handleVotar(plan.code, opt.id, v.id)}
                                  className={`px-2.5 py-1 rounded-lg border border-current/15 text-[11px] font-semibold transition-colors inline-flex items-center gap-1 ${v.cls}`}
                                >
                                  <ThumbsUp className="w-3 h-3" />
                                  <span>{v.label}</span>
                                </button>
                              ))}
                            </div>

                            {puedeConfirmar && !esElegida && (
                              <button
                                type="button"
                                disabled={enviandoAccionPlan === `confirm:${opt.id}`}
                                onClick={() => handleConfirmarOpcion(plan.code, opt.id)}
                                className="px-3 py-1.5 rounded-xl bg-[#501228] hover:bg-[#6E1E3A] text-white text-[11px] font-bold"
                              >
                                {enviandoAccionPlan === `confirm:${opt.id}` ? 'Confirmando...' : 'Confirmar opción'}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Sección de Invitados y Registro en el Plan */}
                <div className="p-4 rounded-2xl bg-current/[0.03] border border-current/10 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-[#F27B91]" />
                      <span>Invitados confirmados ({plan.guests?.length || 0})</span>
                    </span>
                    {guestToken && (
                      <span className="text-[11px] text-emerald-500 font-semibold">
                        ✓ Estás unido como invitado en este plan (listo para votar)
                      </span>
                    )}
                  </div>

                  {plan.guests && plan.guests.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {plan.guests.map((g) => (
                        <span
                          key={g.id}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-medium border ${
                            g.attendance_status === 'needs_reconfirmation'
                              ? 'border-amber-500/40 bg-amber-500/10 text-amber-500'
                              : 'border-current/15 bg-current/5'
                          }`}
                        >
                          {g.name}
                          {g.attendance_status === 'needs_reconfirmation' ? ' (reconfirmar)' : ' ✓'}
                        </span>
                      ))}
                    </div>
                  )}

                  {!guestToken && (
                    <form
                      onSubmit={(e) => handleUnirseComoInvitado(plan.code, e)}
                      className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-1 text-xs"
                    >
                      <input
                        type="text"
                        required
                        value={draftGuest.name}
                        onChange={(e) =>
                          setGuestForms((prev) => ({
                            ...prev,
                            [plan.code]: { ...draftGuest, name: e.target.value }
                          }))
                        }
                        placeholder="Tu nombre"
                        className="px-3 py-2 rounded-xl border border-current/20 bg-transparent outline-none"
                      />
                      <input
                        type="email"
                        value={draftGuest.email}
                        onChange={(e) =>
                          setGuestForms((prev) => ({
                            ...prev,
                            [plan.code]: { ...draftGuest, email: e.target.value }
                          }))
                        }
                        placeholder="Correo (opcional)"
                        className="px-3 py-2 rounded-xl border border-current/20 bg-transparent outline-none"
                      />
                      <input
                        type="text"
                        value={draftGuest.phone}
                        onChange={(e) =>
                          setGuestForms((prev) => ({
                            ...prev,
                            [plan.code]: { ...draftGuest, phone: e.target.value }
                          }))
                        }
                        placeholder="Teléfono (opcional)"
                        className="px-3 py-2 rounded-xl border border-current/20 bg-transparent outline-none"
                      />
                      <button
                        type="submit"
                        disabled={enviandoAccionPlan === `guest:${plan.code}`}
                        className="px-4 py-2 rounded-xl bg-[#501228] hover:bg-[#6E1E3A] text-white font-bold"
                      >
                        {enviandoAccionPlan === `guest:${plan.code}` ? 'Uniendo...' : 'Unirme para votar'}
                      </button>
                    </form>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* ============================================================
          AGENDA DE EVENTOS REALES DEL BACKEND (/api/events + .ICS)
          ============================================================ */}
      <div className="space-y-4 pt-6 border-t border-current/10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#F27B91] uppercase tracking-wider mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t('planes.eventosTag')}</span>
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight">
              {t('planes.eventosTitulo')}
            </h2>
            <p className="text-xs opacity-70">
              {t('planes.eventosSub')} (Sincronizado en vivo con <code>/api/events</code>).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1.5 rounded-full text-xs font-bold bg-[#501228] text-white border border-[#F27B91]/35">
              {t('planes.eventosAgendados', { n: eventosAgendados.length })}
            </span>
            <button
              type="button"
              onClick={handleExportarAgendaIcs}
              disabled={exportandoIcs === 'all'}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold border border-current/20 hover:border-[#F27B91] transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-[#F27B91]" />
              <span>{exportandoIcs === 'all' ? 'Exportando...' : 'Exportar agenda (.ics)'}</span>
            </button>
            <button
              type="button"
              onClick={cargarEventosReales}
              disabled={cargandoEventos}
              title="Actualizar eventos"
              className="p-2 rounded-xl border border-current/20 hover:border-[#F27B91]"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${cargandoEventos ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Filtros de Estado y Categoría */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {[
            { id: 'todos', label: 'Todos' },
            { id: 'published', label: 'Publicados' },
            { id: 'rescheduled', label: 'Reprogramados' },
            { id: 'cancelled', label: 'Cancelados' }
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFiltroEstadoEvt(f.id)}
              className={`px-3 py-1 rounded-full font-semibold border transition-all ${
                filtroEstadoEvt === f.id
                  ? 'bg-[#501228] text-white border-[#F27B91]/40'
                  : 'border-current/15 opacity-75 hover:opacity-100'
              }`}
            >
              {f.label}
            </button>
          ))}

          {categoriasEventos.length > 0 && (
            <select
              value={filtroCategoriaEvt}
              onChange={(e) => setFiltroCategoriaEvt(e.target.value)}
              aria-label="Filtrar eventos por categoría"
              className="px-3 py-1 rounded-full border border-current/20 bg-transparent text-xs outline-none"
            >
              <option value="todas">Todas las categorías</option>
              {categoriasEventos.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          )}
        </div>

        {errorEventos && (
          <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/35 text-rose-500 dark:text-rose-300 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorEventos}</span>
          </div>
        )}

        {cargandoEventos ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-64 rounded-3xl border border-current/10 animate-pulse bg-current/5" />
            ))}
          </div>
        ) : eventosFiltrados.length === 0 ? (
          <div className="p-8 rounded-3xl border border-current/10 text-center text-xs opacity-70">
            No hay eventos que coincidan con el filtro seleccionado en el catálogo del servidor.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {eventosFiltrados.map((evt) => {
              const agendado = eventosAgendados.includes(evt.id);
              const badgeEstado = etiquetaEstadoEvento(evt.status);
              const cancelado = String(evt.status || '').toLowerCase() === 'cancelled';

              return (
                <div
                  key={evt.id}
                  className={`p-5 rounded-3xl border shadow-sm flex flex-col justify-between gap-4 transition-all ${
                    cancelado
                      ? 'opacity-75 border-rose-500/35 bg-rose-500/5'
                      : agendado
                      ? 'border-[#F27B91] bg-[#501228]/15 shadow-md'
                      : cardSurface
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#501228] text-[#F27B91] border border-[#F27B91]/30 uppercase">
                        {evt.category || 'Comunidad'}
                      </span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${badgeEstado.clase}`}>
                        {badgeEstado.texto}
                      </span>
                    </div>

                    <h3 className="font-serif font-bold text-lg leading-snug">{evt.title}</h3>

                    <p className="text-xs opacity-80 leading-relaxed line-clamp-3">
                      {evt.description || 'Evento comunitario del ecosistema Synodos Costa Rica.'}
                    </p>

                    <div className="pt-1 space-y-1 text-[11px] opacity-80">
                      <div className="flex items-center gap-1.5 font-semibold text-[#F27B91]">
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        <span>{formatearFechaHora(evt.start_time)}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                        <span className="truncate">
                          {evt.place_name || evt.place_address || 'Gran Área Metropolitana, CR'}
                        </span>
                      </div>
                      {(evt.is_indoor || evt.weather_sensitive) && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {evt.is_indoor ? (
                            <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-500 text-[10px] font-semibold">
                              Bajo techo
                            </span>
                          ) : null}
                          {evt.weather_sensitive ? (
                            <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-500 text-[10px] font-semibold">
                              Sensible al clima
                            </span>
                          ) : null}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-current/10 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={cancelado}
                      onClick={() => setEventosAgendados(alternarEventoAgendado(evt.id))}
                      className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
                        agendado
                          ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                          : 'bg-[#501228] text-white hover:bg-[#6E1E3A] border border-[#F27B91]/35'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{cancelado ? 'Cancelado' : agendado ? t('planes.agendadoLista') : t('planes.agendarEvento')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleVerDetalleEvento(evt)}
                      title="Ver detalle en vivo"
                      className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl text-xs font-semibold border border-current/20 hover:border-[#F27B91]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      disabled={exportandoIcs === evt.id}
                      onClick={() => handleExportarEventoIcs(evt.id)}
                      title={t('mascotaPage.descargarIcs')}
                      className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold border border-current/20 hover:border-[#F27B91] transition-colors"
                    >
                      <CalendarPlus className="w-3.5 h-3.5 text-[#F27B91]" />
                      <span>.ics</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal Crear Plan Colaborativo (POST /api/social/plans) */}
      {modalNuevoPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in">
          <div
            className={`w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 sm:p-8 rounded-3xl border shadow-2xl space-y-5 ${
              esClaro ? 'bg-white border-slate-200 text-slate-800' : 'bg-[#180A14] border-[#F27B91]/30 text-white'
            }`}
          >
            <div className="flex items-center justify-between pb-3 border-b border-current/10">
              <h3 className="font-serif font-bold text-xl">{t('planes.modalTitulo')}</h3>
              <button
                type="button"
                onClick={() => setModalNuevoPlan(false)}
                aria-label={t('planes.cerrarModalAria')}
                className="p-1 rounded-lg opacity-60 hover:opacity-100"
              >
                &times;
              </button>
            </div>

            {errorCrearPlan && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-400 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{errorCrearPlan}</span>
              </div>
            )}

            <form onSubmit={handleCrearPlan} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-semibold opacity-75 block">{t('planes.lblTituloPlan')}</label>
                <input
                  type="text"
                  required
                  value={nuevoTitulo}
                  onChange={(e) => setNuevoTitulo(e.target.value)}
                  placeholder={t('planes.phTituloPlan')}
                  className="w-full p-2.5 rounded-xl border border-current/20 bg-transparent text-sm outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold opacity-75 block">Fecha de la salida</label>
                  <input
                    type="date"
                    required
                    value={fechaPlan}
                    onChange={(e) => setFechaPlan(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-current/20 bg-transparent text-xs outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold opacity-75 block">Presupuesto total (CRC ₡)</label>
                  <input
                    type="number"
                    min="0"
                    value={presupuestoCrc}
                    onChange={(e) => setPresupuestoCrc(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-current/20 bg-transparent text-xs outline-none"
                  />
                </div>
              </div>

              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between">
                  <label className="font-bold uppercase tracking-wider opacity-75">
                    Opciones de Itinerario para Votar ({opcionesDraft.length})
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setOpcionesDraft((prev) => [
                        ...prev,
                        {
                          title: `Opción ${prev.length + 1}`,
                          estimated_cost_crc: presupuestoCrc || '15000',
                          place_id: lugaresDb[prev.length]?.id || lugaresDb[0]?.id || '',
                          start_hhmm: '14:00',
                          end_hhmm: '16:00'
                        }
                      ])
                    }
                    className="text-[11px] font-bold text-[#F27B91] hover:underline flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Agregar otra opción</span>
                  </button>
                </div>

                {opcionesDraft.map((opt, idx) => (
                  <div key={idx} className="p-3.5 rounded-2xl border border-current/15 bg-current/5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        required
                        value={opt.title}
                        onChange={(e) =>
                          setOpcionesDraft((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, title: e.target.value } : item))
                          )
                        }
                        placeholder={`Nombre opción ${idx + 1}`}
                        className="flex-1 p-2 rounded-xl border border-current/20 bg-transparent font-semibold outline-none"
                      />
                      {opcionesDraft.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setOpcionesDraft((prev) => prev.filter((_, i) => i !== idx))}
                          className="p-1.5 text-rose-400 hover:bg-rose-500/10 rounded-lg"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <select
                        value={opt.place_id}
                        required
                        disabled={cargandoDb && lugaresDb.length === 0}
                        onChange={(e) =>
                          setOpcionesDraft((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, place_id: e.target.value } : item))
                          )
                        }
                        className="p-2 rounded-xl border border-current/20 bg-transparent outline-none"
                      >
                        {lugaresDb.length === 0 ? (
                          <option value="">Cargando lugares reales del catálogo...</option>
                        ) : (
                          lugaresDb.slice(0, 80).map((l) => (
                            <option key={l.id} value={l.id} className="text-slate-900">
                              {l.nombre} ({l.zona})
                            </option>
                          ))
                        )}
                      </select>

                      <div className="flex items-center gap-1.5">
                        <input
                          type="time"
                          value={opt.start_hhmm}
                          onChange={(e) =>
                            setOpcionesDraft((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, start_hhmm: e.target.value } : item))
                            )
                          }
                          className="flex-1 p-2 rounded-xl border border-current/20 bg-transparent outline-none"
                        />
                        <span>-</span>
                        <input
                          type="time"
                          value={opt.end_hhmm}
                          onChange={(e) =>
                            setOpcionesDraft((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, end_hhmm: e.target.value } : item))
                            )
                          }
                          className="flex-1 p-2 rounded-xl border border-current/20 bg-transparent outline-none"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-current/10 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalNuevoPlan(false)}
                  className="px-4 py-2 rounded-xl opacity-70 hover:opacity-100"
                >
                  {t('comun.cancelar')}
                </button>
                <button
                  type="submit"
                  disabled={creandoPlan}
                  className="px-5 py-2 rounded-xl font-bold bg-[#501228] text-white hover:bg-[#6E1E3A] border border-[#F27B91]/40 disabled:opacity-50"
                >
                  {creandoPlan ? 'Creando en servidor...' : t('planes.guardarItinerario')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Detalle de Evento en Vivo (GET /api/events/:id) */}
      {eventoDetalleModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEventoDetalleModal(null);
          }}
        >
          <div
            className={`w-full max-w-lg p-6 rounded-3xl border shadow-2xl space-y-4 ${
              esClaro ? 'bg-white border-slate-200 text-slate-800' : 'bg-[#180A14] border-[#F27B91]/30 text-white'
            }`}
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-current/10">
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#F27B91]">
                  {eventoDetalleModal.category || 'Evento GAM'} {cargandoDetalleEvt ? '· Actualizando...' : ''}
                </span>
                <h3 className="font-serif font-bold text-xl">{eventoDetalleModal.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setEventoDetalleModal(null)}
                className="p-1.5 rounded-xl border border-current/15 hover:bg-current/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${etiquetaEstadoEvento(eventoDetalleModal.status).clase}`}>
                  Estado: {etiquetaEstadoEvento(eventoDetalleModal.status).texto}
                </span>
                <span className="font-mono text-[11px] opacity-60">ID: {eventoDetalleModal.id}</span>
              </div>
              <p className="opacity-85 leading-relaxed">{eventoDetalleModal.description}</p>
              <div className="p-3 rounded-2xl bg-current/5 border border-current/10 space-y-1">
                <p className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#F27B91]" />
                  <span>Inicio: {formatearFechaHora(eventoDetalleModal.start_time)}</span>
                </p>
                <p className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 opacity-60" />
                  <span>Fin: {formatearFechaHora(eventoDetalleModal.end_time)}</span>
                </p>
                <p className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-rose-500" />
                  <span>
                    {eventoDetalleModal.place_name || 'Ubicación GAM'}
                    {eventoDetalleModal.place_address ? ` · ${eventoDetalleModal.place_address}` : ''}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => handleExportarEventoIcs(eventoDetalleModal.id)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#501228] text-white"
              >
                <CalendarPlus className="w-4 h-4 text-[#F27B91]" />
                <span>Descargar .ics</span>
              </button>
              <button
                type="button"
                onClick={() => setEventoDetalleModal(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold border border-current/20"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </PageWrapper>
  );
}
export default MisPlanesPage;
