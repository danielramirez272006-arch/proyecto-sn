const STORAGE_KEY_LOGROS = 'gotox_argos_achievements_v1';

export const CATALOGO_LOGROS_ARGOS = [
  {
    id: 'primer_vuelo',
    icono: '🐾',
    titulo: 'Primer Vuelo',
    descripcion: 'Alcanza 100 puntos en una carrera con ARGOS.',
    categoria: 'Distancia',
    meta: 100,
    progreso: (stats, run) => Math.max(stats.bestScore || 0, run?.score || 0)
  },
  {
    id: 'cielo_despejado',
    icono: '🦅',
    titulo: 'Cielo Despejado',
    descripcion: 'Supera los 300 puntos adentrándote en la zona de pterodáctilos.',
    categoria: 'Distancia',
    meta: 300,
    progreso: (stats, run) => Math.max(stats.bestScore || 0, run?.score || 0)
  },
  {
    id: 'guardian_nocturno',
    icono: '🌙',
    titulo: 'Guardián Nocturno',
    descripcion: 'Sobrevive hasta los 700 puntos y activa el cielo nocturno estrellado.',
    categoria: 'Distancia',
    meta: 700,
    progreso: (stats, run) => Math.max(stats.bestScore || 0, run?.score || 0)
  },
  {
    id: 'leyenda_synodos',
    icono: '👑',
    titulo: 'Leyenda de Synodos',
    descripcion: 'Alcanza 1,200 puntos en una sola carrera sin chocar.',
    categoria: 'Élite',
    meta: 1200,
    progreso: (stats, run) => Math.max(stats.bestScore || 0, run?.score || 0)
  },
  {
    id: 'cazador_dorado',
    icono: '🦴',
    titulo: 'Cazador Dorado',
    descripcion: 'Atrapa 5 huesitos dorados (+25 pts) en una misma partida.',
    categoria: 'Habilidad',
    meta: 5,
    progreso: (stats, run) => Math.max(stats.maxBonusesInRun || 0, run?.bonusesRun || 0)
  },
  {
    id: 'tesoro_acumulado',
    icono: '✨',
    titulo: 'Tesoro de ARGOS',
    descripcion: 'Recolecta 20 premios dorados acumulados entre tus partidas.',
    categoria: 'Colección',
    meta: 20,
    progreso: (stats, run) => (stats.totalBonuses || 0) + (run?.uncommittedBonuses || 0)
  },
  {
    id: 'maniobra_rasante',
    icono: '⚡',
    titulo: 'Vuelo Rasante',
    descripcion: 'Esquiva 3 pterodáctilos pasando agachado o por debajo en una carrera.',
    categoria: 'Habilidad',
    meta: 3,
    progreso: (stats, run) => Math.max(stats.maxPterosDodgedInRun || 0, run?.pterosDodgedRun || 0)
  },
  {
    id: 'maratonista_gam',
    icono: '🔥',
    titulo: 'Maratonista GAM',
    descripcion: 'Acumula 2,500 puntos recorridos en total entre todas tus carreras.',
    categoria: 'Constancia',
    meta: 2500,
    progreso: (stats, run) => (stats.totalScore || 0) + (run?.uncommittedScore || 0)
  }
];

const DEFAULT_STATE = {
  unlocked: {}, // { [id]: ISOString }
  stats: {
    bestScore: 0,
    totalScore: 0,
    totalRuns: 0,
    totalBonuses: 0,
    maxBonusesInRun: 0,
    maxPterosDodgedInRun: 0
  }
};

export function leerEstadoLogros() {
  if (typeof localStorage === 'undefined') return structuredClone(DEFAULT_STATE);
  try {
    const raw = localStorage.getItem(STORAGE_KEY_LOGROS);
    const parsed = raw ? JSON.parse(raw) : null;
    const estado = {
      unlocked: parsed?.unlocked && typeof parsed.unlocked === 'object' ? { ...parsed.unlocked } : {},
      stats: { ...DEFAULT_STATE.stats, ...(parsed?.stats || {}) }
    };

    // Sincronizar automáticamente un récord previo guardado antes de crear la vitrina
    const recordPrevio = Number(localStorage.getItem('gotox_dino_highscore_v1') || 0);
    if (recordPrevio > (estado.stats.bestScore || 0)) {
      estado.stats.bestScore = recordPrevio;
      estado.stats.totalScore = Math.max(estado.stats.totalScore || 0, recordPrevio);
      const ahoraIso = new Date().toISOString();
      for (const logro of CATALOGO_LOGROS_ARGOS) {
        if (!estado.unlocked[logro.id] && logro.progreso(estado.stats, null) >= logro.meta) {
          estado.unlocked[logro.id] = ahoraIso;
        }
      }
      localStorage.setItem(STORAGE_KEY_LOGROS, JSON.stringify(estado));
    }

    return estado;
  } catch {
    return { unlocked: {}, stats: { ...DEFAULT_STATE.stats } };
  }
}

function guardarEstadoLogros(nextState) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_LOGROS, JSON.stringify(nextState));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('gotox:logros-dino', { detail: nextState }));
    }
  } catch {
    // Ignorar errores de cuota o modo privado
  }
}

/**
 * Evalúa durante la partida si algún logro acaba de cumplirse para mostrar notificación inmediata.
 */
export function evaluarLogrosEnVivo(runMetrics) {
  const actual = leerEstadoLogros();
  const recienDesbloqueados = [];
  const ahoraIso = new Date().toISOString();

  for (const logro of CATALOGO_LOGROS_ARGOS) {
    if (actual.unlocked[logro.id]) continue;
    const valor = logro.progreso(actual.stats, runMetrics);
    if (valor >= logro.meta) {
      actual.unlocked[logro.id] = ahoraIso;
      recienDesbloqueados.push(logro);
    }
  }

  if (recienDesbloqueados.length > 0) {
    guardarEstadoLogros(actual);
  }

  return { estado: actual, recienDesbloqueados };
}

/**
 * Consolida las estadísticas acumuladas al terminar una partida y evalúa logros restantes.
 */
export function registrarFinPartidaLogros({ score = 0, bonusesRun = 0, pterosDodgedRun = 0 }) {
  const actual = leerEstadoLogros();
  const s = actual.stats;

  s.bestScore = Math.max(s.bestScore || 0, score);
  s.totalScore = (s.totalScore || 0) + Math.max(0, score);
  s.totalRuns = (s.totalRuns || 0) + 1;
  s.totalBonuses = (s.totalBonuses || 0) + Math.max(0, bonusesRun);
  s.maxBonusesInRun = Math.max(s.maxBonusesInRun || 0, bonusesRun);
  s.maxPterosDodgedInRun = Math.max(s.maxPterosDodgedInRun || 0, pterosDodgedRun);

  const ahoraIso = new Date().toISOString();
  const recienDesbloqueados = [];

  for (const logro of CATALOGO_LOGROS_ARGOS) {
    if (actual.unlocked[logro.id]) continue;
    const valor = logro.progreso(s, null);
    if (valor >= logro.meta) {
      actual.unlocked[logro.id] = ahoraIso;
      recienDesbloqueados.push(logro);
    }
  }

  guardarEstadoLogros(actual);
  return { estado: actual, recienDesbloqueados };
}

export function obtenerResumenLogros() {
  const { unlocked, stats } = leerEstadoLogros();
  const items = CATALOGO_LOGROS_ARGOS.map((logro) => {
    const unlockedAt = unlocked[logro.id] || null;
    const valorActual = Math.min(logro.meta, Math.floor(logro.progreso(stats, null)));
    const porcentaje = Math.min(100, Math.round((valorActual / logro.meta) * 100));
    return {
      ...logro,
      desbloqueado: Boolean(unlockedAt),
      unlockedAt,
      valorActual: unlockedAt ? logro.meta : valorActual,
      porcentaje: unlockedAt ? 100 : porcentaje
    };
  });

  const desbloqueadosCount = items.filter((i) => i.desbloqueado).length;
  return {
    items,
    stats,
    desbloqueadosCount,
    totalCount: items.length
  };
}
