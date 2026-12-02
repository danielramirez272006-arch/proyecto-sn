import React from 'react';
import { Gamepad2, Sparkles, WifiOff, Zap, ShieldCheck } from 'lucide-react';
import { PageWrapper } from '../components/PageWrapper';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { MinijuegoDino } from '../components/MinijuegoDino';
import { useTema } from '../context/TemaContext';

export function MinijuegoPage() {
  const { esClaro, esMorado } = useTema();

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
              Argos, Dino &amp; Perrito Runner
            </h1>
            <p className="text-sm opacity-75 max-w-2xl">
              Inspirado en el clásico dinosaurio de Google Chrome. Corre y planea con ARGOS (tu compañero en Synodos), el T-Rex pixel-art original o el Perrito GAM; esquiva cactus y pterodáctilos y supera tu récord local.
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
          <MinijuegoDino />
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
