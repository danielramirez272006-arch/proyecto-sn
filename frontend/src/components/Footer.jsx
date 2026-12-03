import React from 'react';
import { Link } from 'react-router-dom';
import { useSesion } from '../hooks/useSesion';
import { useIdioma } from '../context/IdiomaContext';
import { useTema } from '../context/TemaContext';
import { abrirConfiguracionCookies } from '../shared/utils/cookie-consent';
import { LogoSynodos } from './LogoSynodos';
import { ShieldCheck, Heart, MapPin, Cookie } from 'lucide-react';

export function Footer() {
  const { isLoggedIn, esAdmin } = useSesion();
  const { t } = useIdioma();
  const { esClaro, esMorado } = useTema();

  const claseFooter = esClaro
    ? 'border-t border-slate-200/80 bg-white/80 text-slate-600'
    : esMorado
      ? 'border-t border-[#F27B91]/20 bg-[#12070E]/90 text-[#D8C3CC]'
      : 'border-t border-white/10 bg-[#0B111D]/90 text-slate-400';

  const claseTitulo = esClaro ? 'text-[#111827]' : esMorado ? 'text-[#FDF2F6]' : 'text-white';
  const claseHoverLink = esClaro
    ? 'hover:text-[#501228]'
    : esMorado
      ? 'hover:text-[#F27B91]'
      : 'hover:text-cyan-300';

  return (
    <footer className={`${claseFooter} mt-20 pt-14 pb-24 text-sm transition-colors`}>
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-10">
          {/* Columna Marca */}
          <div className="md:col-span-1 space-y-3">
            <div className="flex items-center gap-2.5">
              <LogoSynodos size="sm" alt="Synodos Pet OS" />
              <span className={`font-serif font-black text-lg ${claseTitulo}`}>
                Synodos Pet OS
              </span>
            </div>
            <p className="text-xs opacity-80 leading-relaxed">
              {t('footer.desc')}
            </p>
            <div className="flex items-center gap-1.5 text-xs opacity-80 pt-1">
              <MapPin className="w-3.5 h-3.5 text-[#F27B91]" aria-hidden="true" />
              <span>San José, Costa Rica</span>
            </div>
          </div>

          {/* Columna Navegación */}
          <div className="space-y-2.5">
            <h4 className={`text-xs font-semibold uppercase tracking-wider ${claseTitulo}`}>
              {t('footer.explorar')}
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/" className={`${claseHoverLink} transition-colors`}>
                  {t('footer.inicioTel')}
                </Link>
              </li>
              <li>
                <Link to="/mapa" className={`${claseHoverLink} transition-colors`}>
                  {t('footer.mapaGam')}
                </Link>
              </li>
              <li>
                <Link to="/terrazas" className={`${claseHoverLink} transition-colors`}>
                  {t('footer.radarTerrazas')}
                </Link>
              </li>
              <li>
                <Link to={isLoggedIn ? '/usuario?tab=explorar' : '/acceso'} className={`${claseHoverLink} transition-colors`}>
                  Explorar Restaurantes &amp; Catálogo
                </Link>
              </li>
              <li>
                <Link to="/copiloto" className={`${claseHoverLink} transition-colors`}>
                  {t('footer.copilotoAi')}
                </Link>
              </li>
              <li>
                <Link to="/minijuego" className={`${claseHoverLink} transition-colors font-medium`}>
                  ARGOS Runner &amp; Logros
                </Link>
              </li>
              <li>
                <Link to={isLoggedIn ? '/usuario?tab=cuenta' : '/acceso'} className={`${claseHoverLink} transition-colors`}>
                  {t('footer.bovedaPasaporte')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Columna Sistema & Gobernanza */}
          <div className="space-y-2.5">
            <h4 className={`text-xs font-semibold uppercase tracking-wider ${claseTitulo}`}>
              {t('footer.sistema')}
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to={esAdmin ? '/panel' : isLoggedIn ? '/usuario' : '/acceso'} className={`${claseHoverLink} transition-colors`}>
                  {esAdmin ? t('footer.panelAdmin') : isLoggedIn ? t('footer.miEspacio') : t('footer.accesoUsuarios')}
                </Link>
              </li>
              <li>
                <Link to="/nosotros" className={`${claseHoverLink} transition-colors`}>
                  {t('footer.equipoArq')}
                </Link>
              </li>
              <li>
                <Link to="/terminos" className={`${claseHoverLink} transition-colors font-semibold`}>
                  {t('footer.terminosNav')}
                </Link>
              </li>
              <li>
                <Link to="/mapa" className={`${claseHoverLink} transition-colors`}>
                  {t('footer.sensores')}
                </Link>
              </li>
              <li>
                <Link
                  to={esAdmin ? '/panel' : isLoggedIn ? '/usuario?tab=mascota' : '/acceso'}
                  className={`${claseHoverLink} transition-colors`}
                >
                  {t('footer.flotaSos')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Columna Certificaciones */}
          <div className="space-y-2.5">
            <h4 className={`text-xs font-semibold uppercase tracking-wider ${claseTitulo}`}>
              {t('footer.compromiso')}
            </h4>
            <div
              className={`p-3.5 rounded-xl border space-y-1.5 ${
                esClaro
                  ? 'bg-[#FDF2F4] border-[#F9E2E8] text-[#501228]'
                  : esMorado
                    ? 'bg-[#250E1B] border-[#F27B91]/25 text-[#FDF2F6]'
                    : 'bg-[#131D2E] border-white/10 text-slate-200'
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold">
                <ShieldCheck className="w-4 h-4 text-[#F27B91] shrink-0" aria-hidden="true" />
                <span>{t('footer.protocolo')}</span>
              </div>
              <p className="text-[11px] opacity-85 leading-snug">
                {t('footer.protocoloDesc')}
              </p>
            </div>
          </div>
        </div>

        {/* Barra inferior sin saltos estrechos ni solapamiento con el dock */}
        <div className="pt-6 border-t border-current/10 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs opacity-85">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <p>
              &copy; {new Date().getFullYear()} Synodos Pet OS. {t('footer.derechos')}
            </p>
            <span aria-hidden="true">&bull;</span>
            <Link to="/terminos" className={`underline ${claseHoverLink} transition-colors font-medium`}>
              {t('footer.terminosLey')}
            </Link>
            <span aria-hidden="true">&bull;</span>
            <button
              type="button"
              onClick={abrirConfiguracionCookies}
              className={`inline-flex items-center gap-1 underline ${claseHoverLink} transition-colors font-medium cursor-pointer`}
            >
              <Cookie className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('footer.configCookies')}</span>
            </button>
          </div>
          <div className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0">
            <span>{t('footer.hechoCon')}</span>
            <Heart className="w-3.5 h-3.5 text-[#F27B91] fill-[#F27B91] shrink-0" aria-hidden="true" />
            <span>{t('footer.paraSanJose')}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
