import React, { useState, useEffect } from 'react';
import { useReducedMotion } from 'motion/react';
import { Outlet, useLocation } from 'react-router-dom';
import { WifiOff, Gamepad2, X } from 'lucide-react';
import { Sidebar } from '../components/Sidebar';
import { Footer } from '../components/Footer';
import { BannerCookies } from '../components/BannerCookies';
import { ScrollCompanion } from '../components/ScrollCompanion';
import { EnlaceSaltarContenido } from '../components/EnlaceSaltarContenido';
import { MinijuegoDino } from '../components/MinijuegoDino';

const STORAGE_KEY_SIDEBAR = 'gotox_sidebar_compacta';

export function LayoutPublico() {
  const prefersReducedMotion = useReducedMotion();
  const location = useLocation();
  const [sinConexion, setSinConexion] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [mostrarJuegoOffline, setMostrarJuegoOffline] = useState(false);
  const [sidebarCompacta, setSidebarCompacta] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_SIDEBAR) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const onOffline = () => setSinConexion(true);
    const onOnline = () => {
      setSinConexion(false);
      setMostrarJuegoOffline(false);
    };
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_SIDEBAR, String(sidebarCompacta));
    } catch {
      // Ignorar si storage no está disponible
    }
  }, [sidebarCompacta]);

  return (
    <div className="tema-publico gotox-layout-publico min-h-screen flex flex-col md:flex-row transition-colors duration-200">
      <EnlaceSaltarContenido targetId="contenido-principal" />
      {/* Menú lateral vertical fijo / contraíble */}
      <Sidebar
        compacta={sidebarCompacta}
        onToggleCompacta={() => setSidebarCompacta((prev) => !prev)}
      />

      {/* Contenedor principal sincronizado con la misma duración (300ms) y curva cubic-bezier(0.22,1,0.36,1) */}
      <div
        className={`flex-1 min-w-0 flex flex-col min-h-screen will-change-[padding] ${
          prefersReducedMotion
            ? ''
            : 'transition-[padding] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
        } ${sidebarCompacta ? 'md:pl-20' : 'md:pl-64 lg:pl-72'}`}
      >
        {sinConexion && location.pathname !== '/minijuego' && (
          <div className="mx-4 sm:mx-6 mt-4 p-4 rounded-2xl border border-amber-500/40 bg-amber-50/95 dark:bg-[#1E1912] text-slate-900 dark:text-amber-100 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold">
                <WifiOff className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>Sin conexión a internet — ¿Quieres jugar al Dino mientras vuelve la red?</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMostrarJuegoOffline((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#501228] text-white hover:bg-[#6E1E3A] transition-colors cursor-pointer"
                >
                  <Gamepad2 className="w-3.5 h-3.5" />
                  <span>{mostrarJuegoOffline ? 'Ocultar juego' : 'Jugar ahora'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSinConexion(false)}
                  aria-label="Cerrar aviso offline"
                  className="p-1.5 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            {mostrarJuegoOffline && (
              <div className="pt-2 border-t border-amber-500/20">
                <MinijuegoDino compact />
              </div>
            )}
          </div>
        )}
        <main id="contenido-principal" tabIndex={-1} className="flex-1 w-full outline-none">
          <Outlet />
        </main>
        <Footer />
        <BannerCookies />
        <ScrollCompanion />
      </div>
    </div>
  );
}

export default LayoutPublico;
