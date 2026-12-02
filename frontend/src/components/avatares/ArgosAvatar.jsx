import React, { useId } from 'react';

/**
 * Ilustración vectorial SVG oficial de ARGOS ("Tu compañero en Synodos").
 * Basada en la hoja de diseño del personaje:
 * - Pelaje turquesa/cian luminoso con mejillas esponjosas
 * - Dos antenas con esferas doradas bioluminiscentes
 * - Alas iridiscentes en degradado violeta/rosa
 * - Cola esponjosa con espiral de luz azul neón
 * - Pañuelo oficial Synodos color vino con escudo de huella
 *
 * Soporta expresiones dinámicas mediante `mood`:
 * 'feliz' | 'emocionado' | 'curioso' | 'pensativo' | 'dormilon'
 */
export function ArgosAvatar({
  mood = 'feliz',
  className = 'w-24 h-24',
  size = 96,
  conFondo = true
}) {
  const uid = useId().replace(/:/g, '');

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label={`Argos compañero de Synodos (${mood})`}
    >
      <defs>
        <radialGradient id={`argosAura_${uid}`} cx="50%" cy="50%" r="52%">
          <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.42" />
          <stop offset="65%" stopColor="#0284C7" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#0F172A" stopOpacity="0" />
        </radialGradient>

        <linearGradient id={`argosFur_${uid}`} x1="20%" y1="10%" x2="80%" y2="95%">
          <stop offset="0%" stopColor="#67E8F9" />
          <stop offset="50%" stopColor="#22D3EE" />
          <stop offset="100%" stopColor="#0891B2" />
        </linearGradient>

        <linearGradient id={`argosWing_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F472B6" />
          <stop offset="52%" stopColor="#C084FC" />
          <stop offset="100%" stopColor="#6366F1" />
        </linearGradient>

        <radialGradient id={`argosBulb_${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FEF9C3" />
          <stop offset="55%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.2" />
        </radialGradient>

        <linearGradient id={`argosTail_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="55%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#4F46E5" />
        </linearGradient>
      </defs>

      {/* Fondo circular oscuro bioluminiscente opcional */}
      {conFondo && (
        <>
          <circle cx="60" cy="60" r="57" fill={`url(#argosAura_${uid})`} />
          <circle
            cx="60"
            cy="60"
            r="52"
            fill="#071927"
            stroke="#22D3EE"
            strokeOpacity="0.45"
            strokeWidth="2"
          />
        </>
      )}

      {/* Cola esponjosa con espiral luminosa */}
      <path
        d="M34 93 C16 92, 12 72, 23 66 C30 62, 35 70, 30 76 C26 80, 29 85, 38 84"
        stroke={`url(#argosTail_${uid})`}
        strokeWidth="10"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M33 91 C19 90, 16 74, 24 69 C29 66, 32 71, 28 76"
        stroke="#BAE6FD"
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
      />

      {/* Alitas iridiscentes izquierda y derecha */}
      <g opacity="0.95">
        <path
          d="M35 66 C15 54, 13 70, 31 76 C16 76, 18 89, 36 84 Z"
          fill={`url(#argosWing_${uid})`}
          stroke="#F5D0FE"
          strokeWidth="1"
        />
        <path
          d="M85 66 C105 54, 107 70, 89 76 C104 76, 102 89, 84 84 Z"
          fill={`url(#argosWing_${uid})`}
          stroke="#F5D0FE"
          strokeWidth="1"
        />
      </g>

      {/* Cuerpo rechoncho turquesa */}
      <ellipse
        cx="60"
        cy="84"
        rx="23"
        ry="20"
        fill={`url(#argosFur_${uid})`}
        stroke="#0E7490"
        strokeWidth="1.4"
      />
      {/* Pancita clara */}
      <ellipse cx="60" cy="87" rx="13" ry="12" fill="#CFFAFE" opacity="0.72" />

      {/* Patitas inferiores */}
      <ellipse cx="47" cy="101" rx="7.5" ry="4.5" fill="#22D3EE" stroke="#0E7490" strokeWidth="1.2" />
      <ellipse cx="73" cy="101" rx="7.5" ry="4.5" fill="#22D3EE" stroke="#0E7490" strokeWidth="1.2" />

      {/* Antenas luminosas */}
      <path d="M47 34 Q42 21 38 18" stroke="#67E8F9" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M73 34 Q78 21 82 18" stroke="#67E8F9" strokeWidth="3" strokeLinecap="round" fill="none" />
      <circle cx="37" cy="17" r="7.5" fill={`url(#argosBulb_${uid})`} />
      <circle cx="37" cy="17" r="4" fill="#FEF08A" />
      <circle cx="83" cy="17" r="7.5" fill={`url(#argosBulb_${uid})`} />
      <circle cx="83" cy="17" r="4" fill="#FEF08A" />

      {/* Orejitas laterales tipo peluche */}
      <path
        d="M33 46 C21 39, 19 53, 31 58 Z"
        fill={`url(#argosFur_${uid})`}
        stroke="#0E7490"
        strokeWidth="1.3"
      />
      <path
        d="M87 46 C99 39, 101 53, 89 58 Z"
        fill={`url(#argosFur_${uid})`}
        stroke="#0E7490"
        strokeWidth="1.3"
      />

      {/* Cabeza principal esponjosa */}
      <ellipse
        cx="60"
        cy="51"
        rx="30"
        ry="25"
        fill={`url(#argosFur_${uid})`}
        stroke="#0E7490"
        strokeWidth="1.5"
      />
      {/* Mechón superior */}
      <path
        d="M54 27 Q60 20 64 26 Q68 22 66 28"
        fill="#67E8F9"
        stroke="#0891B2"
        strokeWidth="1.1"
        strokeLinecap="round"
      />

      {/* Mejillas sonrojadas */}
      <ellipse cx="39" cy="58" rx="5.5" ry="3.2" fill="#FB7185" opacity="0.55" />
      <ellipse cx="81" cy="58" rx="5.5" ry="3.2" fill="#FB7185" opacity="0.55" />

      {/* Ojos expresivos según mood */}
      {mood === 'dormilon' ? (
        <>
          <path d="M40 51 Q46 56 52 51" stroke="#0F172A" strokeWidth="2.6" strokeLinecap="round" fill="none" />
          <path d="M68 51 Q74 56 80 51" stroke="#0F172A" strokeWidth="2.6" strokeLinecap="round" fill="none" />
          <text x="86" y="34" fill="#BAE6FD" fontSize="11" fontWeight="bold" fontFamily="sans-serif">
            zZz
          </text>
        </>
      ) : (
        <>
          {/* Ojo izquierdo */}
          <ellipse cx="46" cy="50" rx="8" ry="8.8" fill="#0F172A" />
          <ellipse cx="46" cy="51" rx="6.2" ry="6.8" fill="#0369A1" />
          <ellipse cx="46" cy="50" rx="4.4" ry="5" fill="#090D16" />
          {mood === 'emocionado' ? (
            <polygon
              points="46,44 47.6,48 52,48.3 48.5,51 49.6,55 46,52.7 42.4,55 43.5,51 40,48.3 44.4,48"
              fill="#FDE047"
            />
          ) : (
            <>
              <circle cx="43.5" cy="46.8" r="2.5" fill="#FFFFFF" />
              <circle cx="48.8" cy="53" r="1.2" fill="#BAE6FD" />
            </>
          )}

          {/* Ojo derecho */}
          <ellipse cx="74" cy="50" rx="8" ry="8.8" fill="#0F172A" />
          <ellipse cx="74" cy="51" rx="6.2" ry="6.8" fill="#0369A1" />
          <ellipse cx="74" cy="50" rx="4.4" ry="5" fill="#090D16" />
          {mood === 'emocionado' ? (
            <polygon
              points="74,44 75.6,48 80,48.3 76.5,51 77.6,55 74,52.7 70.4,55 71.5,51 68,48.3 72.4,48"
              fill="#FDE047"
            />
          ) : (
            <>
              <circle cx="71.5" cy="46.8" r="2.5" fill="#FFFFFF" />
              <circle cx="76.8" cy="53" r="1.2" fill="#BAE6FD" />
            </>
          )}
        </>
      )}

      {/* Naricita y boca según expresión */}
      <ellipse cx="60" cy="55.5" rx="2.2" ry="1.5" fill="#0E7490" />
      {mood === 'pensativo' || mood === 'curioso' ? (
        <>
          <path d="M56 61 Q60 59 64 61" stroke="#0F172A" strokeWidth="2" strokeLinecap="round" fill="none" />
          <text x="88" y="34" fill="#FDE047" fontSize="14" fontWeight="bold" fontFamily="sans-serif">
            ?
          </text>
        </>
      ) : mood === 'dormilon' ? (
        <circle cx="60" cy="61" r="2.2" fill="#F43F5E" />
      ) : (
        <>
          <path
            d="M54 59 Q60 67 66 59 Z"
            fill="#9F1239"
            stroke="#0F172A"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M56.5 62.5 Q60 65.5 63.5 62.5" fill="#FB7185" />
        </>
      )}

      {/* Pañuelo oficial de Synodos (vino tinto con emblema blanco) */}
      <path
        d="M41 69 Q60 75 79 69 L60 86 Z"
        fill="#501228"
        stroke="#F27B91"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {/* Escudo miniatura con huella en el pañuelo */}
      <circle cx="60" cy="76.5" r="4.3" fill="#FFF1F2" />
      <circle cx="60" cy="77.3" r="1.6" fill="#501228" />
      <circle cx="58.2" cy="75" r="0.8" fill="#501228" />
      <circle cx="60" cy="74.5" r="0.8" fill="#501228" />
      <circle cx="61.8" cy="75" r="0.8" fill="#501228" />

      {/* Manita saludando con huella luminosa */}
      {mood === 'feliz' || mood === 'emocionado' ? (
        <g>
          <ellipse
            cx="84"
            cy="72"
            rx="7"
            ry="5.5"
            transform="rotate(-28 84 72)"
            fill="#67E8F9"
            stroke="#0891B2"
            strokeWidth="1.2"
          />
          <circle cx="85" cy="72.5" r="2" fill="#E0F2FE" />
        </g>
      ) : (
        <ellipse cx="40" cy="81" rx="6" ry="4.8" fill="#22D3EE" stroke="#0891B2" strokeWidth="1.2" />
      )}
    </svg>
  );
}

export default ArgosAvatar;
