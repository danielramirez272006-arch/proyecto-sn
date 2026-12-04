import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  ArrowRight,
  Bot,
  Camera,
  MapPin,
  Gamepad2,
  ShieldCheck,
  Navigation,
} from 'lucide-react';
import { TelemetriaHero } from '../components/TelemetriaHero';
import { BuscadorIARestaurantes } from '../components/BuscadorIARestaurantes';
import { CopilotoBruno } from '../components/CopilotoBruno';
import { RuletaVideos } from '../components/RuletaVideos';
import { PageWrapper } from '../components/PageWrapper';
import { Button } from '../components/ui/Button';
import { useTema } from '../context/TemaContext';
import { useSesion } from '../hooks/useSesion';
import { useIdioma } from '../context/IdiomaContext';

export function Home() {
  const navigate = useNavigate();
  const { esClaro, esMorado } = useTema();
  const { isLoggedIn } = useSesion();
  const { t } = useIdioma();

  const cardSurface = esClaro
    ? 'bg-white/95 border-[#E9D3DD] hover:border-[#55152D]/40 text-[#351324]'
    : esMorado
    ? 'bg-[#260D1A]/85 border-[#F27B91]/20 hover:border-[#F27B91]/50 text-[#FDF2F6]'
    : 'bg-[#0F172A]/85 border-white/10 hover:border-[#F27B91]/45 text-[#F1F5F9]';

  const bentoHerramientas = [
    {
      id: 'copiloto',
      to: '/copiloto',
      icono: Bot,
      etiqueta: 'Gemini + ElevenLabs',
      titulo: 'Copiloto Argos con Voz',
      descripcion: 'Pregunta sobre cuidados, paseos, clima y restaurantes pet-friendly en 10 idiomas con voz natural.',
      acento: 'from-[#55152D]/25 to-[#F27B91]/10',
    },
    {
      id: 'vision',
      to: '/copiloto',
      icono: Camera,
      etiqueta: 'Gemini Vision IA',
      titulo: 'Detector Visual de Mascotas',
      descripcion: 'Sube 1 a 3 fotos para identificar especie/raza, recibir orientación rápida y ubicar veterinarias 24/7.',
      acento: 'from-emerald-500/20 to-teal-500/10',
    },
    {
      id: 'mapa',
      to: '/mapa',
      icono: MapPin,
      etiqueta: 'Clima & Rutas GAM',
      titulo: 'Mapa Interactivo en Vivo',
      descripcion: 'Explora el Gran Área Metropolitana con radar climático, temperatura del asfalto y modo nocturno.',
      acento: 'from-sky-500/20 to-indigo-500/10',
    },
    {
      id: 'minijuego',
      to: '/minijuego',
      icono: Gamepad2,
      etiqueta: '8 Logros en Vivo',
      titulo: 'ARGOS Runner',
      descripcion: 'Juega con Argos, esquiva obstáculos urbanos y desbloquea los 8 logros oficiales en tu perfil.',
      acento: 'from-amber-500/20 to-rose-500/10',
    },
  ];

  return (
    <PageWrapper className="space-y-0 pb-12">
      {/* 1. HERO CON TELEMETRÍA EN VIVO (ASFALTO Y CLIMA GAM) */}
      <TelemetriaHero />

      {/* 2. BUSCADOR IA DE RESTAURANTES PROTAGONISTA */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-6 -mt-4 pb-10 relative z-10">
        <BuscadorIARestaurantes />
      </section>

      {/* 3. BENTO GRID: LAS 4 HERRAMIENTAS ESTRELLA DE SYNODOS */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-6 py-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#F27B91]">
              <Sparkles className="w-3.5 h-3.5" />
              Ecosistema Synodos Pet OS
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight">
              Todo lo que necesitas para salir con tu mascota
            </h2>
          </div>
          <Link
            to="/mapa"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F27B91] hover:underline"
          >
            <Navigation className="w-3.5 h-3.5" />
            Explorar mapa completo
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {bentoHerramientas.map((item) => {
            const Icono = item.icono;
            return (
              <Link
                key={item.id}
                to={item.to}
                className={`group relative rounded-3xl border p-5 flex flex-col justify-between gap-4 shadow-lg transition-all duration-300 hover:-translate-y-1 overflow-hidden ${cardSurface}`}
              >
                <div
                  aria-hidden="true"
                  className={`absolute inset-0 bg-gradient-to-br ${item.acento} opacity-60 group-hover:opacity-100 transition-opacity pointer-events-none`}
                />
                <div className="relative space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="w-11 h-11 rounded-2xl bg-[#55152D] text-white flex items-center justify-center shadow-md">
                      <Icono className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-black/15 border border-current/15">
                      {item.etiqueta}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-serif font-bold text-lg leading-snug">{item.titulo}</h3>
                    <p className="text-xs opacity-80 leading-relaxed">{item.descripcion}</p>
                  </div>
                </div>

                <div className="relative flex items-center gap-1.5 text-xs font-bold text-[#F27B91]">
                  <span>Abrir herramienta</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 4. RULETA DE VIDEOS EDUCATIVOS + COPILOTO ARGOS */}
      <RuletaVideos />
      <CopilotoBruno />

      {/* 5. BANNER CTA COMPACTO */}
      <section className="py-10 relative overflow-hidden">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
          <div className="gotox-banner-cta relative rounded-3xl p-7 sm:p-10 overflow-hidden shadow-2xl flex flex-col md:flex-row items-center justify-between gap-6 text-left">
            <div className="max-w-xl space-y-2.5">
              <span className="cta-badge inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold tracking-wide uppercase">
                <ShieldCheck className="w-3.5 h-3.5" />
                {t('homeExt.ctaBadge')}
              </span>
              <h2 className="cta-titulo font-serif text-2xl sm:text-3xl font-bold tracking-tight">
                {t('homeExt.ctaTitulo')}
              </h2>
              <p className="cta-subtitulo text-sm leading-relaxed">
                {t('homeExt.ctaSubtitulo')}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Button
                variant="primary"
                onClick={() => navigate(isLoggedIn ? '/mi-espacio' : '/acceso')}
                className="bg-[#55152D] hover:bg-[#6E1E3A] text-white px-6 py-3 rounded-2xl"
              >
                <span>{isLoggedIn ? 'Ir a Mi Espacio' : 'Crear cuenta gratis'}</span>
                <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>
            </div>
          </div>
        </div>
      </section>
    </PageWrapper>
  );
}
