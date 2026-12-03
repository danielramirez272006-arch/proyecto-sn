import React, { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence, useScroll, useSpring, useReducedMotion } from 'motion/react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronUp, Compass, Sparkles, Gamepad2, X } from 'lucide-react';
import { ArgosAvatar } from './avatares/ArgosAvatar';
import { useTema } from '../context/TemaContext';

const SECCIONES_INICIO = [
  { id: 'descubrimiento', selector: 'main section:nth-of-type(1)', label: 'Descubrimiento & Buscador' },
  { id: 'telemetria', selector: '#telemetria', label: 'Telemetría Urbana GAM' },
  { id: 'ruleta-videos', selector: '.ruleta-videos-section', label: 'Ruleta de Videos' },
  { id: 'terrazas', selector: '#terrazas', label: 'Terrazas Verificadas' },
  { id: 'copiloto', selector: '#copiloto', label: 'Copiloto Argos IA' }
];

const MENSAJES_POR_RUTA = {
  '/': '¡Hola! Soy ARGOS ✨ Puedo guiarte por terrazas pet-friendly, revisar el clima podal o jugar contigo.',
  '/mapa': '¡Antenas activas! 🐾 Explora el Mapa GAM para ver zonas verdes, sombra y locales verificados.',
  '/terrazas': 'Revisa el nivel de decibelios y cupos antes de salir con tu peludo ☕🐶',
  '/nosotros': 'Aquí puedes conocer al equipo creador de Synodos y ver mi hoja oficial de diseño 💙',
  '/acceso': 'Inicia sesión para sincronizar tus planes grupales, favoritos y el pasaporte de tu mascota.'
};

/**
 * Dock flotante compacto y adaptable a los 3 temas:
 * - Barra superior de progreso GPU.
 * - Cápsula unificada (Índice % + ARGOS + Volver arriba) sin solaparse ni tapar botones críticos.
 * - Oculta automáticamente el avatar flotante en /copiloto y /minijuego donde ARGOS ya es protagonista.
 */
export function ScrollCompanion() {
  const prefersReducedMotion = useReducedMotion();
  const { esClaro, esMorado } = useTema();
  const location = useLocation();
  const esHome = location.pathname === '/';
  const ocultarArgosFlotante =
    location.pathname === '/copiloto' || location.pathname === '/minijuego';

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 28,
    restDelta: 0.001
  });

  const [porcentaje, setPorcentaje] = useState(0);
  const [visible, setVisible] = useState(false);
  const [menuSeccionesAbierto, setMenuSeccionesAbierto] = useState(false);
  const [burbujaArgosAbierta, setBurbujaArgosAbierta] = useState(false);
  const [moodArgos, setMoodArgos] = useState('feliz');
  const [hoverArgos, setHoverArgos] = useState(false);

  useEffect(() => {
    setBurbujaArgosAbierta(false);
    setMenuSeccionesAbierto(false);
  }, [location.pathname]);

  useEffect(() => {
    let rafId = null;

    const actualizarScroll = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight =
        document.documentElement.scrollHeight - document.documentElement.clientHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.round((scrollTop / docHeight) * 100)) : 0;

      setPorcentaje(pct);
      setVisible(scrollTop > 260);
      rafId = null;
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(actualizarScroll);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    actualizarScroll();
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [location.pathname]);

  const irArriba = useCallback(() => {
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? 'auto' : 'smooth'
    });
    setMenuSeccionesAbierto(false);
  }, [prefersReducedMotion]);

  const irASeccion = useCallback(
    (sec, idx) => {
      const el =
        document.getElementById(sec.id) ||
        (sec.selector ? document.querySelector(sec.selector) : null) ||
        document.querySelectorAll('main section')[idx];

      if (el) {
        el.scrollIntoView({
          behavior: prefersReducedMotion ? 'auto' : 'smooth',
          block: 'start'
        });
      }
      setMenuSeccionesAbierto(false);
    },
    [prefersReducedMotion]
  );

  const consejoActual =
    MENSAJES_POR_RUTA[location.pathname] ||
    '¡Hola! Soy ARGOS, tu compañero en Synodos Pet OS ✨';

  const superficiePopover = esClaro
    ? 'bg-white/95 border-slate-200/90 text-slate-800 shadow-xl'
    : esMorado
      ? 'bg-[#1A0B14]/95 border-[#F27B91]/35 text-[#FDF2F6] shadow-2xl'
      : 'bg-[#0D1626]/95 border-cyan-400/35 text-slate-100 shadow-2xl';

  const superficieCapsula = esClaro
    ? 'bg-white/92 border-slate-200/90 text-slate-800 shadow-lg'
    : esMorado
      ? 'bg-[#1A0B14]/92 border-[#F27B91]/30 text-[#FDF2F6] shadow-xl'
      : 'bg-[#0F172A]/92 border-slate-700/80 text-slate-100 shadow-xl';

  const acentoIcono = esClaro ? 'text-[#501228]' : esMorado ? 'text-[#F27B91]' : 'text-cyan-400';

  if (ocultarArgosFlotante && !visible) {
    return (
      <motion.div
        aria-hidden="true"
        style={{
          scaleX: prefersReducedMotion ? scrollYProgress : scaleX,
          transformOrigin: '0%'
        }}
        className="fixed top-0 left-0 right-0 h-[3px] z-[9999] pointer-events-none bg-gradient-to-r from-[#501228] via-[#22D3EE] to-[#F27B91]"
      />
    );
  }

  return (
    <>
      {/* 1. Barra Superior de Progreso de Lectura/Scroll */}
      <motion.div
        aria-hidden="true"
        style={{
          scaleX: prefersReducedMotion ? scrollYProgress : scaleX,
          transformOrigin: '0%'
        }}
        className="fixed top-0 left-0 right-0 h-[3px] z-[9999] pointer-events-none bg-gradient-to-r from-[#501228] via-[#22D3EE] to-[#F27B91]"
      />

      {/* 2. Dock Flotante Unificado (alineado limpiamente sobre la píldora de Accesibilidad) */}
      <div className="fixed bottom-[4.35rem] right-4 z-[9980] flex flex-col items-end gap-2">
        {/* Burbuja interactiva de ARGOS adaptada al tema activo */}
        <AnimatePresence>
          {!ocultarArgosFlotante && burbujaArgosAbierta && (
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className={`w-[264px] p-3.5 rounded-2xl backdrop-blur-xl border space-y-2.5 text-left ${superficiePopover}`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-[#071927] border border-cyan-400/40 flex items-center justify-center shrink-0">
                    <ArgosAvatar mood={moodArgos} className="w-7 h-7" size={28} conFondo={false} />
                  </div>
                  <div>
                    <p className="text-xs font-bold leading-none">ARGOS</p>
                    <span className="text-[10px] opacity-70">Tu compañero en Synodos</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setBurbujaArgosAbierta(false)}
                  aria-label="Cerrar globo de Argos"
                  className="p-1 rounded-lg hover:bg-current/10 opacity-70 hover:opacity-100 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <p className="text-xs opacity-90 leading-relaxed">{consejoActual}</p>

              {/* Selector de expresiones de Argos */}
              <div className="grid grid-cols-4 gap-1 pt-0.5">
                {[
                  { id: 'feliz', lbl: '😊 Feliz' },
                  { id: 'emocionado', lbl: '🤩 Fan' },
                  { id: 'curioso', lbl: '🤔 Idea' },
                  { id: 'dormilon', lbl: '😴 Paz' }
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMoodArgos(m.id)}
                    className={`px-1.5 py-1 rounded-lg text-[10px] font-semibold transition-colors cursor-pointer text-center ${
                      moodArgos === m.id
                        ? 'bg-[#501228] text-white'
                        : 'bg-current/5 hover:bg-current/10 opacity-80'
                    }`}
                  >
                    {m.lbl}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-current/10">
                <Link
                  to="/copiloto"
                  onClick={() => setBurbujaArgosAbierta(false)}
                  className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl bg-[#501228] hover:bg-[#6E1E3A] text-white text-[11px] font-bold transition-colors"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Copiloto</span>
                </Link>
                <Link
                  to="/minijuego"
                  onClick={() => setBurbujaArgosAbierta(false)}
                  className={`inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl border text-[11px] font-bold transition-colors ${
                    esClaro
                      ? 'bg-cyan-50 hover:bg-cyan-100 text-cyan-900 border-cyan-300'
                      : 'bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-100 border-cyan-400/35'
                  }`}
                >
                  <Gamepad2 className="w-3 h-3" />
                  <span>Jugar</span>
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Menú desplegable de salto rápido entre secciones adaptado al tema */}
        <AnimatePresence>
          {visible && esHome && menuSeccionesAbierto && (
            <motion.nav
              aria-label="Salto rápido de secciones"
              initial={{ opacity: 0, y: 8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className={`p-2 rounded-2xl backdrop-blur-xl border w-max max-w-[230px] space-y-0.5 text-left ${superficiePopover}`}
            >
              <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider flex items-center justify-between gap-4 border-b border-current/10">
                <span className={acentoIcono}>Ir a sección</span>
                <span className="tabular-nums opacity-75">{porcentaje}%</span>
              </div>
              {SECCIONES_INICIO.map((sec, idx) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => irASeccion(sec, idx)}
                  className="w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-medium hover:bg-current/10 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {sec.label}
                </button>
              ))}
            </motion.nav>
          )}
        </AnimatePresence>

        {/* Cápsula única compacta: evita apilar botones sueltos */}
        <div
          className={`inline-flex items-center gap-1 p-1 rounded-full backdrop-blur-md border ${superficieCapsula}`}
        >
          {visible && esHome && (
            <button
              type="button"
              onClick={() => {
                setMenuSeccionesAbierto((prev) => !prev);
                setBurbujaArgosAbierta(false);
              }}
              aria-label="Abrir índice rápido de secciones"
              title="Saltar a sección"
              className="h-8 px-2.5 rounded-full hover:bg-current/10 text-[11px] font-bold tabular-nums inline-flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Compass className={`w-3.5 h-3.5 ${acentoIcono}`} />
              <span>{porcentaje}%</span>
            </button>
          )}

          {!ocultarArgosFlotante && (
            <motion.button
              type="button"
              onMouseEnter={() => setHoverArgos(true)}
              onMouseLeave={() => setHoverArgos(false)}
              onFocus={() => setHoverArgos(true)}
              onBlur={() => setHoverArgos(false)}
              animate={
                prefersReducedMotion || hoverArgos || burbujaArgosAbierta
                  ? { y: 0 }
                  : { y: [0, -2.5, 0] }
              }
              transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
              onClick={() => {
                setBurbujaArgosAbierta((prev) => !prev);
                setMenuSeccionesAbierto(false);
              }}
              aria-label="Abrir compañero ARGOS"
              title="Hablar o jugar con ARGOS"
              className="relative w-8 h-8 rounded-full bg-[#071927] hover:bg-[#0C273D] border border-cyan-400/55 flex items-center justify-center transition-transform active:scale-95 cursor-pointer overflow-hidden"
            >
              <ArgosAvatar mood={moodArgos} className="w-7 h-7" size={28} conFondo={false} />
            </motion.button>
          )}

          {visible && (
            <button
              type="button"
              onClick={irArriba}
              aria-label={`Volver arriba (${porcentaje}% recorrido)`}
              title={`Volver arriba (${porcentaje}%)`}
              className="w-8 h-8 rounded-full hover:bg-current/10 flex items-center justify-center transition-transform active:scale-95 cursor-pointer"
            >
              <ChevronUp className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </>
  );
}

export default ScrollCompanion;
