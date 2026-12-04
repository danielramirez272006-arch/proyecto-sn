import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useReducedMotion } from 'motion/react';
import { TERRAZAS } from '../data/terrazas';
import { PageWrapper } from '../components/PageWrapper';
import { BuscadorIARestaurantes } from '../components/BuscadorIARestaurantes';
import { useTelemetria } from '../hooks/useTelemetria';
import { useTema } from '../context/TemaContext';
import { useIdioma } from '../context/IdiomaContext';
import {
  MapPin,
  Volume2,
  Thermometer,
  Compass,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Crosshair,
  Search,
  Layers,
  Navigation,
  AlertTriangle,
  X
} from 'lucide-react';
import { obtenerTokensMapa } from '../features/mapa/temaMapa';
import {
  adaptarTerrazaDemo,
  adaptarLugarExterno,
  filtrarLugares,
  ordenarLugares
} from '../features/mapa/adaptadorLugares';
import { ListaLugaresMapa } from '../features/mapa/ListaLugaresMapa';
import { PanelDetalleLugar } from '../features/mapa/PanelDetalleLugar';
import { PanelInferiorMovil } from '../features/mapa/PanelInferiorMovil';
import { geolocalizacionPermitida } from '../shared/utils/cookie-consent';

const CENTRO_GAM = { lat: 9.9352, lng: -84.0695 };

const COORDENADAS_TERRAZAS = {
  'franco-cafe': { lat: 9.9355, lng: -84.0652, barrio: 'Barrio Escalante' },
  'arbol-de-seda': { lat: 9.9371, lng: -84.0631, barrio: 'Barrio Escalante' },
  apotecario: { lat: 9.9324, lng: -84.0706, barrio: 'Barrio California' },
  'cafe-miel': { lat: 9.9383, lng: -84.0757, barrio: 'Barrio Amón / Otoya' }
};

const CORREDORES_VERDES = [
  {
    id: 'corredor-espana',
    nombre: 'Arboleda Parque España',
    zona: 'Barrio Amón / Otoya (Demo)',
    lat: 9.936,
    lng: -84.0754,
    decibelios: 45,
    sombra: '90%',
    detalle: 'Sendero arbolado de referencia en el prototipo.'
  },
  {
    id: 'corredor-nacional',
    nombre: 'Circuito Parque Nacional',
    zona: 'Estación / California (Demo)',
    lat: 9.9333,
    lng: -84.0701,
    decibelios: 48,
    sombra: '88%',
    detalle: 'Caminos amplios sombreados de referencia en el prototipo.'
  },
  {
    id: 'corredor-francia',
    nombre: 'Paseo Parque Francia',
    zona: 'Barrio Escalante (Demo)',
    lat: 9.9358,
    lng: -84.066,
    decibelios: 42,
    sombra: '95%',
    detalle: 'Corredor peatonal tranquilo de referencia en el prototipo.'
  }
];

const PUNTOS_CALIENTES = [
  {
    id: 'hot-avenida2',
    nombre: 'Cruce Av. 2 / Calle 23',
    zona: 'Asfalto Expuesto (Demo)',
    lat: 9.9311,
    lng: -84.0714,
    temp: '32.4 °C',
    alerta: 'Referencia demo: evitar horas pico sin sombra por calor en acera.'
  },
  {
    id: 'hot-calle33',
    nombre: 'Rotonda Fuente de la Hispanidad',
    zona: 'San Pedro / Escalante (Demo)',
    lat: 9.9325,
    lng: -84.0545,
    temp: '29.8 °C',
    alerta: 'Referencia demo: preferir acera con cobertura de árboles.'
  }
];

const FILTROS_INICIALES = {
  soloPermitidos: false,
  conTerraza: false,
  soloTranquilos: false,
  incluirDesconocidos: true
};

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function crearPinLugarHtml(lugar, seleccionado, esClaro, reducedMotion, zoomActual = 15) {
  const esDestacado = seleccionado || lugar.esDemo || lugar.petStatus === 'permitido';
  const mostrarEtiquetaSiempre = esDestacado || zoomActual >= 16;

  const dot =
    lugar.petStatus === 'permitido'
      ? '#10B981'
      : lugar.petStatus === 'no_permitido'
      ? '#F43F5E'
      : '#F59E0B';

  if (!mostrarEtiquetaSiempre) {
    const pinBg = esClaro ? '#FFFFFF' : '#1A1017';
    const pinBorder =
      lugar.petStatus === 'no_permitido'
        ? '#F43F5E'
        : esClaro
        ? '#8A2348'
        : '#F27B91';
    return `
      <div class="gotox-map-pill gotox-map-pin-compact" style="
        display:inline-flex;align-items:center;gap:6px;
        padding:4px 6px;border-radius:9999px;
        background:${pinBg};color:${esClaro ? '#0F172A' : '#F8FAFC'};
        border:2px solid ${pinBorder};
        box-shadow:0 4px 12px rgba(80,18,40,0.25);
        font-family:system-ui,-apple-system,sans-serif;
        white-space:nowrap;transform:translate(-50%,-50%);
        transition:${reducedMotion ? 'none' : 'transform 160ms ease, box-shadow 160ms ease, padding 160ms ease'};
        cursor:pointer;
      ">
        <span style="width:9px;height:9px;border-radius:9999px;background:${dot};flex-shrink:0;box-shadow:0 0 6px ${dot};"></span>
        <span class="gotox-pin-hover-label" style="display:none;font-size:11px;font-weight:700;padding-right:4px;">${escapeHtml(
          lugar.nombre
        )}</span>
      </div>
    `;
  }

  const bg = seleccionado
    ? 'linear-gradient(135deg, #501228 0%, #8A2348 100%)'
    : lugar.petStatus === 'permitido'
    ? esClaro
      ? 'linear-gradient(135deg, #FFFFFF 0%, #ECFDF5 100%)'
      : 'linear-gradient(135deg, #064E3B 0%, #111827 100%)'
    : esClaro
    ? 'rgba(255, 255, 255, 0.96)'
    : 'rgba(17, 24, 39, 0.94)';
  const text = seleccionado
    ? '#FFFFFF'
    : lugar.petStatus === 'permitido'
    ? esClaro
      ? '#065F46'
      : '#ECFDF5'
    : esClaro
    ? '#0F172A'
    : '#F8FAFC';
  const border = seleccionado
    ? '#F9A8B8'
    : lugar.petStatus === 'permitido'
    ? '#10B981'
    : esClaro
    ? '#8A2348'
    : '#F27B91';
  const halo = seleccionado
    ? '0 0 0 4px rgba(242,123,145,0.42), 0 12px 24px rgba(80,18,40,0.42)'
    : '0 6px 16px rgba(80,18,40,0.22)';
  const scale = seleccionado && !reducedMotion ? 'scale(1.1)' : 'scale(1)';
  const maxWidth = seleccionado ? '230px' : zoomActual >= 16 ? '170px' : '142px';
  const padding = seleccionado ? '6px 13px' : '4.5px 10px';
  const fontSize = seleccionado ? '11.5px' : '11px';

  return `
    <div class="gotox-map-pill" style="
      display:inline-flex;align-items:center;gap:6px;
      padding:${padding};border-radius:9999px;
      background:${bg};color:${text};
      border:1.5px solid ${border};
      box-shadow:${halo};
      backdrop-filter:blur(8px);
      font-family:system-ui,-apple-system,sans-serif;
      white-space:nowrap;transform:translate(-50%,-50%) ${scale};
      transition:${reducedMotion ? 'none' : 'transform 160ms ease, box-shadow 160ms ease'};
      cursor:pointer;
    ">
      <span style="width:8px;height:8px;border-radius:9999px;background:${dot};flex-shrink:0;box-shadow:0 0 0 2px ${
        seleccionado ? 'rgba(255,255,255,0.3)' : 'rgba(16,185,129,0.2)'
      };"></span>
      <span style="font-size:${fontSize};font-weight:700;max-width:${maxWidth};overflow:hidden;text-overflow:ellipsis;">${escapeHtml(
        lugar.nombre
      )}</span>
    </div>
  `;
}

export function MapaPage() {
  const telemetria = useTelemetria();
  const { tema } = useTema();
  const { t } = useIdioma();
  const tokens = useMemo(() => obtenerTokensMapa(tema), [tema]);
  const prefersReducedMotion = useReducedMotion();

  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const tileLayerRef = useRef(null);
  const markersLayerRef = useRef(null);
  const userLayerRef = useRef(null);
  const triggerDetalleRef = useRef(null);
  const programmaticMoveRef = useRef(false);
  const userInteractingRef = useRef(false);
  const abortControllerRef = useRef(null);

  const [esEscritorio, setEsEscritorio] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [busquedaInput, setBusquedaInput] = useState('');
  const [busquedaDebounced, setBusquedaDebounced] = useState('');
  const [cargandoBusqueda, setCargandoBusqueda] = useState(false);
  const [filtros, setFiltros] = useState(FILTROS_INICIALES);
  const [orden, setOrden] = useState('relevancia');

  // Capas independientes del mapa (separadas de filtros de restaurantes)
  const [mostrarRutasVerdes, setMostrarRutasVerdes] = useState(true);
  const [mostrarRiesgoPodal, setMostrarRiesgoPodal] = useState(true);

  const [lugarSeleccionado, setLugarSeleccionado] = useState(null);
  const [elementoInfo, setElementoInfo] = useState(null);
  const [panelMovilExpandido, setPanelMovilExpandido] = useState(false);
  const [leyendaMovilAbierta, setLeyendaMovilAbierta] = useState(false);

  const [lugaresExternosRaw, setLugaresExternosRaw] = useState([]);
  const [zonaModificadaPorUsuario, setZonaModificadaPorUsuario] = useState(false);
  const [mensajeZonaKey, setMensajeZonaKey] = useState('');

  const [ubicacionUsuario, setUbicacionUsuario] = useState(null);
  const [estadoGps, setEstadoGps] = useState('idle');
  const [zoomActual, setZoomActual] = useState(15);

  // Debounce en la búsqueda para no procesar ni consultar por cada tecla
  useEffect(() => {
    if (busquedaInput === busquedaDebounced) {
      setCargandoBusqueda(false);
      return undefined;
    }
    setCargandoBusqueda(true);
    const timer = window.setTimeout(() => {
      setBusquedaDebounced(busquedaInput);
      setCargandoBusqueda(false);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [busquedaInput, busquedaDebounced]);

  useEffect(() => {
    const onResize = () => {
      setEsEscritorio(window.innerWidth >= 1024);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const moverMapa = useCallback(
    (lat, lng, zoom = 15) => {
      const map = mapRef.current;
      if (!map) return;
      programmaticMoveRef.current = true;
      if (prefersReducedMotion) {
        map.setView([lat, lng], zoom, { animate: false });
      } else {
        map.flyTo([lat, lng], zoom, { duration: 0.55 });
      }
      window.setTimeout(() => {
        programmaticMoveRef.current = false;
      }, 650);
    },
    [prefersReducedMotion]
  );

  const handleResultadosIA = useCallback(
    (aiPlaces = []) => {
      const mapped = (Array.isArray(aiPlaces) ? aiPlaces : []).map((p, idx) => ({
        id: p.id || `ai_map_${Date.now()}_${idx}`,
        name: p.name,
        category: p.category || 'restaurant',
        address: p.zone || 'Costa Rica',
        lat: Number(p.lat),
        lng: Number(p.lng),
        pet_access_status: /confirmado|terraza|pet-friendly/i.test(String(p.pet_friendly_status || ''))
          ? 'allowed'
          : 'unknown',
        outdoor_seating: /terraza|jard[ií]n/i.test(`${p.pet_friendly_status || ''} ${p.why_recommended || ''}`),
        opening_hours: p.schedule_hint || null,
        source_url: p.google_maps_url || null,
        source: p.source || 'ai_search',
      }));
      setLugaresExternosRaw(mapped);
      if (mapped[0] && Number.isFinite(mapped[0].lat) && Number.isFinite(mapped[0].lng)) {
        enfocarMapa(mapped[0].lat, mapped[0].lng, 15);
      }
    },
    [enfocarMapa]
  );

  // Mostrar únicamente resultados reales del Buscador IA / búsquedas activas (sin tarjetas estáticas viejas)
  const lugaresAdaptados = useMemo(() => {
    const externos = lugaresExternosRaw
      .map((item) => adaptarLugarExterno(item, ubicacionUsuario))
      .filter((item) => Number.isFinite(item.lat) && Number.isFinite(item.lng));

    return externos;
  }, [lugaresExternosRaw, ubicacionUsuario]);

  const lugaresVisibles = useMemo(() => {
    const filtrados = filtrarLugares(lugaresAdaptados, {
      busqueda: busquedaDebounced,
      soloPermitidos: filtros.soloPermitidos,
      conTerraza: filtros.conTerraza,
      soloTranquilos: filtros.soloTranquilos,
      incluirDesconocidos: filtros.incluirDesconocidos
    });
    return ordenarLugares(filtrados, orden);
  }, [lugaresAdaptados, busquedaDebounced, filtros, orden]);

  const centrarEnUsuario = useCallback(
    (silentIfDenied = false) => {
      if (!geolocalizacionPermitida({ accionExplicita: !silentIfDenied })) {
        if (!silentIfDenied) setEstadoGps('denied');
        return;
      }
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        if (!silentIfDenied) setEstadoGps('denied');
        return;
      }

      setEstadoGps('locating');
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: Math.round(pos.coords.accuracy || 40)
          };
          setUbicacionUsuario(coords);
          setEstadoGps('ready');
          moverMapa(coords.lat, coords.lng, 15);
        },
        () => {
          setEstadoGps('denied');
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
      );
    },
    [moverMapa]
  );

  // Inicializar Leaflet una sola vez (no se reinicia al contraer la sidebar)
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [CENTRO_GAM.lat, CENTRO_GAM.lng],
      zoom: 15,
      zoomControl: false,
      attributionControl: true
    });

    tileLayerRef.current = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    userLayerRef.current = L.layerGroup().addTo(map);

    const markUserInteraction = () => {
      if (!programmaticMoveRef.current) {
        userInteractingRef.current = true;
      }
    };

    map.on('dragstart', markUserInteraction);
    map.on('zoomstart', markUserInteraction);

    map.on('zoomend', () => {
      setZoomActual(map.getZoom());
    });

    map.on('moveend', () => {
      if (userInteractingRef.current && !programmaticMoveRef.current) {
        setZonaModificadaPorUsuario(true);
        setMensajeZonaKey('');
      }
      userInteractingRef.current = false;
    });

    mapRef.current = map;

    return () => {
      abortControllerRef.current?.abort();
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      markersLayerRef.current = null;
      userLayerRef.current = null;
    };
  }, []);

  // Recalcular tamaño del mapa tras cambios de distribución (incluyendo sidebar contraíble)
  useEffect(() => {
    const map = mapRef.current;
    const container = mapContainerRef.current;
    if (!map || !container) return undefined;

    const recalcular = () => {
      programmaticMoveRef.current = true;
      map.invalidateSize({ animate: false });
      window.setTimeout(() => {
        programmaticMoveRef.current = false;
      }, 120);
    };

    const timer = window.setTimeout(recalcular, 270);

    let observer;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        recalcular();
      });
      observer.observe(container);
    }

    return () => {
      window.clearTimeout(timer);
      observer?.disconnect();
    };
  }, [esEscritorio, panelMovilExpandido, lugarSeleccionado]);

  // Mantener teselas OSM sin oscurecimiento por filtros CSS
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const tilePane = map.getPane('tilePane');
    if (tilePane) {
      tilePane.style.filter = 'none';
    }
  }, [tema]);

  // Marcador de usuario
  useEffect(() => {
    const layer = userLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (!ubicacionUsuario) return;

    L.circle([ubicacionUsuario.lat, ubicacionUsuario.lng], {
      radius: Math.min(ubicacionUsuario.accuracy || 50, 180),
      color: '#0284C7',
      fillColor: '#38BDF8',
      fillOpacity: 0.16,
      weight: 1.5
    }).addTo(layer);

    const userIcon = L.divIcon({
      className: 'gotox-user-marker',
      iconSize: [20, 20],
      iconAnchor: [10, 10],
      html: `<div style="width:14px;height:14px;border-radius:9999px;background:#0284C7;border:2.5px solid #FFFFFF;box-shadow:0 2px 8px rgba(0,0,0,0.45);"></div>`
    });

    L.marker([ubicacionUsuario.lat, ubicacionUsuario.lng], { icon: userIcon })
      .bindTooltip(t('mapaExt.tuUbicacion'), { direction: 'top', offset: [0, -10] })
      .addTo(layer);
  }, [ubicacionUsuario, t]);

  // Marcadores de lugares + capas independientes
  useEffect(() => {
    const layer = markersLayerRef.current;
    const map = mapRef.current;
    if (!layer || !map) return;

    layer.clearLayers();

    if (mostrarRutasVerdes) {
      CORREDORES_VERDES.forEach((corredor) => {
        L.circle([corredor.lat, corredor.lng], {
          radius: 90,
          color: '#10B981',
          fillColor: '#10B981',
          fillOpacity: 0.14,
          weight: 1.5,
          dashArray: '4 4'
        }).addTo(layer);

        const icon = L.divIcon({
          className: 'gotox-corridor-marker',
          iconSize: [0, 0],
          html: `
            <div style="
              display:inline-flex;align-items:center;gap:5px;
              padding:4px 9px;border-radius:9999px;
              background:${tokens.esClaro ? '#ECFDF5' : '#064E3B'};
              color:${tokens.esClaro ? '#065F46' : '#ECFDF5'};
              border:1.5px solid #10B981;
              font-size:10px;font-weight:700;white-space:nowrap;
              box-shadow:0 4px 12px rgba(0,0,0,0.22);
              transform:translate(-50%,-50%);cursor:pointer;
            ">
              <span>${escapeHtml(corredor.nombre)}</span>
            </div>
          `
        });

        const marker = L.marker([corredor.lat, corredor.lng], { icon }).addTo(layer);
        marker.on('click', () => {
          setLugarSeleccionado(null);
          setElementoInfo({ tipo: 'corredor', data: corredor });
          moverMapa(corredor.lat, corredor.lng, map.getZoom());
        });
      });
    }

    if (mostrarRiesgoPodal) {
      PUNTOS_CALIENTES.forEach((hot) => {
        L.circle([hot.lat, hot.lng], {
          radius: 75,
          color: '#D97706',
          fillColor: '#F59E0B',
          fillOpacity: 0.16,
          weight: 1.5
        }).addTo(layer);

        const icon = L.divIcon({
          className: 'gotox-hot-marker',
          iconSize: [0, 0],
          html: `
            <div style="
              display:inline-flex;align-items:center;gap:5px;
              padding:4px 9px;border-radius:9999px;
              background:${tokens.esClaro ? '#FFFBEB' : '#78350F'};
              color:${tokens.esClaro ? '#92400E' : '#FEF3C7'};
              border:1.5px solid #F59E0B;
              font-size:10px;font-weight:700;white-space:nowrap;
              box-shadow:0 4px 12px rgba(0,0,0,0.22);
              transform:translate(-50%,-50%);cursor:pointer;
            ">
              <span>${escapeHtml(hot.temp)} · ${escapeHtml(hot.nombre)}</span>
            </div>
          `
        });

        const marker = L.marker([hot.lat, hot.lng], { icon }).addTo(layer);
        marker.on('click', () => {
          setLugarSeleccionado(null);
          setElementoInfo({ tipo: 'asfalto', data: hot });
          moverMapa(hot.lat, hot.lng, map.getZoom());
        });
      });
    }

    const lugaresPorPintar = [];
    const clusters = new Map();
    const usarClustering = zoomActual < 16 && lugaresVisibles.length > 30;
    const cellDeg = zoomActual <= 12 ? 0.025 : zoomActual === 13 ? 0.014 : zoomActual === 14 ? 0.0075 : 0.0038;

    lugaresVisibles.forEach((lugar) => {
      const seleccionado = lugarSeleccionado?.id === lugar.id;
      if (!usarClustering || seleccionado || lugar.esDemo) {
        lugaresPorPintar.push(lugar);
        return;
      }
      const key = `${Math.floor(lugar.lat / cellDeg)}_${Math.floor(lugar.lng / cellDeg)}`;
      if (!clusters.has(key)) {
        clusters.set(key, []);
      }
      clusters.get(key).push(lugar);
    });

    clusters.forEach((grupo) => {
      if (grupo.length === 1) {
        lugaresPorPintar.push(grupo[0]);
        return;
      }
      const latProm = grupo.reduce((acc, item) => acc + item.lat, 0) / grupo.length;
      const lngProm = grupo.reduce((acc, item) => acc + item.lng, 0) / grupo.length;
      const tam = grupo.length >= 25 ? 42 : grupo.length >= 10 ? 36 : 30;
      const clusterIcon = L.divIcon({
        className: 'gotox-cluster-marker',
        iconSize: [tam, tam],
        iconAnchor: [tam / 2, tam / 2],
        html: `
          <div style="
            width:${tam}px;height:${tam}px;border-radius:9999px;
            background:linear-gradient(135deg,#501228 0%,#881337 100%);
            color:#FFFFFF;font-size:${grupo.length >= 100 ? '11px' : '12px'};font-weight:800;
            display:flex;align-items:center;justify-content:center;
            border:2.5px solid #F27B91;box-shadow:0 6px 16px rgba(80,18,40,0.42);
            cursor:pointer;
          ">${grupo.length}</div>
        `
      });
      const clusterMarker = L.marker([latProm, lngProm], {
        icon: clusterIcon,
        zIndexOffset: 520
      }).addTo(layer);
      clusterMarker.on('click', () => {
        moverMapa(latProm, lngProm, Math.min(17, (map.getZoom() || 14) + 2));
      });
    });

    lugaresPorPintar.forEach((lugar) => {
      const seleccionado = lugarSeleccionado?.id === lugar.id;
      const icon = L.divIcon({
        className: 'gotox-place-marker',
        iconSize: [0, 0],
        html: crearPinLugarHtml(lugar, seleccionado, tokens.esClaro, prefersReducedMotion, zoomActual)
      });

      const marker = L.marker([lugar.lat, lugar.lng], {
        icon,
        zIndexOffset: seleccionado ? 1000 : lugar.esDemo ? 650 : 400
      }).addTo(layer);

      marker.on('click', () => {
        setElementoInfo(null);
        setLugarSeleccionado(lugar);
        moverMapa(lugar.lat, lugar.lng, Math.max(map.getZoom(), 15));
      });
    });
  }, [
    mostrarRutasVerdes,
    mostrarRiesgoPodal,
    lugaresVisibles,
    lugarSeleccionado,
    tokens.esClaro,
    prefersReducedMotion,
    zoomActual,
    moverMapa
  ]);

  const handleSeleccionarLugar = useCallback(
    (lugar, triggerEl = null) => {
      if (triggerEl) {
        triggerDetalleRef.current = triggerEl;
      }
      setElementoInfo(null);
      setLugarSeleccionado(lugar);
      moverMapa(lugar.lat, lugar.lng, Math.max(mapRef.current?.getZoom() || 15, 15));
    },
    [moverMapa]
  );

  // Cargar automáticamente nuestros restaurantes reales desde Supabase DB (con fotos propias)
  useEffect(() => {
    let activo = true;
    fetch('/api/places?limit=800', { headers: { Accept: 'application/json' } })
      .then((resp) => (resp.ok ? resp.json() : null))
      .then((json) => {
        const items = Array.isArray(json?.data) ? json.data : [];
        if (activo && items.length > 0) {
          setLugaresExternosRaw(items);
        }
      })
      .catch(() => {});
    return () => {
      activo = false;
    };
  }, []);

  // Buscar en esta zona con cancelación de solicitudes obsoletas (solo base de datos propia)
  const handleBuscarEnEstaZona = useCallback(async () => {
    if (!mapRef.current) return;
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const center = mapRef.current.getCenter();
    setCargandoBusqueda(true);
    setZonaModificadaPorUsuario(false);

    try {
      const resp = await fetch(
        `/api/places/multisource/search?lat=${center.lat}&lng=${center.lng}&radius=5000&limit=50&source=db`,
        { signal: controller.signal }
      );
      if (resp.ok) {
        const json = await resp.json();
        const items = json?.data?.places || json?.data?.restaurants;
        if (Array.isArray(items)) {
          setLugaresExternosRaw(items);
        }
      }
      setMensajeZonaKey('mapaExt.areaActualizada');
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setMensajeZonaKey('mapaExt.mostrandoPrototipo');
      }
    } finally {
      if (abortControllerRef.current === controller) {
        setCargandoBusqueda(false);
      }
    }
  }, []);

  const handleLimpiarFiltros = useCallback(() => {
    setBusquedaInput('');
    setBusquedaDebounced('');
    setFiltros(FILTROS_INICIALES);
    setOrden('relevancia');
  }, []);

  const resetearVista = useCallback(() => {
    abortControllerRef.current?.abort();
    setLugarSeleccionado(null);
    setElementoInfo(null);
    handleLimpiarFiltros();
    setMostrarRutasVerdes(true);
    setMostrarRiesgoPodal(true);
    setZonaModificadaPorUsuario(false);
    setMensajeZonaKey('');
    setLugaresExternosRaw([]);
    moverMapa(CENTRO_GAM.lat, CENTRO_GAM.lng, 15);
  }, [handleLimpiarFiltros, moverMapa]);

  return (
    <PageWrapper className="w-full space-y-6 pb-12 overflow-x-hidden">
      {/* Buscador IA conectado directamente a los pines del mapa */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
        <BuscadorIARestaurantes onResultsChange={handleResultadosIA} />
      </div>

      {/* Encabezado Hero Editorial con jerarquía amplia como las demás páginas */}
      <section
        className={`gotox-hero-section relative overflow-hidden pt-8 pb-7 md:pt-11 md:pb-9 border-b ${tokens.bordeSuave}`}
      >
        {/* Resplandor ambiental decorativo */}
        <div
          aria-hidden="true"
          className="absolute -top-16 right-1/4 w-96 h-64 bg-[#55152D]/15 rounded-full blur-3xl pointer-events-none"
        />

        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 relative z-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 text-left">
            {/* Bloque Izquierdo: Insignias + Título Editorial Grande + Subtítulo */}
            <div className="space-y-3.5 max-w-2xl min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold tracking-wide shadow-2xs ${tokens.badgeDemo}`}
                >
                  <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('mapa.badge')}</span>
                </span>

                <span
                  className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-medium shadow-2xs ${tokens.superficiePrincipal}`}
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true" />
                  <strong className={`font-bold tabular-nums ${tokens.textoTitulo}`}>
                    {lugaresVisibles.length}
                  </strong>
                  <span className={tokens.textoMuted}>
                    {lugaresVisibles.length === 1 ? t('mapaExt.resultadoSing') : t('mapaExt.resultadoPlur')}
                  </span>
                </span>
              </div>

              <h1
                className={`font-serif text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.12] ${tokens.textoTitulo}`}
              >
                {t('mapa.titulo')}
              </h1>

              <p className={`text-sm sm:text-base leading-relaxed max-w-xl ${tokens.textoMuted}`}>
                {t('mapa.subtitulo')}
              </p>
            </div>

            {/* Bloque Derecho: Tarjetas de Telemetría Ambiental en Tiempo Real */}
            <div className="flex flex-wrap items-center gap-3 text-xs shrink-0 self-start lg:self-end">
              <div
                className={`flex items-center gap-3 px-4 py-2.5 rounded-2xl border shadow-sm transition-transform hover:-translate-y-0.5 ${tokens.superficiePrincipal}`}
              >
                <div className="w-9 h-9 rounded-xl bg-[#55152D]/15 text-[#F27B91] border border-[#F27B91]/30 flex items-center justify-center shrink-0">
                  <Thermometer className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="leading-tight">
                  <span className={`block text-[10px] font-bold uppercase tracking-wider ${tokens.textoMuted}`}>
                    {t('mapa.asfalto')}
                  </span>
                  <strong className={`text-sm sm:text-base font-bold tabular-nums ${tokens.textoTitulo}`}>
                    {telemetria.temperaturaAsfalto} °C
                  </strong>
                </div>
              </div>

              <div
                className={`flex items-center gap-3 px-4 py-2.5 rounded-2xl border shadow-sm transition-transform hover:-translate-y-0.5 ${tokens.superficiePrincipal}`}
              >
                <div className="w-9 h-9 rounded-xl bg-sky-500/15 text-sky-400 border border-sky-400/30 flex items-center justify-center shrink-0">
                  <Volume2 className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="leading-tight">
                  <span className={`block text-[10px] font-bold uppercase tracking-wider ${tokens.textoMuted}`}>
                    {t('mapa.ruido')}
                  </span>
                  <strong className={`text-sm sm:text-base font-bold tabular-nums ${tokens.textoTitulo}`}>
                    {telemetria.aforoAcusticoDb} dB
                  </strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Composición Principal: aprovecha el ancho liberado por la sidebar */}
      <section className="max-w-[1440px] mx-auto px-3 sm:px-6">
        <div
          className={
            esEscritorio
              ? 'grid grid-cols-[380px_1fr] xl:grid-cols-[410px_1fr] gap-5 items-stretch h-[calc(100dvh-13.5rem)] min-h-[560px] max-h-[760px]'
              : 'flex flex-col rounded-3xl border overflow-hidden h-[calc(100dvh-11rem)] min-h-[520px] max-h-[760px]'
          }
        >
          {/* Columna Lateral Escritorio (>= 1024px) */}
          {esEscritorio && (
            <aside
              aria-label={t('mapaExt.asideAria')}
              className={`relative h-full min-h-0 rounded-[2rem] border-2 p-4 sm:p-5 flex flex-col overflow-hidden shadow-[0_18px_45px_-15px_rgba(80,18,40,0.18)] ${
                tokens.esClaro
                  ? 'bg-gradient-to-b from-white via-white to-[#FDF2F4]/60 border-[#501228]/20'
                  : 'border-[#F27B91]/30'
              } ${tokens.superficiePrincipal}`}
            >
              {/* Barra superior decorativa con identidad de color */}
              <div
                aria-hidden="true"
                className="absolute top-0 inset-x-10 h-1.5 rounded-b-full bg-gradient-to-r from-[#501228] via-[#F27B91] to-amber-500"
              />
              {/* Acentos geométricos en las esquinas de la barra lateral */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-2.5 left-2.5 w-5 h-5 border-t-2 border-l-2 border-[#501228]/40 dark:border-[#F27B91]/50 rounded-tl-xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-2.5 right-2.5 w-5 h-5 border-t-2 border-r-2 border-[#501228]/40 dark:border-[#F27B91]/50 rounded-tr-xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-2.5 left-2.5 w-5 h-5 border-b-2 border-l-2 border-[#501228]/40 dark:border-[#F27B91]/50 rounded-bl-xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-2.5 right-2.5 w-5 h-5 border-b-2 border-r-2 border-[#501228]/40 dark:border-[#F27B91]/50 rounded-br-xl"
              />

              {lugarSeleccionado ? (
                <PanelDetalleLugar
                  lugar={lugarSeleccionado}
                  tokens={tokens}
                  modo="columna"
                  onCerrar={() => setLugarSeleccionado(null)}
                  onCentrarEnMapa={(l) => moverMapa(l.lat, l.lng, 16)}
                  triggerRef={triggerDetalleRef}
                />
              ) : (
                <ListaLugaresMapa
                  tokens={tokens}
                  lugares={lugaresVisibles}
                  busqueda={busquedaInput}
                  onBusquedaChange={setBusquedaInput}
                  cargandoBusqueda={cargandoBusqueda}
                  filtros={filtros}
                  onFiltrosChange={setFiltros}
                  orden={orden}
                  onOrdenChange={setOrden}
                  onLimpiarFiltros={handleLimpiarFiltros}
                  lugarSeleccionado={lugarSeleccionado}
                  onSeleccionarLugar={handleSeleccionarLugar}
                />
              )}
            </aside>
          )}

          {/* Lienzo Protagonista del Mapa Leaflet con Marco Arquitectónico y Esquinas Estilizadas */}
          <div
            className={`relative flex-1 min-h-[300px] ${
              esEscritorio
                ? `h-full rounded-[2.2rem] p-2 border-2 overflow-hidden shadow-[0_22px_55px_-12px_rgba(80,18,40,0.25)] ${
                    tokens.esClaro
                      ? 'bg-gradient-to-br from-[#501228]/15 via-[#FDF2F4] to-amber-500/15 border-[#501228]/25'
                      : 'bg-gradient-to-br from-[#501228]/55 via-[#1A1017] to-emerald-950/50 border-[#F27B91]/40'
                  }`
                : 'w-full overflow-hidden'
            }`}
          >
            {/* Contenedor interno del mapa con sus decoraciones de esquina */}
            <div className="relative w-full h-full rounded-[1.75rem] overflow-hidden">
              {/* ==========================================================
                  ACENTOS GEOMÉTRICOS Y COLOR EN LAS 4 ESQUINAS DEL MAPA
                  ========================================================== */}
              {/* 1. Esquina Superior Izquierda: Escuadra + Halo Borgoña/Rosa */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-0 w-44 h-44 z-[420]"
                style={{
                  background:
                    'radial-gradient(circle at 0% 0%, rgba(138, 35, 72, 0.34) 0%, rgba(242, 123, 145, 0.12) 45%, transparent 72%)'
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-2 left-2 w-14 h-14 border-t-[3.5px] border-l-[3.5px] border-[#501228] dark:border-[#F27B91] rounded-tl-2xl z-[450] opacity-85"
              />

              {/* 2. Esquina Superior Derecha: Escuadra + Halo Ámbar/Vino */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 right-0 w-44 h-44 z-[420]"
                style={{
                  background:
                    'radial-gradient(circle at 100% 0%, rgba(245, 158, 11, 0.28) 0%, rgba(138, 35, 72, 0.14) 48%, transparent 72%)'
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-2 right-2 w-14 h-14 border-t-[3.5px] border-r-[3.5px] border-[#8A2348] dark:border-amber-400 rounded-tr-2xl z-[450] opacity-85"
              />

              {/* 3. Esquina Inferior Izquierda: Escuadra + Halo Esmeralda/Bosque */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 left-0 w-48 h-40 z-[420]"
                style={{
                  background:
                    'radial-gradient(circle at 0% 100%, rgba(16, 185, 129, 0.28) 0%, rgba(80, 18, 40, 0.12) 50%, transparent 75%)'
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-2 left-2 w-14 h-14 border-b-[3.5px] border-l-[3.5px] border-emerald-600 dark:border-emerald-400 rounded-bl-2xl z-[450] opacity-85"
              />

              {/* 4. Esquina Inferior Derecha: Escuadra + Halo Vino/Cielo */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 right-0 w-48 h-40 z-[420]"
                style={{
                  background:
                    'radial-gradient(circle at 100% 100%, rgba(138, 35, 72, 0.34) 0%, rgba(14, 165, 233, 0.14) 48%, transparent 75%)'
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-2 right-2 w-14 h-14 border-b-[3.5px] border-r-[3.5px] border-[#501228] dark:border-[#F27B91] rounded-br-2xl z-[450] opacity-85"
              />

              {/* Crestón Superior e Inferior de Color Synodos */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-48 h-1.5 rounded-b-full bg-gradient-to-r from-[#501228] via-[#F27B91] to-amber-500 shadow-md z-[450]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 w-40 h-1.5 rounded-t-full bg-gradient-to-r from-emerald-500 via-[#F27B91] to-[#501228] shadow-md z-[450]"
              />

              {/* Controles Superiores Izquierda: Navegación GPS + Buscar en esta zona + Capas independientes */}
              <div className="absolute top-4 left-4 z-[500] flex flex-col items-start gap-2.5 max-w-[calc(100%-5.5rem)]">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => centrarEnUsuario(false)}
                    className={`pl-2 pr-3.5 py-1.5 rounded-2xl border-2 text-xs font-bold flex items-center gap-2 transition-all hover:-translate-y-0.5 active:scale-[0.98] ${
                      tokens.esClaro
                        ? 'bg-white/95 border-[#501228]/30 text-slate-900 shadow-[0_8px_20px_-4px_rgba(80,18,40,0.22)]'
                        : 'bg-[#1A1017]/95 border-[#F27B91]/45 text-white shadow-xl'
                    } ${tokens.focusRing}`}
                  >
                    <span className="w-6 h-6 rounded-xl bg-gradient-to-br from-[#501228] to-[#8A2348] text-white flex items-center justify-center shadow-xs shrink-0">
                      <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                    <span>
                      {estadoGps === 'ready'
                        ? t('mapaExt.ubicacionActiva')
                        : estadoGps === 'locating'
                        ? t('mapaExt.ubicando')
                        : t('mapaExt.miUbicacion')}
                    </span>
                  </button>

                  {zonaModificadaPorUsuario && (
                    <button
                      type="button"
                      onClick={handleBuscarEnEstaZona}
                      className={`px-3.5 py-2 rounded-2xl border-2 border-[#F9A8B8] text-xs font-bold flex items-center gap-1.5 shadow-[0_10px_25px_-4px_rgba(80,18,40,0.45)] transition-all hover:-translate-y-0.5 active:scale-[0.98] bg-gradient-to-r from-[#501228] via-[#7E1F41] to-[#501228] text-white ${tokens.focusRing}`}
                    >
                      <Search className="w-3.5 h-3.5 shrink-0 text-[#F9A8B8]" aria-hidden="true" />
                      <span>{t('mapaExt.buscarZona')}</span>
                    </button>
                  )}
                </div>

                {/* Control independiente de capas cartográficas (Rutas verdes y Riesgo podal) */}
                <div
                  className={`flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl border-2 backdrop-blur-md ${
                    tokens.esClaro
                      ? 'bg-white/95 border-[#501228]/20 shadow-[0_8px_20px_-4px_rgba(80,18,40,0.16)]'
                      : 'bg-[#1A1017]/95 border-[#F27B91]/35 shadow-xl'
                  }`}
                  role="group"
                  aria-label={t('mapaExt.capasAria')}
                >
                  <span className="px-2 py-0.5 rounded-lg bg-[#501228] text-[#F9A8B8] text-[9px] font-black uppercase tracking-widest">
                    Capas
                  </span>
                  <button
                    type="button"
                    aria-pressed={mostrarRutasVerdes}
                    onClick={() => setMostrarRutasVerdes((prev) => !prev)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border text-[11px] font-bold transition-all ${tokens.focusRing} ${
                      mostrarRutasVerdes ? tokens.corredorVerde : tokens.chipInactivo
                    }`}
                  >
                    <Navigation className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>{t('mapaExt.rutasVerdes')}</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={mostrarRiesgoPodal}
                    onClick={() => setMostrarRiesgoPodal((prev) => !prev)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border text-[11px] font-bold transition-all ${tokens.focusRing} ${
                      mostrarRiesgoPodal ? tokens.alertaAsfalto : tokens.chipInactivo
                    }`}
                  >
                    <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>{t('mapaExt.riesgoPodal')}</span>
                  </button>
                </div>

                {mensajeZonaKey && (
                  <div
                    role="status"
                    className={`px-3 py-1.5 rounded-xl border-2 text-[11px] font-semibold ${tokens.superficieFlotante}`}
                  >
                    {t(mensajeZonaKey)}
                  </div>
                )}
              </div>

              {/* Controles Superiores Derecha: Torre de Zoom y Brújula con acento de color */}
              <div
                className={`absolute top-4 right-4 z-[500] flex flex-col items-center gap-1.5 p-1.5 rounded-2xl border-2 backdrop-blur-md ${
                  tokens.esClaro
                    ? 'bg-white/95 border-[#501228]/25 shadow-[0_10px_25px_-5px_rgba(80,18,40,0.22)]'
                    : 'bg-[#1A1017]/95 border-[#F27B91]/40 shadow-xl'
                }`}
                role="group"
                aria-label={t('mapaExt.zoomAria')}
              >
                <div
                  aria-hidden="true"
                  className="w-8 h-6 rounded-xl bg-gradient-to-br from-[#501228] to-[#8A2348] text-[#F9A8B8] flex items-center justify-center shadow-xs"
                >
                  <Compass className="w-3.5 h-3.5" />
                </div>
                <button
                  type="button"
                  onClick={() => mapRef.current?.zoomIn()}
                  aria-label={t('mapaExt.acercar')}
                  title={t('mapaExt.acercar')}
                  className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors active:scale-95 ${tokens.botonControlMapa}`}
                >
                  <ZoomIn className="w-4 h-4" aria-hidden="true" />
                </button>
                <span
                  aria-label={t('mapaExt.nivelZoom', { zoom: zoomActual })}
                  className="px-2 py-0.5 rounded-lg bg-[#501228]/10 dark:bg-[#F27B91]/20 text-[#501228] dark:text-[#F9A8B8] text-[11px] font-mono font-extrabold text-center tabular-nums"
                >
                  z{zoomActual}
                </span>
                <button
                  type="button"
                  onClick={() => mapRef.current?.zoomOut()}
                  aria-label={t('mapaExt.alejar')}
                  title={t('mapaExt.alejar')}
                  className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors active:scale-95 ${tokens.botonControlMapa}`}
                >
                  <ZoomOut className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={resetearVista}
                  aria-label={t('mapaExt.restablecerVista')}
                  title={t('mapaExt.restablecerTitle')}
                  className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors active:scale-95 border-t border-slate-200 dark:border-white/10 ${tokens.botonControlMapa}`}
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              {/* Esquina Inferior Izquierda: Leyenda con Píldoras de Color */}
              <div className="absolute bottom-7 sm:bottom-4 left-4 z-[500] max-w-[calc(100%-2rem)]">
                {!esEscritorio && !leyendaMovilAbierta ? (
                  <button
                    type="button"
                    aria-expanded="false"
                    onClick={() => setLeyendaMovilAbierta(true)}
                    className={`px-3.5 py-2 rounded-2xl border-2 text-xs font-bold inline-flex items-center gap-2 ${tokens.superficieFlotante} ${tokens.focusRing}`}
                  >
                    <span className="w-5 h-5 rounded-lg bg-[#501228] text-white flex items-center justify-center">
                      <Layers className="w-3 h-3" aria-hidden="true" />
                    </span>
                    <span>{t('mapaExt.leyenda')}</span>
                  </button>
                ) : (
                  <div
                    className={`p-2 rounded-2xl border-2 text-[11px] flex flex-wrap items-center gap-2 backdrop-blur-md ${
                      tokens.esClaro
                        ? 'bg-white/95 border-[#501228]/25 shadow-[0_10px_25px_-5px_rgba(80,18,40,0.22)]'
                        : 'bg-[#1A1017]/95 border-[#F27B91]/40 shadow-xl'
                    }`}
                  >
                    <span className="px-2.5 py-1 rounded-xl bg-gradient-to-r from-[#501228] to-[#8A2348] text-white text-[10px] font-extrabold uppercase tracking-wider shadow-xs">
                      Estado Pet
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-900 dark:text-emerald-200 font-bold">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_6px_#10B981]" />
                      {t('mapaExt.permitidoDemo')}
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-900 dark:text-amber-200 font-bold">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shadow-[0_0_6px_#F59E0B]" />
                      {t('mapaExt.desconocidoAlerta')}
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-900 dark:text-rose-200 font-bold">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shadow-[0_0_6px_#F43F5E]" />
                      {t('mapaExt.noPermitido')}
                    </span>
                    {!esEscritorio && (
                      <button
                        type="button"
                        aria-label={t('mapaExt.ocultarLeyenda')}
                        onClick={() => setLeyendaMovilAbierta(false)}
                        className={`ml-1 p-1 rounded-lg ${tokens.botonControlMapa}`}
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Esquina Inferior Derecha: Insignia HUD de Telemetría Cartográfica */}
              <div
                aria-hidden="true"
                className={`hidden md:flex items-center gap-2 px-3 py-1.5 rounded-2xl border-2 text-[11px] font-bold absolute bottom-7 right-4 z-[500] backdrop-blur-md pointer-events-none ${
                  tokens.esClaro
                    ? 'bg-white/95 border-[#501228]/25 text-slate-800 shadow-[0_10px_25px_-5px_rgba(80,18,40,0.22)]'
                    : 'bg-[#1A1017]/95 border-[#F27B91]/40 text-[#FDF2F6] shadow-xl'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-[#F27B91] animate-ping" />
                <span className="text-[#501228] dark:text-[#F9A8B8] font-mono">GAM 9.93°N · 84.07°W</span>
                <span className="opacity-40">|</span>
                <span className="text-emerald-700 dark:text-emerald-300">{lugaresVisibles.length} nodos</span>
              </div>

              {/* Lienzo real de Leaflet */}
              <div ref={mapContainerRef} className="w-full h-full z-10" />

              {/* Tarjeta flotante para Corredor Verde o Alerta de Asfalto */}
              {elementoInfo && (
                <div
                  role="region"
                  aria-label={elementoInfo.data.nombre}
                  className={`absolute bottom-16 sm:bottom-14 right-4 left-4 sm:left-auto sm:w-80 z-[510] rounded-2xl border-2 p-4 space-y-2 text-left ${tokens.superficieFlotante}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span
                        className={`inline-block px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wide mb-1 ${
                          elementoInfo.tipo === 'corredor' ? tokens.corredorVerde : tokens.alertaAsfalto
                        }`}
                      >
                        {elementoInfo.tipo === 'corredor' ? t('mapaExt.corredorDemo') : t('mapaExt.alertaPodalDemo')}
                      </span>
                      <h3 className={`font-serif font-bold text-sm ${tokens.textoTitulo}`}>
                        {elementoInfo.data.nombre}
                      </h3>
                      <p className={`text-[11px] flex items-center gap-1 ${tokens.textoMuted}`}>
                        <MapPin className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>{elementoInfo.data.zona}</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={t('mapaExt.cerrarAviso')}
                      onClick={() => setElementoInfo(null)}
                      className={`p-1.5 rounded-lg border text-xs ${tokens.botonSecundario} ${tokens.focusRing}`}
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <p className={`text-xs leading-relaxed ${tokens.textoCuerpo}`}>
                    {elementoInfo.tipo === 'corredor'
                      ? `${elementoInfo.data.decibelios} dB · ${t('mapaExt.sombraDetalle')} ${elementoInfo.data.sombra}. ${elementoInfo.data.detalle}`
                      : `${elementoInfo.data.temp} · ${elementoInfo.data.alerta}`}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Panel Inferior en Móvil y Tablet (< 1024px) */}
          {!esEscritorio && (
            <PanelInferiorMovil
              tokens={tokens}
              expandido={panelMovilExpandido}
              onToggleExpandido={setPanelMovilExpandido}
              totalResultados={lugaresVisibles.length}
            >
              <ListaLugaresMapa
                tokens={tokens}
                lugares={lugaresVisibles}
                busqueda={busquedaInput}
                onBusquedaChange={setBusquedaInput}
                cargandoBusqueda={cargandoBusqueda}
                filtros={filtros}
                onFiltrosChange={setFiltros}
                orden={orden}
                onOrdenChange={setOrden}
                onLimpiarFiltros={handleLimpiarFiltros}
                lugarSeleccionado={lugarSeleccionado}
                onSeleccionarLugar={handleSeleccionarLugar}
                compacto
              />
            </PanelInferiorMovil>
          )}
        </div>
      </section>

      {/* Modal de detalle en móvil/tablet (< 1024px) con bloqueo de scroll y Escape */}
      {!esEscritorio && lugarSeleccionado && (
        <PanelDetalleLugar
          lugar={lugarSeleccionado}
          tokens={tokens}
          modo="modal"
          onCerrar={() => setLugarSeleccionado(null)}
          onCentrarEnMapa={(l) => {
            setLugarSeleccionado(null);
            moverMapa(l.lat, l.lng, 16);
          }}
          triggerRef={triggerDetalleRef}
        />
      )}
    </PageWrapper>
  );
}

export default MapaPage;
