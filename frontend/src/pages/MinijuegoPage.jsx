import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Gamepad2, Sparkles, WifiOff, Zap, ShieldCheck, Coins, Award, CheckCircle2, Lock } from 'lucide-react';
import { PageWrapper } from '../components/PageWrapper';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { MinijuegoDino } from '../components/MinijuegoDino';
import { useTema } from '../context/TemaContext';
import { useSesion } from '../context/SesionContext';
import { api } from '../shared/services/api-client';
import { obtenerResumenLogros } from '../shared/services/dino-achievements';

export function MinijuegoPage() {
  const { esClaro, esMorado } = useTema();
  const { isLoggedIn } = useSesion();
  const runTokenRef = useRef(null);
  const [balance, setBalance] = useState(null);
  const [rewardMessage, setRewardMessage] = useState('');
  const [rewards, setRewards] = useState([]);
  const [resumenLogros, setResumenLogros] = useState(() => obtenerResumenLogros());
  const [filtroLogros, setFiltroLogros] = useState('todos'); // 'todos' | 'desbloqueados' | 'pendientes'

  useEffect(() => {
    const actualizarLogros = () => setResumenLogros(obtenerResumenLogros());
    window.addEventListener('gotox:logros-dino', actualizarLogros);
    return () => window.removeEventListener('gotox:logros-dino', actualizarLogros);
  }, []);

  useEffect(() => {
    let active = true;
    if (isLoggedIn) {
      api.get('/rewards/catalog', { silent: true })
        .then((result) => {
          if (!active) return;
          setBalance(Number(result?.balance || 0));
          setRewards(Array.isArray(result?.rewards) ? result.rewards : []);
        })
        .catch(() => { if (active) setBalance(null); });
    } else {
      setBalance(null);
      setRewards([]);
      runTokenRef.current = null;
    }
    return () => { active = false; };
  }, [isLoggedIn]);

  const iniciarPartida = useCallback(async () => {
    runTokenRef.current = null;
    setRewardMessage(isLoggedIn ? 'Partida iniciada: alcanza 100 puntos y juega al menos 10 segundos.' : 'Inicia sesión para guardar Huellitas en tu cuenta.');
    if (!isLoggedIn) return;
    try {
      const result = await api.post('/rewards/game/start', {}, { silent: true });
      runTokenRef.current = result?.run_token || null;
    } catch {
      setRewardMessage('No pudimos conectar con recompensas. Puedes jugar de todas formas.');
    }
  }, [isLoggedIn]);

  const terminarPartida = useCallback(async (score) => {
    const runToken = runTokenRef.current;
    runTokenRef.current = null;
    if (!runToken) {
      if (isLoggedIn) setRewardMessage('No se pudo validar esta partida para las Huellitas. Inicia otra con conexión.');
      return;
    }
    try {
      const result = await api.post('/rewards/game/claim', { run_token: runToken, score }, { silent: true });
      setBalance(Number(result?.balance || 0));
      setRewardMessage(result?.message || 'Recompensa actualizada.');
    } catch (err) {
      setRewardMessage(err?.message || 'No pudimos actualizar tu recompensa.');
    }
  }, [isLoggedIn]);

  const canjearPremio = useCallback(async (rewardCode) => {
    try {
      const result = await api.post('/rewards/redeem', { reward_code: rewardCode }, { silent: true });
      setBalance(Number(result?.balance || 0));
      const catalog = await api.get('/rewards/catalog', { silent: true });
      setRewards(Array.isArray(catalog?.rewards) ? catalog.rewards : []);
      setRewardMessage(result?.message || 'Premio actualizado.');
    } catch (err) {
      setRewardMessage(err?.message || 'No pudimos canjear el premio.');
    }
  }, []);

  return (
    <PageWrapper>
      <div className="max-w-[1040px] mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-16 space-y-6">
        {/* Encabezado estilo editorial consistente con el resto del sitio */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="info">
                <span className="inline-flex items-center gap-1.5">
                  <Gamepad2 className="w-3.5 h-3.5" />
                  Arcade Pet-OS
                </span>
              </Badge>
              <span className="inline-flex items-center gap-1 text-xs font-medium opacity-75">
                <WifiOff className="w-3.5 h-3.5" />
                Funciona 100% sin conexión
              </span>
            </div>
            <h1
              className={`font-serif text-3xl sm:text-4xl font-black tracking-tight ${
                esClaro ? 'text-[#111827]' : esMorado ? 'text-[#FDF2F6]' : 'text-white'
              }`}
            >
              ARGOS Runner
            </h1>
            <p className="text-sm opacity-75 max-w-2xl">
              Corre y planea con ARGOS, la mascota oficial de Synodos. Esquiva obstáculos, supera tu récord y gana Huellitas para desbloquear premios.
            </p>
          </div>
        </div>

        {/* Tarjeta principal del juego */}
        <Card
          className={`p-5 sm:p-7 rounded-3xl border shadow-sm ${
            esClaro
              ? 'bg-white border-slate-200/90'
              : esMorado
                ? 'bg-[#180A14] border-[#F27B91]/25'
                : 'bg-[#111827] border-white/10'
          }`}
        >
          <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Coins className="h-4 w-4 text-amber-500" />
              <span>{'Huellitas ' + (balance === null ? (isLoggedIn ? '—' : '• inicia sesión para acumular') : '• ' + balance)}</span>
            </div>
            <p className="text-xs opacity-70">
              {rewardMessage || (isLoggedIn ? 'Gana 10 Huellitas una vez al día con una partida de 100 puntos.' : 'Juega sin cuenta; inicia sesión para recibir recompensas.')}
            </p>
          </div>
          {isLoggedIn && rewards.map((reward) => (
            <div key={reward.code} className="mb-5 flex flex-col gap-3 rounded-2xl border border-amber-300/60 bg-amber-50/70 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-amber-300/20 dark:bg-amber-950/20">
              <div className="flex items-start gap-3">
                <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
                <div>
                  <p className="text-sm font-bold">{reward.name}</p>
                  <p className="text-xs opacity-70">{reward.description} · {reward.cost} Huellitas</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => canjearPremio(reward.code)}
                disabled={reward.unlocked || balance < reward.cost}
                className="rounded-xl bg-[#501228] px-4 py-2 text-xs font-bold text-white transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
              >
                {reward.unlocked ? 'Desbloqueada' : balance < reward.cost ? 'Aún no alcanza' : 'Canjear'}
              </button>
            </div>
          ))}
          <MinijuegoDino onGameStart={iniciarPartida} onGameOver={terminarPartida} />
        </Card>

        {/* Vitrina de Logros y Progreso de ARGOS Runner */}
        <Card
          className={`p-5 sm:p-6 rounded-3xl border shadow-sm space-y-5 ${
            esClaro
              ? 'bg-white border-slate-200/90'
              : esMorado
                ? 'bg-[#180A14] border-[#F27B91]/25'
                : 'bg-[#111827] border-white/10'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-cyan-500" />
                <h2 className="font-serif text-xl sm:text-2xl font-bold">
                  Logros de ARGOS Runner
                </h2>
                <Badge variant="info">
                  {resumenLogros.desbloqueadosCount}/{resumenLogros.totalCount}
                </Badge>
              </div>
              <p className="text-xs opacity-75">
                Partidas jugadas: <strong>{resumenLogros.stats.totalRuns || 0}</strong> &bull; Distancia total:{' '}
                <strong>{resumenLogros.stats.totalScore || 0} pts</strong> &bull; Premios dorados:{' '}
                <strong>{resumenLogros.stats.totalBonuses || 0}</strong>
              </p>
            </div>

            <div className="inline-flex rounded-xl p-1 border border-slate-200/80 dark:border-white/10 bg-slate-100/80 dark:bg-white/5 text-xs self-start sm:self-auto">
              {[
                { id: 'todos', label: 'Todos' },
                { id: 'desbloqueados', label: 'Desbloqueados' },
                { id: 'pendientes', label: 'Pendientes' }
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFiltroLogros(f.id)}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                    filtroLogros === f.id
                      ? 'bg-[#501228] text-white shadow-2xs'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Barra global de completitud */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span>Progreso general de vitrina</span>
              <span className="font-mono">
                {Math.round((resumenLogros.desbloqueadosCount / resumenLogros.totalCount) * 100)}%
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-200/80 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#501228] via-cyan-500 to-emerald-400 transition-all duration-300"
                style={{
                  width: `${Math.round((resumenLogros.desbloqueadosCount / resumenLogros.totalCount) * 100)}%`
                }}
              />
            </div>
          </div>

          {/* Cuadrícula de logros */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {resumenLogros.items
              .filter((item) => {
                if (filtroLogros === 'desbloqueados') return item.desbloqueado;
                if (filtroLogros === 'pendientes') return !item.desbloqueado;
                return true;
              })
              .map((logro) => (
                <div
                  key={logro.id}
                  className={`p-4 rounded-2xl border flex flex-col justify-between gap-3 transition-all ${
                    logro.desbloqueado
                      ? 'border-cyan-400/50 bg-cyan-500/[0.07] dark:bg-cyan-500/10 shadow-2xs'
                      : 'border-slate-200/80 dark:border-white/10 bg-slate-50/60 dark:bg-white/[0.02] opacity-80'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl border ${
                          logro.desbloqueado
                            ? 'bg-cyan-500/15 border-cyan-400/40'
                            : 'bg-slate-200/80 dark:bg-white/10 border-slate-300/60 dark:border-white/15 opacity-70'
                        }`}
                      >
                        {logro.icono}
                      </span>
                      {logro.desbloqueado ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30">
                          <CheckCircle2 className="w-3 h-3" />
                          Logrado
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-200/70 dark:bg-white/10 opacity-75">
                          <Lock className="w-3 h-3" />
                          {logro.categoria}
                        </span>
                      )}
                    </div>

                    <div>
                      <h3 className="font-bold text-sm leading-snug">{logro.titulo}</h3>
                      <p className="text-[11px] opacity-75 leading-relaxed mt-0.5">{logro.descripcion}</p>
                    </div>
                  </div>

                  <div className="space-y-1 pt-1">
                    <div className="flex items-center justify-between text-[10px] font-mono opacity-75">
                      <span>
                        {logro.valorActual} / {logro.meta}
                      </span>
                      <span>{logro.porcentaje}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          logro.desbloqueado ? 'bg-emerald-500' : 'bg-cyan-500'
                        }`}
                        style={{ width: `${logro.porcentaje}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </Card>

        {/* Tarjetas informativas de mecánicas */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="p-4 rounded-2xl space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#501228] dark:text-[#F27B91]">
              <Zap className="w-4 h-4" />
              <span>Velocidad &amp; Ciclo Día/Noche</span>
            </div>
            <p className="text-xs opacity-75 leading-relaxed">
              La pista acelera progresivamente conforme sumas distancia. Al alcanzar 700 puntos el cielo cambia a modo nocturno con estrellas y luna, igual que en Chrome.
            </p>
          </Card>

          <Card className="p-4 rounded-2xl space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#501228] dark:text-[#F27B91]">
              <Sparkles className="w-4 h-4" />
              <span>Aves &amp; Premios Dorados</span>
            </div>
            <p className="text-xs opacity-75 leading-relaxed">
              A partir de los 220 puntos aparecen pterodáctilos a tres alturas distintas. Atrapa los huesitos dorados en el aire para sumar +25 puntos instantáneos.
            </p>
          </Card>

          <Card className="p-4 rounded-2xl space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#501228] dark:text-[#F27B91]">
              <ShieldCheck className="w-4 h-4" />
              <span>Modo Offline Automático</span>
            </div>
            <p className="text-xs opacity-75 leading-relaxed">
              Si tu navegador pierde conexión a internet en cualquier pantalla, aparecerá un acceso directo para abrir esta pista sin perder tu trabajo.
            </p>
          </Card>
        </div>
      </div>
    </PageWrapper>
  );
}

export default MinijuegoPage;
