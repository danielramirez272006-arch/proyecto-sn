import React, { useState } from 'react';
import {
  Search,
  Sparkles,
  MapPin,
  ExternalLink,
  Clock,
  PawPrint,
  CheckCircle2,
  Loader2,
  AlertTriangle,
  Globe,
} from 'lucide-react';
import { api } from '../shared/services/api-client';
import { useIdioma } from '../context/IdiomaContext';
import { useTema } from '../context/TemaContext';
import { Button } from './ui/Button';

const SUGERENCIAS_RAPIDAS = [
  'Café pet-friendly con terraza en Barrio Escalante',
  'Restaurante tranquilo con jardín en Escazú para perro grande',
  'Brunch o cafetería en Heredia o Santo Domingo',
  'Restaurante familiar con terraza techada en Curridabat',
];

export function BuscadorIARestaurantes() {
  const { idioma } = useIdioma();
  const { esClaro, esMorado } = useTema();
  const [consulta, setConsulta] = useState('');
  const [soloPetFriendly, setSoloPetFriendly] = useState(true);
  const [buscando, setBuscando] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [error, setError] = useState('');

  const ejecutarBusqueda = async (texto) => {
    const q = String(texto ?? consulta).trim();
    if (!q) return;
    setConsulta(q);
    setError('');
    setBuscando(true);
    try {
      const data = await api.post('/places/ai-search', {
        query: q,
        pet_friendly: soloPetFriendly,
        language: idioma,
        limit: 5,
      });
      setResultado(data);
    } catch (err) {
      setError(err?.message || 'No se pudo completar la búsqueda inteligente. Intenta de nuevo.');
    } finally {
      setBuscando(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    ejecutarBusqueda(consulta);
  };

  const contenedorClase = esClaro
    ? 'bg-white/95 border-[#E9D3DD] text-[#351324]'
    : esMorado
    ? 'bg-[#260D1A]/90 border-[#F27B91]/20 text-[#FDF2F6]'
    : 'bg-[#0F172A]/90 border-white/10 text-[#F1F5F9]';

  const cardClase = esClaro
    ? 'bg-[#FDF7FA] border-[#E9D3DD] hover:border-[#55152D]/40'
    : esMorado
    ? 'bg-[#351324]/70 border-[#F27B91]/20 hover:border-[#F27B91]/45'
    : 'bg-[#162032]/85 border-white/10 hover:border-[#F27B91]/40';

  return (
    <section className={`rounded-3xl border p-5 sm:p-6 shadow-xl backdrop-blur-md space-y-5 ${contenedorClase}`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#55152D]/20 text-[#F27B91] border border-[#F27B91]/30">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Buscador IA · Verificado en Google</span>
          </div>
          <h2 className="font-serif text-xl sm:text-2xl font-bold">
            Encuentra restaurantes reales y abiertos en Costa Rica
          </h2>
          <p className="text-xs sm:text-sm opacity-75">
            Pregunta en lenguaje natural y Gemini verificará opciones reales en Google con enlace directo a fotos y mapa.
          </p>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer shrink-0">
          <input
            type="checkbox"
            checked={soloPetFriendly}
            onChange={(e) => setSoloPetFriendly(e.target.checked)}
            className="rounded accent-[#55152D]"
          />
          <PawPrint className="w-3.5 h-3.5 text-[#F27B91]" />
          <span>Priorizar pet-friendly</span>
        </label>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-50 pointer-events-none" />
          <input
            type="text"
            value={consulta}
            onChange={(e) => setConsulta(e.target.value)}
            placeholder="Ej. Café tranquilo con terraza techada en Barrio Escalante para ir con mi perro..."
            className={`w-full pl-10 pr-4 py-3 rounded-2xl border text-sm outline-none transition-colors ${
              esClaro
                ? 'bg-white border-[#E2C6D4] text-[#351324] placeholder:text-[#8E6D7D] focus:border-[#55152D]'
                : 'bg-[#090D14]/70 border-white/15 text-white placeholder:text-[#94A3B8] focus:border-[#F27B91]'
            }`}
          />
        </div>
        <Button
          type="submit"
          disabled={buscando || !consulta.trim()}
          className="bg-[#55152D] hover:bg-[#6E1E3A] text-white px-6 py-3 rounded-2xl shrink-0"
        >
          {buscando ? <Loader2 className="w-4 h-4 animate-spin mr-1.5" /> : <Sparkles className="w-4 h-4 mr-1.5" />}
          {buscando ? 'Verificando en Google...' : 'Buscar con IA'}
        </Button>
      </form>

      <div className="flex flex-wrap gap-2">
        {SUGERENCIAS_RAPIDAS.map((chip) => (
          <button
            key={chip}
            type="button"
            disabled={buscando}
            onClick={() => ejecutarBusqueda(chip)}
            className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
              esClaro
                ? 'bg-[#FDF2F6] border-[#E9D3DD] text-[#55152D] hover:bg-[#F7DCE8]'
                : 'bg-white/5 border-white/10 text-[#E2E8F0] hover:bg-white/10'
            }`}
          >
            {chip}
          </button>
        ))}
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-200 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {resultado && (
        <div className="space-y-4 pt-2 border-t border-white/10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium">{resultado.summary}</p>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {resultado.grounded ? 'Verificado en vivo con Google Search' : resultado.provider}
            </span>
          </div>

          {Array.isArray(resultado.places) && resultado.places.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {resultado.places.map((lugar) => (
                <article
                  key={lugar.id || lugar.name}
                  className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-colors ${cardClase}`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#F27B91]">
                          {lugar.category}
                        </span>
                        <h3 className="font-serif font-bold text-base leading-snug">{lugar.name}</h3>
                      </div>
                      <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                        <PawPrint className="w-2.5 h-2.5" />
                        {lugar.pet_friendly_status}
                      </span>
                    </div>

                    <p className="text-xs opacity-80 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#F27B91] shrink-0" />
                      <span>{lugar.zone}</span>
                    </p>

                    <p className="text-xs leading-relaxed opacity-90">{lugar.why_recommended}</p>
                  </div>

                  <div className="pt-2.5 border-t border-white/10 space-y-2">
                    <div className="flex items-center justify-between text-[11px] opacity-75">
                      <span className="flex items-center gap-1 truncate">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span className="truncate">{lugar.schedule_hint}</span>
                      </span>
                      <span className="font-semibold shrink-0">{lugar.estimated_budget_crc}</span>
                    </div>

                    <a
                      href={lugar.google_maps_url}
                      target="_blank"
                      rel="noreferrer"
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[#55152D] hover:bg-[#6E1E3A] text-white transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Ver fotos y ubicación en Google Maps</span>
                    </a>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="text-xs opacity-75">No se encontraron lugares para esa consulta. Intenta con otra zona o tipo de restaurante.</p>
          )}

          {Array.isArray(resultado.sources) && resultado.sources.length > 0 && (
            <div className="pt-2 flex flex-wrap items-center gap-2 text-[11px] opacity-75">
              <span className="inline-flex items-center gap-1 font-semibold">
                <Globe className="w-3 h-3" />
                Fuentes verificadas:
              </span>
              {resultado.sources.slice(0, 4).map((src) => (
                <a
                  key={src.uri}
                  href={src.uri}
                  target="_blank"
                  rel="noreferrer"
                  className="underline hover:text-[#F27B91] truncate max-w-[200px]"
                >
                  {src.title}
                </a>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
