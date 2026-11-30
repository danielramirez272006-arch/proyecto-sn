import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { authService } from '../shared/services/auth-service';

const GSI_SCRIPT_ID = 'google-identity-services-script';
const GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

function loadGoogleGsiScript() {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) {
      resolve(window.google);
      return;
    }
    const existing = document.getElementById(GSI_SCRIPT_ID);
    if (existing) {
      existing.addEventListener('load', () => resolve(window.google), { once: true });
      existing.addEventListener('error', () => reject(new Error('No se pudo cargar Google Identity Services')), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.id = GSI_SCRIPT_ID;
    script.src = GSI_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(window.google);
    script.onerror = () => reject(new Error('No se pudo cargar Google Identity Services'));
    document.head.appendChild(script);
  });
}

function GoogleLogoSvg({ hovered }) {
  return (
    <motion.span
      className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-white shadow-xs shrink-0"
      animate={
        hovered
          ? { rotate: [0, -14, 10, 0], scale: [1, 1.16, 1.08] }
          : { rotate: 0, scale: 1 }
      }
      transition={{ duration: 0.55, ease: 'easeOut' }}
    >
      <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3.02h3.88c2.27-2.09 3.54-5.17 3.54-8.89Z"
        />
        <path
          fill="#34A853"
          d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.88-3.02c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.12A12 12 0 0 0 12 24Z"
        />
        <path
          fill="#FBBC05"
          d="M5.28 14.27A7.22 7.22 0 0 1 4.9 12c0-.79.14-1.56.38-2.27V6.61H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.12Z"
        />
        <path
          fill="#EA4335"
          d="M12 4.78c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.12c.95-2.84 3.6-4.95 6.72-4.95Z"
        />
      </svg>
    </motion.span>
  );
}

export function BotonGoogleAcceso({ onCredential, onError, esClaro = true, esMorado = false, disabled = false }) {
  const gsiOverlayRef = useRef(null);
  const [clientId, setClientId] = useState(() => (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim());
  const [listo, setListo] = useState(false);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (clientId) return;
    let mounted = true;
    authService
      .getGoogleConfig()
      .then((cfg) => {
        if (mounted && cfg?.enabled && cfg?.client_id) {
          setClientId(cfg.client_id);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [clientId]);

  useEffect(() => {
    if (!clientId || !gsiOverlayRef.current) return;
    let cancelled = false;

    loadGoogleGsiScript()
      .then((googleObj) => {
        if (cancelled || !googleObj?.accounts?.id || !gsiOverlayRef.current) return;
        googleObj.accounts.id.initialize({
          client_id: clientId,
          callback: (response) => {
            if (response?.credential) {
              onCredential?.(response.credential);
            } else {
              onError?.('Google no devolvió un token de acceso válido.');
            }
          },
        });
        gsiOverlayRef.current.innerHTML = '';
        googleObj.accounts.id.renderButton(gsiOverlayRef.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'pill',
          locale: 'es',
          width: 400,
        });
        setListo(true);
      })
      .catch((err) => {
        if (!cancelled) onError?.(err.message);
      });

    return () => {
      cancelled = true;
    };
  }, [clientId, onCredential, onError]);

  if (!clientId) return null;

  const surfaceClass = esClaro
    ? 'bg-white border-slate-200/90 text-slate-800 hover:border-[#501228]/35 hover:shadow-md shadow-xs'
    : esMorado
    ? 'bg-[#281320] border-[#F27B91]/30 text-[#FDF2F6] hover:border-[#F27B91]/60 hover:bg-[#341829]'
    : 'bg-[#162032] border-white/15 text-[#E8EDF5] hover:border-white/30 hover:bg-[#1E293B]';

  return (
    <div className={`w-full flex flex-col items-center ${disabled ? 'opacity-60 pointer-events-none' : ''}`}>
      <motion.div
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        whileHover={{ y: -2, scale: 1.01 }}
        whileTap={{ scale: 0.985 }}
        transition={{ type: 'spring', stiffness: 420, damping: 24 }}
        className={`relative w-full h-12 rounded-2xl border overflow-hidden flex items-center justify-center gap-3 px-4 transition-all cursor-pointer select-none ${surfaceClass}`}
      >
        {/* Brillo suave al pasar el cursor */}
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-[#F27B91]/12 to-transparent"
          initial={{ x: '-100%' }}
          animate={{ x: hovered ? '100%' : '-100%' }}
          transition={{ duration: 0.75, ease: 'easeInOut' }}
        />

        <GoogleLogoSvg hovered={hovered} />

        <span className="text-sm font-semibold tracking-tight">
          {listo ? 'Continuar con Google' : 'Cargando Google...'}
        </span>

        {/* Botón oficial de Google Identity Services superpuesto para garantizar popup oficial sin bloqueos */}
        <div
          ref={gsiOverlayRef}
          aria-label="Continuar con Google"
          className="absolute inset-0 flex items-center justify-center opacity-[0.001] scale-125 cursor-pointer"
        />
      </motion.div>
    </div>
  );
}
