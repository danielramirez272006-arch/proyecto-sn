import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Play, RotateCcw, Volume2, VolumeX, Trophy, Pause, ArrowUp, ArrowDown, Award, Lock } from 'lucide-react';
import { useTema } from '../context/TemaContext';
import { useSesion } from '../hooks/useSesion';
import {
  evaluarLogrosEnVivo,
  registrarFinPartidaLogros,
  obtenerResumenLogros
} from '../shared/services/dino-achievements';

const HIGHSCORE_KEY = 'gotox_dino_highscore_v1';

// Sprites en mapas de bits (pixel-art estilo Chrome Dino)
const SPRITE_DINO_IDLE = [
  '........1111111.',
  '.......110111111',
  '.......111111111',
  '.......111110000',
  '.......11111110.',
  '......111110000.',
  '1....11111111...',
  '11..11111101....',
  '1111111111......',
  '.111111111......',
  '..1111111.......',
  '...11111........',
  '...11.11........',
  '...1...1........'
];

const SPRITE_DINO_RUN_1 = [
  '........1111111.',
  '.......110111111',
  '.......111111111',
  '.......111110000',
  '.......11111110.',
  '......111110000.',
  '1....11111111...',
  '11..11111101....',
  '1111111111......',
  '.111111111......',
  '..1111111.......',
  '...11111........',
  '...11..11.......',
  '...1............'
];

const SPRITE_DINO_RUN_2 = [
  '........1111111.',
  '.......110111111',
  '.......111111111',
  '.......111110000',
  '.......11111110.',
  '......111110000.',
  '1....11111111...',
  '11..11111101....',
  '1111111111......',
  '.111111111......',
  '..1111111.......',
  '...11111........',
  '....11.1........',
  '.......11.......'
];

const SPRITE_DINO_DUCK_1 = [
  '................',
  '................',
  '................',
  '................',
  '1.......1111111.',
  '11.....110111111',
  '1111111111111111',
  '.111111111110000',
  '..1111111111110.',
  '...111111101....',
  '....11111.......',
  '....11..11......',
  '....1...........'
];

const SPRITE_DINO_DUCK_2 = [
  '................',
  '................',
  '................',
  '................',
  '1.......1111111.',
  '11.....110111111',
  '1111111111111111',
  '.111111111110000',
  '..1111111111110.',
  '...111111101....',
  '....11111.......',
  '.....11.1.......',
  '........11......'
];

const SPRITE_DOG_RUN_1 = [
  '.........11.....',
  '........111111..',
  '........1101111.',
  '1......111111111',
  '11....111111100.',
  '.11111111111....',
  '..1111111111....',
  '..111111111.....',
  '..11....11......',
  '.11......11.....'
];

const SPRITE_DOG_RUN_2 = [
  '.........11.....',
  '........111111..',
  '........1101111.',
  '.1.....111111111',
  '11....111111100.',
  '.11111111111....',
  '..1111111111....',
  '..111111111.....',
  '...11..11.......',
  '....11.11.......'
];

const SPRITE_DOG_DUCK = [
  '................',
  '................',
  '..........11....',
  '1........111111.',
  '1111111111101111',
  '.111111111111100',
  '..11.11..11.11..'
];

// Sprites multicolor de ARGOS (1=cian, 2=antena dorada, 3=ala violeta/rosa, 4=pañuelo vino, 5=ojo oscuro, 6=brillo blanco, 7=cola neón)
const SPRITE_ARGOS_RUN_1 = [
  '......22....22..',
  '.......1....1...',
  '......11111111..',
  '.....1165116511.',
  '...331155115511.',
  '..333.11111111..',
  '77.33..444444...',
  '777...11144111..',
  '.777..1111111...',
  '......11...11...',
  '......11....11..'
];

const SPRITE_ARGOS_RUN_2 = [
  '......22....22..',
  '.......1....1...',
  '......11111111..',
  '.....1165116511.',
  '....31155115511.',
  '...33311111111..',
  '77..33.444444...',
  '777...11144111..',
  '.777..1111111...',
  '.......11.11....',
  '........11.11...'
];

const SPRITE_ARGOS_DUCK = [
  '................',
  '........22...22.',
  '....333..1...1..',
  '77.3333.11111111',
  '777.33.116511651',
  '.777111144444111',
  '....11.11..11.11'
];

const PALETA_ARGOS = {
  '1': '#22D3EE',
  '2': '#FACC15',
  '3': '#E879F9',
  '4': '#881337',
  '5': '#0F172A',
  '6': '#FFFFFF',
  '7': '#38BDF8'
};

function drawArgosSprite(ctx, map, x, y, scale) {
  for (let row = 0; row < map.length; row++) {
    const line = map[row];
    for (let col = 0; col < line.length; col++) {
      const color = PALETA_ARGOS[line[col]];
      if (color) {
        ctx.fillStyle = color;
        ctx.fillRect(Math.round(x + col * scale), Math.round(y + row * scale), scale, scale);
      }
    }
  }
}

const SPRITE_PTERO_1 = [
  '....11..........',
  '...1111.........',
  '..110111...11...',
  '11111111111111..',
  '....111111111111',
  '......111111....',
  '.......11.......'
];

const SPRITE_PTERO_2 = [
  '................',
  '..110111........',
  '1111111111111...',
  '....111111111111',
  '.....1111111....',
  '......1111......',
  '.......11.......'
];

function drawPixelMap(ctx, map, x, y, scale, primaryColor, eyeBgColor) {
  for (let row = 0; row < map.length; row++) {
    const line = map[row];
    for (let col = 0; col < line.length; col++) {
      const ch = line[col];
      if (ch === '1') {
        ctx.fillStyle = primaryColor;
        ctx.fillRect(Math.round(x + col * scale), Math.round(y + row * scale), scale, scale);
      } else if (ch === '0') {
        ctx.fillStyle = eyeBgColor;
        ctx.fillRect(Math.round(x + col * scale), Math.round(y + row * scale), scale, scale);
      }
    }
  }
}

function drawCactus(ctx, x, groundY, variant, color) {
  ctx.fillStyle = color;
  if (variant === 'small') {
    // Un cactus pequeño con brazos
    ctx.fillRect(x + 6, groundY - 30, 6, 30);
    ctx.fillRect(x, groundY - 22, 4, 10);
    ctx.fillRect(x, groundY - 14, 6, 4);
    ctx.fillRect(x + 14, groundY - 25, 4, 11);
    ctx.fillRect(x + 12, groundY - 16, 6, 4);
  } else if (variant === 'tall') {
    // Cactus alto clásico
    ctx.fillRect(x + 8, groundY - 44, 8, 44);
    ctx.fillRect(x, groundY - 32, 5, 14);
    ctx.fillRect(x, groundY - 20, 8, 5);
    ctx.fillRect(x + 19, groundY - 36, 5, 15);
    ctx.fillRect(x + 16, groundY - 23, 8, 5);
  } else if (variant === 'double') {
    drawCactus(ctx, x, groundY, 'small', color);
    drawCactus(ctx, x + 20, groundY, 'tall', color);
  } else {
    // Triple cactus
    drawCactus(ctx, x, groundY, 'small', color);
    drawCactus(ctx, x + 18, groundY, 'tall', color);
    drawCactus(ctx, x + 40, groundY, 'small', color);
  }
}

function playRetroSound(audioCtxRef, type, muted) {
  if (muted) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') {
      ctx.resume();
    }
    const now = ctx.currentTime;

    if (type === 'jump') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.08);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.09);
    } else if (type === 'milestone') {
      const notes = [660, 880];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        gain.gain.setValueAtTime(0.07, now + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.12);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.12);
      });
    } else if (type === 'bonus') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(740, now);
      osc.frequency.setValueAtTime(988, now + 0.06);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    } else if (type === 'achievement') {
      const fanfare = [523.25, 659.25, 783.99, 1046.5];
      fanfare.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.07);
        gain.gain.setValueAtTime(0.085, now + idx * 0.07);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.16);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.07);
        osc.stop(now + idx * 0.07 + 0.16);
      });
    } else if (type === 'hit') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(200, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.22);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.24);
    }
  } catch {
    // Audio opcional si el navegador bloquea reproducción
  }
}

export function MinijuegoDino({ compact = false, onGameStart, onGameOver }) {
  const { esClaro, esMorado } = useTema();
  const { isLoggedIn } = useSesion();
  const canvasRef = useRef(null);
  const audioCtxRef = useRef(null);
  const rafRef = useRef(null);

  const [estadoJuego, setEstadoJuego] = useState('idle'); // 'idle' | 'running' | 'paused' | 'gameover'
  const [personaje, setPersonaje] = useState('argos');
  const [silenciado, setSilenciado] = useState(false);
  const [puntajeUI, setPuntajeUI] = useState(0);
  const [logrosResumen, setLogrosResumen] = useState(() => obtenerResumenLogros());
  const [logroToast, setLogroToast] = useState(null);
  const toastTimerRef = useRef(null);
  const [recordUI, setRecordUI] = useState(() => {
    if (!isLoggedIn) return 0;
    try {
      return Number(localStorage.getItem(HIGHSCORE_KEY) || 0);
    } catch {
      return 0;
    }
  });

  useEffect(() => {
    if (!isLoggedIn) {
      setRecordUI(0);
      gameRef.current.highScore = 0;
    } else {
      try {
        const saved = Number(localStorage.getItem(HIGHSCORE_KEY) || 0);
        setRecordUI(saved);
        gameRef.current.highScore = saved;
      } catch {
        setRecordUI(0);
      }
    }
  }, [isLoggedIn]);

  const mostrarCelebracionLogros = useCallback(
    (listaNuevos) => {
      setLogrosResumen(obtenerResumenLogros());
      if (!Array.isArray(listaNuevos) || listaNuevos.length === 0) return;
      const primero = listaNuevos[0];
      setLogroToast(
        listaNuevos.length > 1
          ? {
              icono: primero.icono,
              titulo: `${primero.titulo} (+${listaNuevos.length - 1} más)`
            }
          : { icono: primero.icono, titulo: primero.titulo }
      );
      playRetroSound(audioCtxRef, 'achievement', silenciado);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => {
        setLogroToast(null);
      }, 3600);
    },
    [silenciado]
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const gameRef = useRef({
    status: 'idle',
    score: 0,
    highScore: recordUI,
    speed: 6.4,
    distance: 0,
    lastMilestone: 0,
    flashTimer: 0,
    flashScoreValue: 0,
    nightMode: false,
    dino: {
      x: 54,
      y: 0, // relativo al suelo (0 = en suelo, negativo = en el aire)
      vy: 0,
      jumping: false,
      ducking: false,
      animTimer: 0,
      animFrame: 0
    },
    obstacles: [],
    bonuses: [],
    popups: [],
    clouds: [
      { x: 180, y: 38, w: 42 },
      { x: 460, y: 24, w: 54 },
      { x: 710, y: 52, w: 36 }
    ],
    stars: [
      { x: 120, y: 28 },
      { x: 290, y: 46 },
      { x: 520, y: 22 },
      { x: 680, y: 40 }
    ],
    pebbles: Array.from({ length: 24 }, (_, i) => ({
      x: i * 38 + (i % 3) * 9,
      w: (i % 3) + 2,
      yOff: (i % 2) * 4 + 4
    })),
    spawnCooldown: 55
  });
  const onGameStartRef = useRef(onGameStart);
  const onGameOverRef = useRef(onGameOver);
  onGameStartRef.current = onGameStart;
  onGameOverRef.current = onGameOver;

  const guardarRecord = useCallback((nuevoRecord) => {
    if (!isLoggedIn) return;
    setRecordUI(nuevoRecord);
    try {
      localStorage.setItem(HIGHSCORE_KEY, String(nuevoRecord));
    } catch {
      // Ignorar errores de almacenamiento
    }
  }, [isLoggedIn]);

  const reiniciarPartida = useCallback(() => {
    const g = gameRef.current;
    g.status = 'running';
    g.score = 0;
    g.speed = 6.4;
    g.distance = 0;
    g.lastMilestone = 0;
    g.flashTimer = 0;
    g.nightMode = false;
    g.dino = {
      x: 54,
      y: 0,
      vy: 0,
      jumping: false,
      ducking: false,
      animTimer: 0,
      animFrame: 0
    };
    g.obstacles = [];
    g.bonuses = [];
    g.popups = [];
    g.bonusesRun = 0;
    g.pterosDodgedRun = 0;
    g.spawnCooldown = 48;
    setPuntajeUI(0);
    setEstadoJuego('running');
    onGameStartRef.current?.();
    playRetroSound(audioCtxRef, 'jump', silenciado);
  }, [silenciado]);

  const saltar = useCallback(() => {
    const g = gameRef.current;
    if (g.status === 'idle' || g.status === 'gameover') {
      reiniciarPartida();
      return;
    }
    if (g.status !== 'running') return;
    if (!g.dino.jumping) {
      g.dino.vy = -12.6;
      g.dino.jumping = true;
      g.dino.ducking = false;
      playRetroSound(audioCtxRef, 'jump', silenciado);
    }
  }, [reiniciarPartida, silenciado]);

  const cortarSalto = useCallback(() => {
    const g = gameRef.current;
    if (g.status === 'running' && g.dino.jumping && g.dino.vy < -5.5) {
      g.dino.vy = -5.5;
    }
  }, []);

  const setAgachado = useCallback((activo) => {
    const g = gameRef.current;
    if (g.status !== 'running') return;
    g.dino.ducking = activo;
    if (activo && g.dino.jumping && g.dino.vy < 7) {
      g.dino.vy += 4.5; // Caída rápida estilo Chrome Dino
    }
  }, []);

  const alternarPausa = useCallback(() => {
    const g = gameRef.current;
    if (g.status === 'running') {
      g.status = 'paused';
      setEstadoJuego('paused');
    } else if (g.status === 'paused') {
      g.status = 'running';
      setEstadoJuego('running');
    }
  }, []);

  // Controles de teclado
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        saltar();
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        setAgachado(true);
      } else if (e.code === 'KeyP') {
        e.preventDefault();
        alternarPausa();
      }
    };

    const onKeyUp = (e) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        cortarSalto();
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        setAgachado(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [saltar, cortarSalto, setAgachado, alternarPausa]);

  // Bucle principal de animación y dibujo en Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    const W = 800;
    const H = compact ? 200 : 240;
    const groundY = H - 34;

    let lastTime = performance.now();

    const loop = (now) => {
      const dt = Math.min((now - lastTime) / 16.6667, 2.2); // normalizado a 60fps
      lastTime = now;

      const g = gameRef.current;

      // Colores adaptativos según tema + ciclo día/noche cada 700 pts
      const invertidoNoche = g.nightMode;
      let bg = esClaro ? '#F8FAFC' : esMorado ? '#170B12' : '#0F172A';
      let fg = esClaro ? '#334155' : esMorado ? '#FDF2F6' : '#E2E8F0';
      let accent = esClaro ? '#501228' : '#F27B91';
      let mutedLine = esClaro ? '#CBD5E1' : esMorado ? '#4A2036' : '#334155';

      if (invertidoNoche) {
        bg = esClaro ? '#0F172A' : '#F8FAFC';
        fg = esClaro ? '#E2E8F0' : '#1E293B';
        mutedLine = esClaro ? '#334155' : '#CBD5E1';
      }

      if (g.status === 'running') {
        // Dificultad progresiva: velocidad sube gradualmente por puntaje y por tramos de 250 pts
        const nivelDificultad = Math.floor(g.score / 250);
        g.speed = Math.min(17.5, 6.5 + g.score * 0.0065 + nivelDificultad * 0.45);
        g.distance += g.speed * 0.16 * dt;
        const nuevoScore = Math.floor(g.distance);

        if (nuevoScore !== g.score) {
          g.score = nuevoScore;
          setPuntajeUI(nuevoScore);

          // Ciclo día/noche cada 700 puntos (dura 250 puntos de noche)
          const modCiclo = nuevoScore % 950;
          g.nightMode = modCiclo >= 700;

          // Sonido y parpadeo cada 100 puntos
          const hito = Math.floor(nuevoScore / 100) * 100;
          if (hito > 0 && hito > g.lastMilestone) {
            g.lastMilestone = hito;
            g.flashTimer = 48;
            g.flashScoreValue = hito;
            playRetroSound(audioCtxRef, 'milestone', silenciado);
          }

          if (isLoggedIn && nuevoScore % 10 === 0) {
            const { recienDesbloqueados } = evaluarLogrosEnVivo({
              score: nuevoScore,
              uncommittedScore: nuevoScore,
              bonusesRun: g.bonusesRun || 0,
              uncommittedBonuses: g.bonusesRun || 0,
              pterosDodgedRun: g.pterosDodgedRun || 0
            });
            if (recienDesbloqueados.length > 0) {
              mostrarCelebracionLogros(recienDesbloqueados);
            }
          }
        }

        if (g.flashTimer > 0) {
          g.flashTimer -= dt;
        }

        // Física del personaje
        const d = g.dino;
        if (d.jumping) {
          d.vy += 0.68 * dt;
          d.y += d.vy * dt;
          if (d.y >= 0) {
            d.y = 0;
            d.vy = 0;
            d.jumping = false;
          }
        }

        d.animTimer += dt * (g.speed / 6.4);
        if (d.animTimer >= 5.5) {
          d.animTimer = 0;
          d.animFrame = d.animFrame === 0 ? 1 : 0;
        }

        // Nubes y piedras del suelo
        g.clouds.forEach((c) => {
          c.x -= g.speed * 0.22 * dt;
          if (c.x + c.w < -20) {
            c.x = W + 30 + Math.random() * 120;
            c.y = 20 + Math.random() * 48;
          }
        });

        g.pebbles.forEach((p) => {
          p.x -= g.speed * dt;
          if (p.x < -10) {
            p.x = W + Math.random() * 40;
          }
        });

        // Generación de obstáculos (dificultad progresiva)
        g.spawnCooldown -= dt;
        if (g.spawnCooldown <= 0) {
          const probAereo = Math.min(0.42, 0.22 + (g.score / 1500) * 0.2);
          const puedeAereo = g.score >= 160 && Math.random() < probAereo;
          if (puedeAereo) {
            // Pterodáctilo a 3 alturas posibles (bajo, medio para agacharse, alto)
            const alturas = [groundY - 26, groundY - 46, groundY - 72];
            const py = alturas[Math.floor(Math.random() * alturas.length)];
            g.obstacles.push({
              kind: 'ptero',
              x: W + 24,
              y: py,
              w: 44,
              h: 22,
              anim: 0
            });

            // Hueso amarillo más accesible en el carril del suelo cuando pasa un pterodáctilo alto/medio
            if (Math.random() < 0.35) {
              g.bonuses.push({
                x: W + 75,
                y: groundY - 40,
                w: 20,
                h: 15
              });
            }
          } else {
            const r = Math.random();
            let variant = 'small';
            let w = 18;
            let h = 30;
            if (r > 0.72 && g.score > 140) {
              variant = 'triple';
              w = 58;
              h = 44;
            } else if (r > 0.44) {
              variant = 'double';
              w = 42;
              h = 44;
            } else if (r > 0.2) {
              variant = 'tall';
              w = 24;
              h = 44;
            }
            g.obstacles.push({
              kind: 'cactus',
              variant,
              x: W + 24,
              y: groundY - h,
              w,
              h
            });

            // Hueso amarillo más frecuente y en posición segura/cómoda para recogerlo
            if (Math.random() < 0.55) {
              const enSueloSeguro = Math.random() < 0.45;
              g.bonuses.push({
                x: enSueloSeguro ? W + 115 + w : W + 24 + w * 0.5,
                y: enSueloSeguro ? groundY - 24 : groundY - 62,
                w: 22,
                h: 16
              });
            }
          }

          const minGap = Math.max(30, 72 - g.speed * 2.6);
          const extraGap = Math.max(16, 36 - g.speed * 1.1);
          g.spawnCooldown = minGap + Math.random() * extraGap;
        }

        // Mover obstáculos y evaluar colisión con hitbox justa
        const scale = 3;
        const isDuck = d.ducking && !d.jumping;
        const playerW = personaje === 'argos' ? 40 : personaje === 'perrito' ? 38 : isDuck ? 44 : 36;
        const playerH =
          personaje === 'argos'
            ? isDuck
              ? 21
              : 32
            : personaje === 'perrito'
              ? isDuck
                ? 20
                : 28
              : isDuck
                ? 24
                : 40;
        const playerX = d.x + 4;
        const playerY = groundY - playerH + d.y + 3;

        for (let i = g.obstacles.length - 1; i >= 0; i--) {
          const ob = g.obstacles[i];
          const velFactor = ob.kind === 'ptero' ? 1.12 : 1;
          ob.x -= g.speed * velFactor * dt;
          if (ob.kind === 'ptero') {
            ob.anim += 0.14 * dt;
          }

          // Hitbox ajustada con margen de tolerancia (4px) estilo arcade justo
          const ox = ob.x + 4;
          const oy = ob.y + 4;
          const ow = ob.w - 8;
          const oh = ob.h - 6;

          if (
            playerX < ox + ow &&
            playerX + playerW - 8 > ox &&
            playerY < oy + oh &&
            playerY + playerH - 4 > oy
          ) {
            g.status = 'gameover';
            setEstadoJuego('gameover');
            onGameOverRef.current?.(g.score);
            if (isLoggedIn) {
              const { recienDesbloqueados } = registrarFinPartidaLogros({
                score: g.score,
                bonusesRun: g.bonusesRun || 0,
                pterosDodgedRun: g.pterosDodgedRun || 0
              });
              mostrarCelebracionLogros(recienDesbloqueados);
              if (g.score > g.highScore) {
                g.highScore = g.score;
                guardarRecord(g.score);
              }
            }
            playRetroSound(audioCtxRef, 'hit', silenciado);
            break;
          }

          // Contabilizar pterodáctilo esquivado por debajo o agachándose
          if (ob.kind === 'ptero' && !ob.counted && ob.x + ob.w < playerX) {
            ob.counted = true;
            if (isLoggedIn && (!d.jumping || isDuck)) {
              g.pterosDodgedRun = (g.pterosDodgedRun || 0) + 1;
              const { recienDesbloqueados } = evaluarLogrosEnVivo({
                score: g.score,
                uncommittedScore: g.score,
                bonusesRun: g.bonusesRun || 0,
                uncommittedBonuses: g.bonusesRun || 0,
                pterosDodgedRun: g.pterosDodgedRun
              });
              if (recienDesbloqueados.length > 0) {
                mostrarCelebracionLogros(recienDesbloqueados);
              }
            }
          }

          if (ob.x + ob.w < -40) {
            g.obstacles.splice(i, 1);
          }
        }

        // Mover bonificaciones (imán suave + hitbox amplia para recoger huesos amarillos fácil)
        for (let i = g.bonuses.length - 1; i >= 0; i--) {
          const bn = g.bonuses[i];
          bn.x -= g.speed * dt;

          const playerCx = playerX + playerW * 0.5;
          const playerCy = playerY + playerH * 0.5;
          const boneCx = bn.x + bn.w * 0.5;
          const boneCy = bn.y + bn.h * 0.5;
          const dist = Math.hypot(playerCx - boneCx, playerCy - boneCy);
          if (dist < 75) {
            bn.x += (playerCx - boneCx) * 0.22 * dt;
            bn.y += (playerCy - boneCy) * 0.22 * dt;
          }

          const pickupPad = 24;
          if (
            playerX < bn.x + bn.w + pickupPad &&
            playerX + playerW > bn.x - pickupPad &&
            playerY < bn.y + bn.h + pickupPad &&
            playerY + playerH > bn.y - pickupPad
          ) {
            g.distance += 25;
            g.score = Math.floor(g.distance);
            g.bonusesRun = (g.bonusesRun || 0) + 1;
            setPuntajeUI(g.score);
            g.popups.push({ x: bn.x, y: bn.y, life: 36 });
            playRetroSound(audioCtxRef, 'bonus', silenciado);
            if (isLoggedIn) {
              const { recienDesbloqueados } = evaluarLogrosEnVivo({
                score: g.score,
                uncommittedScore: g.score,
                bonusesRun: g.bonusesRun,
                uncommittedBonuses: g.bonusesRun,
                pterosDodgedRun: g.pterosDodgedRun || 0
              });
              if (recienDesbloqueados.length > 0) {
                mostrarCelebracionLogros(recienDesbloqueados);
              }
            }
            g.bonuses.splice(i, 1);
            continue;
          }

          if (bn.x + bn.w < -20) {
            g.bonuses.splice(i, 1);
          }
        }

        // Popups flotantes +25
        for (let i = g.popups.length - 1; i >= 0; i--) {
          g.popups[i].y -= 0.7 * dt;
          g.popups[i].life -= dt;
          if (g.popups[i].life <= 0) {
            g.popups.splice(i, 1);
          }
        }

        void scale;
      }

      // ================= DIBUJO =================
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Luna y estrellas en ciclo nocturno
      if (invertidoNoche) {
        ctx.fillStyle = mutedLine;
        g.stars.forEach((st) => {
          ctx.fillRect(st.x, st.y, 3, 3);
          ctx.fillRect(st.x - 2, st.y + 1, 7, 1);
        });
        ctx.beginPath();
        ctx.arc(W - 95, 42, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(W - 89, 39, 11, 0, Math.PI * 2);
        ctx.fill();
      }

      // Nubes pixel-art suaves
      ctx.fillStyle = mutedLine;
      g.clouds.forEach((c) => {
        ctx.fillRect(Math.round(c.x), Math.round(c.y), c.w, 6);
        ctx.fillRect(Math.round(c.x + 8), Math.round(c.y - 5), c.w - 16, 5);
      });

      // Suelo y piedritas estilo Chrome Dino
      ctx.fillStyle = mutedLine;
      ctx.fillRect(0, groundY, W, 2);
      g.pebbles.forEach((p) => {
        ctx.fillRect(Math.round(p.x), groundY + p.yOff, p.w * 2, 2);
      });

      // Bonificaciones doradas (huesitos / premios)
      g.bonuses.forEach((bn) => {
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(Math.round(bn.x + 3), Math.round(bn.y + 3), 10, 4);
        ctx.fillRect(Math.round(bn.x), Math.round(bn.y + 1), 4, 3);
        ctx.fillRect(Math.round(bn.x), Math.round(bn.y + 6), 4, 3);
        ctx.fillRect(Math.round(bn.x + 12), Math.round(bn.y + 1), 4, 3);
        ctx.fillRect(Math.round(bn.x + 12), Math.round(bn.y + 6), 4, 3);
      });

      // Obstáculos
      g.obstacles.forEach((ob) => {
        if (ob.kind === 'cactus') {
          drawCactus(ctx, Math.round(ob.x), groundY, ob.variant, fg);
        } else {
          const spritePtero = Math.floor(ob.anim) % 2 === 0 ? SPRITE_PTERO_1 : SPRITE_PTERO_2;
          drawPixelMap(ctx, spritePtero, ob.x, ob.y, 3, accent, bg);
        }
      });

      // Personaje (Argos, Dino clásico o Perrito GAM)
      const d = g.dino;
      const isDuck = d.ducking && !d.jumping;
      if (personaje === 'argos') {
        const spriteArgos = isDuck
          ? SPRITE_ARGOS_DUCK
          : d.jumping
            ? SPRITE_ARGOS_RUN_1
            : d.animFrame === 0
              ? SPRITE_ARGOS_RUN_1
              : SPRITE_ARGOS_RUN_2;
        const spriteH = spriteArgos.length * 3;
        drawArgosSprite(ctx, spriteArgos, d.x, groundY - spriteH + d.y, 3);
      } else if (personaje === 'perrito') {
        const spriteDog = isDuck
          ? SPRITE_DOG_DUCK
          : d.jumping
            ? SPRITE_DOG_RUN_1
            : d.animFrame === 0
              ? SPRITE_DOG_RUN_1
              : SPRITE_DOG_RUN_2;
        const spriteH = spriteDog.length * 3;
        drawPixelMap(ctx, spriteDog, d.x, groundY - spriteH + d.y, 3, accent, bg);
      } else {
        let spriteDino = SPRITE_DINO_IDLE;
        if (g.status === 'running') {
          if (isDuck) {
            spriteDino = d.animFrame === 0 ? SPRITE_DINO_DUCK_1 : SPRITE_DINO_DUCK_2;
          } else if (!d.jumping) {
            spriteDino = d.animFrame === 0 ? SPRITE_DINO_RUN_1 : SPRITE_DINO_RUN_2;
          }
        }
        const spriteH = spriteDino.length * 3;
        drawPixelMap(ctx, spriteDino, d.x, groundY - spriteH + d.y, 3, fg, bg);
      }

      // Popups +25
      ctx.font = 'bold 12px monospace';
      ctx.fillStyle = '#F59E0B';
      g.popups.forEach((pop) => {
        ctx.fillText('+25', Math.round(pop.x), Math.round(pop.y));
      });

      // Marcador superior derecho estilo Chrome: HI 00000  00000
      ctx.font = 'bold 15px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
      ctx.textAlign = 'right';
      const hiStr = String(g.highScore).padStart(5, '0');
      const mostrarScore =
        g.flashTimer > 0
          ? Math.floor(g.flashTimer / 6) % 2 === 0
            ? String(g.flashScoreValue).padStart(5, '0')
            : ''
          : String(g.score).padStart(5, '0');

      ctx.fillStyle = mutedLine;
      ctx.fillText(`HI ${hiStr}`, W - 88, 28);
      if (mostrarScore) {
        ctx.fillStyle = fg;
        ctx.fillText(mostrarScore, W - 20, 28);
      }
      ctx.textAlign = 'left';

      // Mensajes superpuestos sobre el canvas
      if (g.status === 'idle') {
        ctx.fillStyle = fg;
        ctx.font = 'bold 15px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Presiona ESPACIO, ↑ o toca la pista para correr', W / 2, H / 2 - 8);
        ctx.font = '12px system-ui, sans-serif';
        ctx.fillStyle = accent;
        ctx.fillText('Esquiva cactus y pterodáctilos • Atrapa huesitos dorados (+25)', W / 2, H / 2 + 14);
        ctx.textAlign = 'left';
      } else if (g.status === 'paused') {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 18px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('JUEGO EN PAUSA (P)', W / 2, H / 2);
        ctx.textAlign = 'left';
      } else if (g.status === 'gameover') {
        ctx.fillStyle = fg;
        ctx.font = 'bold 19px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('G A M E   O V E R', W / 2, H / 2 - 14);
        ctx.font = '13px system-ui, sans-serif';
        ctx.fillStyle = accent;
        ctx.fillText('Presiona ESPACIO o clic para volver a intentar', W / 2, H / 2 + 12);
        ctx.textAlign = 'left';
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [compact, esClaro, esMorado, guardarRecord, isLoggedIn, mostrarCelebracionLogros, personaje, silenciado]);

  return (
    <div className="space-y-3 select-none">
      {!isLoggedIn && (
        <div className="p-3 rounded-2xl bg-amber-500/12 border border-amber-500/35 text-xs flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span>Necesitas iniciar sesión para guardar tu récord, puntos y logros.</span>
          </span>
          <Link
            to="/acceso"
            className="px-3 py-1.5 rounded-xl bg-[#501228] text-white font-bold hover:bg-[#6E1E3A] transition-colors"
          >
            Iniciar sesión
          </Link>
        </div>
      )}
      {/* Barra de controles superior */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="hidden">
            <button
              type="button"
              onClick={() => setPersonaje('argos')}
              className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                personaje === 'argos'
                  ? 'bg-cyan-600 text-white shadow-xs'
                  : 'opacity-75 hover:opacity-100'
              }`}
            >
              ✨ Argos
            </button>
            <button
              type="button"
              onClick={() => setPersonaje('dino')}
              className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                personaje === 'dino'
                  ? 'bg-[#501228] text-white shadow-xs'
                  : 'opacity-75 hover:opacity-100'
              }`}
            >
              🦖 Dino Clásico
            </button>
            <button
              type="button"
              onClick={() => setPersonaje('perrito')}
              className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                personaje === 'perrito'
                  ? 'bg-[#501228] text-white shadow-xs'
                  : 'opacity-75 hover:opacity-100'
              }`}
            >
              🐕 Perrito GAM
            </button>
          </div>

          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-mono font-bold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/25">
            <Trophy className="w-3.5 h-3.5" />
            {isLoggedIn ? `Récord: ${String(recordUI).padStart(5, '0')}` : 'Récord: inicia sesión'}
          </span>

          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-semibold bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border border-cyan-500/25">
            <Award className="w-3.5 h-3.5" />
            {isLoggedIn ? `Logros: ${logrosResumen.desbloqueadosCount}/${logrosResumen.totalCount}` : 'Logros: bloqueados'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {estadoJuego === 'running' || estadoJuego === 'paused' ? (
            <button
              type="button"
              onClick={alternarPausa}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              {estadoJuego === 'paused' ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              <span>{estadoJuego === 'paused' ? 'Reanudar' : 'Pausar'}</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={reiniciarPartida}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#501228] text-white hover:bg-[#6E1E3A] transition-colors cursor-pointer"
          >
            {estadoJuego === 'gameover' ? <RotateCcw className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{estadoJuego === 'gameover' ? 'Jugar de nuevo' : estadoJuego === 'running' ? 'Reiniciar' : 'Iniciar'}</span>
          </button>

          <button
            type="button"
            onClick={() => setSilenciado((s) => !s)}
            aria-label={silenciado ? 'Activar sonido' : 'Silenciar sonido'}
            className="p-2 rounded-xl border border-slate-200 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            {silenciado ? <VolumeX className="w-4 h-4 opacity-70" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Pista Canvas estilo Chrome Dino */}
      <div
        onPointerDown={(e) => {
          e.preventDefault();
          saltar();
        }}
        onPointerUp={cortarSalto}
        role="application"
        aria-label="Minijuego arcade estilo Dinosaurio de Chrome"
        className="relative rounded-2xl overflow-hidden border-2 border-slate-200/90 dark:border-white/15 shadow-sm cursor-pointer touch-none"
      >
        {logroToast && (
          <div className="pointer-events-none absolute top-3 left-3 z-10 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#071927]/95 text-cyan-100 border border-cyan-400/60 shadow-lg text-xs font-bold animate-bounce">
            <span className="text-base">{logroToast.icono}</span>
            <div>
              <span className="block text-[10px] uppercase tracking-wider text-amber-300">
                ¡Logro desbloqueado!
              </span>
              <span>{logroToast.titulo}</span>
            </div>
          </div>
        )}
        <canvas
          ref={canvasRef}
          width={800}
          height={compact ? 200 : 240}
          className="w-full h-auto block"
        />
      </div>

      {/* Controles táctiles para móvil + guía rápida */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 sm:hidden w-full">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              saltar();
            }}
            onPointerUp={cortarSalto}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl font-bold bg-[#501228] text-white active:scale-98"
          >
            <ArrowUp className="w-4 h-4" />
            <span>Saltar</span>
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              setAgachado(true);
            }}
            onPointerUp={() => setAgachado(false)}
            onPointerLeave={() => setAgachado(false)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl font-bold border border-slate-300 dark:border-white/20"
          >
            <ArrowDown className="w-4 h-4" />
            <span>Agacharse</span>
          </button>
        </div>

        <p className="text-[11px] opacity-70">
          Controles: <kbd className="px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10 font-mono">Espacio</kbd> /{' '}
          <kbd className="px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10 font-mono">↑</kbd> saltar &bull;{' '}
          <kbd className="px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10 font-mono">↓</kbd> agacharse / caída rápida &bull;{' '}
          <kbd className="px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10 font-mono">P</kbd> pausa
        </p>

        <span className="text-[11px] font-mono opacity-75">
          Puntos actuales: <strong>{String(puntajeUI).padStart(5, '0')}</strong>
        </span>
      </div>
    </div>
  );
}

export default MinijuegoDino;
