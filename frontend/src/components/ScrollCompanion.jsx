import React, { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence, useScroll, useSpring, useReducedMotion } from 'motion/react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronUp, Compass, Sparkles, Gamepad2, X } from 'lucide-react';
import { ArgosAvatar } from './avatares/ArgosAvatar';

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
  '/copiloto': '¡Estoy listo en el chat! Pregúntame rutas seguras, hidratación o temperatura del asfalto.',
  '/minijuego': '¡A correr! Elígeme en la pista para volar sobre los cactus y atrapar premios dorados 🏆',
  '/nosotros': 'Aquí puedes conocer al equipo creador de Synodos y ver mi hoja oficial de diseño 💙',
  '/acceso': 'Inicia sesión para sincronizar tus planes grupales, favoritos y el pasaporte de tu mascota.'
};

/**
 * Sistema de Scroll + Mascota Acompañante ARGOS:
 * 1. Barra superior de progreso con física spring (useScroll + useSpring).
 * 2. Mascota acompañante flotante ARGOS con expresiones interactivas y consejos por pantalla.
 * 3. Botón flotante de retorno arriba con anillo circular SVG + salto de secciones en Inicio.
 */
export function ScrollCompanion() {
  const prefersReducedMotion = useReducedMotion();
  const location = useLocation();
  const esHome = location.pathname === '/';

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

  const radio = 18;
  const circunferencia = 2 * Math.PI * radio;
  const strokeDashoffset = circunferencia - (porcentaje / 100) * circunferencia;

  const consejoActual =
    MENSAJES_POR_RUTA[location.pathname] ||
    '¡Hola! Soy ARGOS, tu compañero en Synodos Pet OS ✨';

  return (
    <>
      {/* 1. Barra Superior de Progreso de Lectura/Scroll */}
      <motion.div
        aria-hidden="true"
        style={{
          scaleX: prefersReducedMotion ? scrollYProgress : scaleX,
          transformOrigin: '0%'
        }}
        className="fixed top-0 left-0 right-0 h-[3px] z-[9999] pointer-events-none bg-gradient-to-r from-[#501228] via-[#22D3EE] to-[#F27B91] shadow-[0_0_12px_rgba(34,211,238,0.65)]"
      />

      {/* 2. Dock Flotante: ARGOS Acompañante + Controles de Scroll */}
      <div className="fixed bottom-[4.75rem] right-5 z-[9980] flex flex-col items-end gap-2">
        {/* Burbuja interactiva de ARGOS */}
        <AnimatePresence>
          {burbujaArgosAbierta && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.94 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="w-[272px] p-3.5 rounded-2xl bg-[#071927]/95 backdrop-blur-xl border border-cyan-400/40 shadow-2xl text-white space-y-2.5 text-left"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ArgosAvatar mood={moodArgos} className="w-7 h-7" size={28} conFondo={false} />
                  <div>
                    <p className="text-xs font-bold text-cyan-200 leading-none">ARGOS</p>
                    <span className="text-[10px] text-cyan-300/75">Tu compañero en Synodos</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setBurbujaArgosAbierta(false)}
                  aria-label="Cerrar globo de Argos"
                  className="p-1 rounded-lg hover:bg-white/10 text-cyan-200 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <p className="text-xs text-cyan-50/90 leading-relaxed">{consejoActual}</p>

              {/* Selector de expresiones de Argos */}
              <div className="flex items-center justify-between gap-1 pt-0.5">
                {[
                  { id: 'feliz', lbl: '😊 Feliz' },
                  { id: 'emocionado', lbl: '🤩 Fan' },
                  { id: 'curioso', lbl: '🤔 Curioso' },
                  { id: 'dormilon', lbl: '😴 Siesta' }
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMoodArgos(m.id)}
                    className={`px-2 py-1 rounded-lg text-[10px] font-semibold transition-colors cursor-pointer ${
                      moodArgos === m.id
                        ? 'bg-cyan-500/30 text-cyan-100 border border-cyan-400/50'
                        : 'bg-white/5 text-cyan-200/75 hover:bg-white/10'
                    }`}
                  >
                    {m.lbl}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-cyan-400/20">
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
                  className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-100 border border-cyan-400/35 text-[11px] font-bold transition-colors"
                >
                  <Gamepad2 className="w-3 h-3" />
                  <span>Jugar</span>
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Menú desplegable de salto rápido entre secciones */}
        <AnimatePresence>
          {visible && esHome && menuSeccionesAbierto && (
            <motion.nav
              aria-label="Salto rápido de secciones"
              initial={{ opacity: 0, y: 8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="p-2 rounded-2xl bg-[#180A14]/95 backdrop-blur-xl border border-[#F27B91]/30 shadow-2xl min-w-[205px] space-y-1 text-left"
            >
              <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#F27B91] flex items-center justify-between border-b border-white/10">
                <span>Ir a sección</span>
                <span className="tabular-nums">{porcentaje}%</span>
              </div>
              {SECCIONES_INICIO.map((sec, idx) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => irASeccion(sec, idx)}
                  className="w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-medium text-[#FDF2F6] hover:bg-[#55152D]/70 hover:text-white transition-colors"
                >
                  {sec.label}
                </button>
              ))}
            </motion.nav>
          )}
        </AnimatePresence>

        <div className="flex items-center gap-1.5">
          {visible && esHome && (
            <button
              type="button"
              onClick={() => setMenuSeccionesAbierto((prev) => !prev)}
              aria-label="Abrir índice rápido de secciones"
              title="Saltar a sección"
              className="h-9 px-3 rounded-full bg-[#180A14]/90 hover:bg-[#501228] text-[#FDF2F6] border border-[#F27B91]/30 backdrop-blur-md shadow-lg text-[11px] font-bold tabular-nums flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5 text-[#F27B91]" />
              <span>{porcentaje}%</span>
            </button>
          )}

          {/* Botón flotante de ARGOS acompañante */}
          <motion.button
            type="button"
            animate={prefersReducedMotion ? undefined : { y: [0, -4, 0] }}
            transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
            onClick={() => {
              setBurbujaArgosAbierta((prev) => !prev);
              setMenuSeccionesAbierto(false);
            }}
            aria-label="Abrir compañero ARGOS"
            title="Hablar o jugar con ARGOS"
            className="relative w-11 h-11 rounded-full bg-[#071927]/95 hover:bg-[#0C273D] border-2 border-cyan-400/55 shadow-[0_0_18px_rgba(34,211,238,0.35)] flex items-center justify-center transition-transform active:scale-95 cursor-pointer overflow-hidden"
          >
            <ArgosAvatar mood={moodArgos} className="w-10 h-10" size={40} conFondo={false} />
          </motion.button>

          {/* Botón circular Scroll to Top con anillo SVG de progreso */}
          {visible && (
            <button
              type="button"
              onClick={irArriba}
              aria-label={`Volver arriba (${porcentaje}% recorrido)`}
              title={`Volver arriba (${porcentaje}%)`}
              className="relative w-11 h-11 rounded-full bg-[#180A14]/90 hover:bg-[#501228] text-white border border-[#F27B91]/25 backdrop-blur-md shadow-xl flex items-center justify-center transition-transform active:scale-95 group cursor-pointer"
            >
              <svg
                width="44"
                height="44"
                viewBox="0 0 44 44"
                className="absolute inset-0 -rotate-90 pointer-events-none"
              >
                <circle
                  cx="22"
                  cy="22"
                  r={radio}
                  fill="none"
                  stroke="rgba(242, 123, 145, 0.16)"
                  strokeWidth="2.4"
                />
                <circle
                  cx="22"
                  cy="22"
                  r={radio}
                  fill="none"
                  stroke="#F27B91"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeDasharray={circunferencia}
                  strokeDashoffset={strokeDashoffset}
                  style={{ transition: 'stroke-dashoffset 120ms ease-out' }}
                />
              </svg>
              <ChevronUp className="w-4 h-4 text-[#FDF2F6] group-hover:-translate-y-0.5 transition-transform" />
            </button>
          )}
        </div>
      </div>
    </>
  );
}

export default ScrollCompanion;
