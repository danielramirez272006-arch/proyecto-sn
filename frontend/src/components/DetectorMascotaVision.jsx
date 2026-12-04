import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Upload,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Stethoscope,
  MapPin,
  PhoneCall,
  History,
  Trash2,
  RefreshCw,
  ShieldAlert,
  Navigation,
  Dog,
  Activity,
  GitCompare,
  Scale,
  HeartPulse,
  Link2,
  X,
  ScanSearch
} from 'lucide-react';
import { Card } from './ui/Card';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';
import { useTema } from '../context/TemaContext';
import { useIdioma } from '../context/IdiomaContext';
import { useSesion } from '../hooks/useSesion';
import { fileToCompressedDataUrl, petVisionService } from '../shared/services/pet-vision-service';

const FOCUS_AREAS_DEFAULT = [
  { id: 'general', label: 'Inspección General y Perfil Físico' },
  { id: 'patas_almohadillas', label: 'Almohadillas y Patas (Quemaduras / Espinas)' },
  { id: 'piel_pelaje', label: 'Piel y Pelaje (Dermatitis, Alopecia, Irritación)' },
  { id: 'ojos_orejas', label: 'Ojos y Orejas (Secreción, Enrojecimiento, Otitis)' },
  { id: 'dientes_encias', label: 'Dientes y Encías (Sarro, Gingivitis)' },
  { id: 'heridas_sangrado', label: 'Heridas, Cortes o Sangrado Visible' },
  { id: 'garrapatas_parasitos', label: 'Garrapatas, Pulgas o Picaduras' },
  { id: 'peso_condicion', label: 'Condición Corporal (Peso Aproximado)' },
  { id: 'postura_movilidad', label: 'Postura, Cojera o Dolor al Caminar' },
  { id: 'golpe_calor_respiracion', label: 'Estrés Térmico, Jadeo Excesivo o Golpe de Calor' }
];

const SINTOMAS_RAPIDOS_I18N = {
  es: ['Decaído o sin apetito', 'Cojera o molestia al caminar', 'Piel roja o picazón', 'Ojos llorosos o secreción', 'Jadeo excesivo'],
  en: ['Lethargic or no appetite', 'Limping or pain walking', 'Red skin or itching', 'Watery eyes or discharge', 'Excessive panting'],
  zh: ['精神萎靡或食欲不振', '跛行或行走疼痛', '皮肤发红或瘙痒', '流泪或眼部分泌物', '过度喘气']
};

const TEXTOS_VISION = {
  es: {
    titulo: 'Detector de Mascotas & Pre-Triaje Visual IA',
    soloReales: 'Solo animales reales',
    subtitulo: 'Sube de 1 a 3 fotos reales de tu perro, gato u otra mascota para estimar raza, peso aproximado, estado visual y clínicas GAM cercanas.',
    usarFoto: 'Usar foto de',
    miMascota: 'mi mascota',
    paso1: '1. Fotografías',
    usarUrl: 'Usar enlace URL',
    ocultarUrl: 'Ocultar URL',
    soltar: 'Suelta tus fotos aquí',
    agregarOtra: 'Agregar otra foto',
    arrastra: 'Arrastra o haz clic para subir fotos',
    exif: 'Limpiamos metadatos EXIF/GPS automáticamente (Ley N.º 8968)',
    paso2: '2. Área a evaluar',
    paso3: '3. Síntomas u observaciones (opcional)',
    phSintomas: 'Ej.: Se lame mucho la pata delantera derecha después de caminar al mediodía, o tiene enrojecimiento en la oreja...',
    comparar: 'Comparar evolución contra un análisis previo (opcional)',
    nuevoIndep: 'Nuevo análisis independiente',
    aviso: 'Orientación aproximada por IA; no reemplaza consulta veterinaria.',
    gpsActivo: 'GPS activo (clínicas cercanas)',
    gpsDetectando: 'Detectando GPS...',
    gpsActivar: 'Activar GPS cercano',
    analizando: 'Analizando con Gemini Vision...',
    compararBtn: 'Comparar evolución',
    analizarBtn: 'Analizar mascota',
    historialTitulo: 'Historial Reciente de Pre-Triaje Visual',
    actualizar: 'Actualizar',
    cargando: 'Cargando...',
    sinHistorial: 'Aún no hay análisis recientes registrados en esta sesión.',
    ver: 'Ver',
    seguir: 'Seguir'
  },
  en: {
    titulo: 'AI Pet Detector & Visual Pre-Triage',
    soloReales: 'Real animals only',
    subtitulo: 'Upload 1 to 3 real photos of your dog, cat, or other pet to estimate breed, approximate weight, visual condition, and nearby GAM clinics.',
    usarFoto: 'Use photo of',
    miMascota: 'my pet',
    paso1: '1. Photographs',
    usarUrl: 'Use image URL',
    ocultarUrl: 'Hide URL',
    soltar: 'Drop your photos here',
    agregarOtra: 'Add another photo',
    arrastra: 'Drag & drop or click to upload photos',
    exif: 'EXIF/GPS metadata is stripped automatically (Law No. 8968)',
    paso2: '2. Area to evaluate',
    paso3: '3. Symptoms or notes (optional)',
    phSintomas: 'E.g., Licking front right paw after noon walk, or redness in ear...',
    comparar: 'Compare evolution against a previous analysis (optional)',
    nuevoIndep: 'New independent analysis',
    aviso: 'Approximate AI guidance; does not replace a veterinary exam.',
    gpsActivo: 'GPS active (nearby clinics)',
    gpsDetectando: 'Detecting GPS...',
    gpsActivar: 'Enable nearby GPS',
    analizando: 'Analyzing with Gemini Vision...',
    compararBtn: 'Compare progress',
    analizarBtn: 'Analyze pet',
    historialTitulo: 'Recent Visual Pre-Triage History',
    actualizar: 'Refresh',
    cargando: 'Loading...',
    sinHistorial: 'No recent analyses recorded in this session yet.',
    ver: 'View',
    seguir: 'Follow up'
  },
  zh: {
    titulo: 'AI 宠物识别与视觉预检分诊',
    soloReales: '仅限真实动物',
    subtitulo: '上传 1 至 3 张真实宠物照片，即可估算品种、体重范围、外观健康状况并推荐附近的 24 小时动物医院。',
    usarFoto: '使用照片：',
    miMascota: '我的宠物',
    paso1: '1. 上传照片',
    usarUrl: '使用图片链接',
    ocultarUrl: '隐藏链接',
    soltar: '将照片拖放到此处',
    agregarOtra: '添加更多照片',
    arrastra: '拖放或点击上传照片',
    exif: '自动清除 EXIF/GPS 隐私元数据（第 8968 号法）',
    paso2: '2. 评估部位',
    paso3: '3. 症状或观察记录（可选）',
    phSintomas: '例如：中午散步后频繁舔右前爪，或耳朵发红...',
    comparar: '与历史分析对比变化趋势（可选）',
    nuevoIndep: '新的独立分析',
    aviso: 'AI 辅助参考建议，不能替代执业兽医的面对面诊断。',
    gpsActivo: 'GPS 已开启（优先附近医院）',
    gpsDetectando: '正在定位...',
    gpsActivar: '开启附近定位',
    analizando: '正在使用 Gemini Vision 分析...',
    compararBtn: '对比变化',
    analizarBtn: '开始识别与分析',
    historialTitulo: '近期视觉预检记录',
    actualizar: '刷新',
    cargando: '加载中...',
    sinHistorial: '当前会话暂无分析记录。',
    ver: '查看',
    seguir: '跟进'
  }
};

function badgePorSeveridad(level) {
  if (level === 'urgente') return { variant: 'danger', label: 'URGENTE · Atención Inmediata' };
  if (level === 'moderado') return { variant: 'warning', label: 'MODERADO · Revisión 24-48h' };
  return { variant: 'success', label: 'LEVE · Observación y Cuidados' };
}

export function DetectorMascotaVision({ compact = false }) {
  const { esClaro, esMorado } = useTema();
  const { idioma } = useIdioma();
  const { mascota } = useSesion();
  const fileInputRef = useRef(null);
  const tv = TEXTOS_VISION[idioma] || TEXTOS_VISION.es;
  const sintomasChips = SINTOMAS_RAPIDOS_I18N[idioma] || SINTOMAS_RAPIDOS_I18N.es;

  const [focusAreas, setFocusAreas] = useState(FOCUS_AREAS_DEFAULT);
  const [focusArea, setFocusArea] = useState('general');
  const [imagenes, setImagenes] = useState([]); // [{ name, dataUrl }] (1 a 3)
  const [photoUrl, setPhotoUrl] = useState('');
  const [sintomas, setSintomas] = useState('');
  const [previousAnalysisId, setPreviousAnalysisId] = useState('');

  const [analizando, setAnalizando] = useState(false);
  const [arrastrando, setArrastrando] = useState(false);
  const [mostrarUrl, setMostrarUrl] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [resultado, setResultado] = useState(null);
  const [ubicacionUsuario, setUbicacionUsuario] = useState(null); // { lat, lng }
  const [estadoUbicacion, setEstadoUbicacion] = useState('gam'); // 'detectando' | 'activa' | 'gam'

  const [historial, setHistorial] = useState([]);
  const [cargandoHistorial, setCargandoHistorial] = useState(false);

  const solicitarUbicacion = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setEstadoUbicacion('gam');
      return;
    }
    setEstadoUbicacion('detectando');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUbicacionUsuario({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude
        });
        setEstadoUbicacion('activa');
      },
      () => {
        setEstadoUbicacion('gam');
      },
      { enableHighAccuracy: false, timeout: 4500, maximumAge: 300000 }
    );
  }, []);

  useEffect(() => {
    solicitarUbicacion();
  }, [solicitarUbicacion]);

  const cargarDatosIniciales = useCallback(async () => {
    try {
      const areas = await petVisionService.getFocusAreas();
      if (areas.length > 0) setFocusAreas(areas);
    } catch {
      // Mantiene FOCUS_AREAS_DEFAULT si falla la carga inicial
    }

    setCargandoHistorial(true);
    try {
      const items = await petVisionService.getHistory(8);
      setHistorial(items);
    } catch {
      // Historial opcional
    } finally {
      setCargandoHistorial(false);
    }
  }, []);

  useEffect(() => {
    cargarDatosIniciales();
  }, [cargarDatosIniciales]);

  const procesarArchivos = async (fileList) => {
    const files = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
    if (files.length === 0) return;
    setErrorMsg('');

    const cupoRestante = Math.max(0, 3 - imagenes.length);
    const seleccionados = files.slice(0, cupoRestante);
    if (files.length > cupoRestante) {
      setErrorMsg('Puedes analizar hasta 3 fotografías por evaluación.');
    }

    try {
      const procesados = await Promise.all(
        seleccionados.map(async (f) => ({
          name: f.name,
          dataUrl: await fileToCompressedDataUrl(f)
        }))
      );
      setImagenes((prev) => [...prev, ...procesados].slice(0, 3));
      setPhotoUrl('');
    } catch (err) {
      setErrorMsg(err?.message || 'No se pudieron procesar las imágenes seleccionadas.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSeleccionarArchivos = async (e) => {
    await procesarArchivos(e.target.files);
  };

  const handleDropArchivos = async (e) => {
    e.preventDefault();
    setArrastrando(false);
    await procesarArchivos(e.dataTransfer?.files);
  };

  const agregarSintomaRapido = (chip) => {
    setSintomas((prev) => {
      const actual = prev.trim();
      if (!actual) return chip;
      if (actual.toLowerCase().includes(chip.toLowerCase())) return prev;
      return `${actual}, ${chip.toLowerCase()}`;
    });
  };

  const usarFotoPerfilMascota = () => {
    const fotoGuardada = mascota?.foto || mascota?.photoUrl;
    if (!fotoGuardada) return;
    setErrorMsg('');
    if (fotoGuardada.startsWith('data:image/')) {
      setImagenes([{ name: `${mascota?.nombre || 'Mascota'}.jpg`, dataUrl: fotoGuardada }]);
      setPhotoUrl('');
    } else {
      setImagenes([]);
      setPhotoUrl(fotoGuardada);
    }
  };

  const ejecutarAnalisis = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const imgs = imagenes.map((i) => i.dataUrl);
    if (imgs.length === 0 && !photoUrl.trim()) {
      setErrorMsg('Sube al menos 1 fotografía de tu perro (o pega una URL pública) para iniciar el análisis.');
      return;
    }

    setAnalizando(true);
    try {
      const petContext =
        mascota?.nombre && mascota.nombre !== 'Sin mascota registrada'
          ? {
              nombre: mascota.nombre,
              especie: mascota.especie || 'Canino',
              raza: mascota.raza,
              pesoKg: mascota.pesoKg,
              edadAnos: mascota.edadAnos,
              alergias: mascota.alergias
            }
          : { especie: 'Canino' };

      const args = {
        imagesBase64: imgs,
        photoUrl: imgs.length === 0 ? photoUrl.trim() : '',
        focusArea,
        symptoms: sintomas.trim(),
        petContext,
        ...(ubicacionUsuario ? { lat: ubicacionUsuario.lat, lng: ubicacionUsuario.lng } : {})
      };

      const res = previousAnalysisId
        ? await petVisionService.compareFollowUp({ ...args, previousAnalysisId })
        : await petVisionService.analyzePhotos(args);

      setResultado(res);
      const items = await petVisionService.getHistory(8).catch(() => null);
      if (items) setHistorial(items);
    } catch (err) {
      setResultado(null);
      setErrorMsg(err?.message || 'No se pudo completar el análisis visual. Verifica la conexión con el backend.');
    } finally {
      setAnalizando(false);
    }
  };

  const cargarReporteDesdeHistorial = async (analysisId) => {
    if (!analysisId) return;
    setErrorMsg('');
    try {
      const item = await petVisionService.getAnalysisById(analysisId);
      setResultado(item);
    } catch (err) {
      setErrorMsg(err?.message || 'El detalle completo de ese análisis ya no está en memoria del servidor.');
    }
  };

  const sev = badgePorSeveridad(resultado?.visual_health_triage?.severity_level);
  const perfil = resultado?.approximate_profile;
  const triage = resultado?.visual_health_triage;
  const plan = resultado?.veterinary_action_plan;
  const clinicas = Array.isArray(resultado?.recommended_vet_clinics) ? resultado.recommended_vet_clinics : [];

  const superficieInput = esClaro
    ? 'bg-slate-50 border-slate-300 text-slate-900'
    : esMorado
      ? 'bg-[#1F0E19] border-[#F27B91]/25 text-[#FDF2F6]'
      : 'bg-[#162032] border-white/15 text-[#E8EDF5]';

  return (
    <div className="space-y-6 text-left">
      <Card className={compact ? 'p-4 sm:p-5 space-y-5' : 'p-5 sm:p-7 space-y-6'}>
        {/* Cabecera */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-current/10">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#501228] to-[#89284B] border border-[#F27B91]/40 shadow-[0_8px_20px_-6px_rgba(242,123,145,0.45)] flex items-center justify-center shrink-0 text-[#F27B91]">
              <ScanSearch className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-serif font-bold text-lg sm:text-xl tracking-tight">
                  {tv.titulo}
                </h3>
                <Badge variant="info">Gemini Vision</Badge>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/12 text-emerald-600 dark:text-emerald-300 border border-emerald-500/25">
                  {tv.soloReales}
                </span>
              </div>
              <p className="text-xs opacity-75 leading-relaxed">
                {tv.subtitulo}
              </p>
            </div>
          </div>

          {(mascota?.foto || mascota?.photoUrl) && (
            <Button type="button" size="sm" variant="secondary" icon={Dog} onClick={usarFotoPerfilMascota}>
              {tv.usarFoto} {mascota?.nombre || tv.miMascota}
            </Button>
          )}
        </div>

        {/* Formulario de análisis */}
        <form onSubmit={ejecutarAnalisis} className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Subida de fotos */}
            <div className="lg:col-span-5 space-y-3">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold uppercase tracking-wider opacity-80">
                  {tv.paso1} ({imagenes.length}/3)
                </label>
                {imagenes.length === 0 && (
                  <button
                    type="button"
                    onClick={() => setMostrarUrl((v) => !v)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold opacity-75 hover:opacity-100 text-[#501228] dark:text-[#F27B91] cursor-pointer"
                  >
                    <Link2 className="w-3 h-3" />
                    <span>{mostrarUrl ? tv.ocultarUrl : tv.usarUrl}</span>
                  </button>
                )}
              </div>

              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setArrastrando(true);
                }}
                onDragLeave={() => setArrastrando(false)}
                onDrop={handleDropArchivos}
                className={`p-5 rounded-2xl border-2 border-dashed cursor-pointer transition-all text-center space-y-2.5 ${
                  arrastrando
                    ? 'border-[#F27B91] bg-[#501228]/15 scale-[1.01]'
                    : esClaro
                      ? 'border-slate-300 hover:border-[#501228] bg-gradient-to-b from-slate-50 to-white'
                      : 'border-white/20 hover:border-[#F27B91]/60 bg-gradient-to-b from-white/[0.04] to-transparent'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  onChange={handleSeleccionarArchivos}
                  className="hidden"
                />
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#501228]/20 to-[#F27B91]/20 border border-[#F27B91]/30 text-[#501228] dark:text-[#F27B91] flex items-center justify-center mx-auto shadow-sm">
                  {imagenes.length > 0 ? <Camera className="w-5 h-5" /> : <Upload className="w-5 h-5" />}
                </div>
                <div className="space-y-0.5">
                  <p className="text-xs sm:text-sm font-semibold">
                    {arrastrando
                      ? tv.soltar
                      : imagenes.length > 0
                        ? `${tv.agregarOtra} (${imagenes.length}/3)`
                        : tv.arrastra}
                  </p>
                  <p className="text-[11px] opacity-65">
                    {tv.exif}
                  </p>
                </div>
              </div>

              {imagenes.length > 0 && (
                <div className="grid grid-cols-3 gap-2.5">
                  {imagenes.map((img, idx) => (
                    <div
                      key={`${img.name}-${idx}`}
                      className="group relative aspect-square rounded-2xl overflow-hidden border border-current/15 shadow-sm"
                    >
                      <img
                        src={img.dataUrl}
                        alt={img.name}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-black/70 text-white text-[10px] font-semibold">
                        Foto {idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => setImagenes((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label="Quitar fotografía"
                        className="absolute top-1.5 right-1.5 p-1.5 rounded-xl bg-black/75 text-white hover:bg-rose-600 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {imagenes.length === 0 && mostrarUrl && (
                <div className="p-3 rounded-2xl border border-current/10 bg-current/[0.02] space-y-1.5">
                  <label className="block text-[11px] font-semibold opacity-75">
                    Enlace directo de imagen pública:
                  </label>
                  <input
                    type="url"
                    value={photoUrl}
                    onChange={(e) => setPhotoUrl(e.target.value)}
                    placeholder="https://ejemplo.com/mascota.jpg"
                    className={`w-full px-3 py-2 rounded-xl border text-xs focus:ring-2 focus:ring-[#F27B91]/40 focus:border-[#F27B91]/60 outline-none transition-all ${superficieInput}`}
                  />
                </div>
              )}
            </div>

            {/* Área clínica + Síntomas + Seguimiento */}
            <div className="lg:col-span-7 flex flex-col justify-between space-y-3.5">
              <div className="space-y-3.5">
                <div>
                  <label htmlFor="vision-focus-area" className="block text-xs font-bold uppercase tracking-wider opacity-80 mb-1.5">
                    {tv.paso2}
                  </label>
                  <select
                    id="vision-focus-area"
                    value={focusArea}
                    onChange={(e) => setFocusArea(e.target.value)}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm focus:ring-2 focus:ring-[#F27B91]/40 focus:border-[#F27B91]/60 outline-none transition-all ${superficieInput}`}
                  >
                    {focusAreas.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label htmlFor="vision-symptoms" className="block text-xs font-bold uppercase tracking-wider opacity-80">
                    {tv.paso3}
                  </label>
                  <textarea
                    id="vision-symptoms"
                    rows={3}
                    value={sintomas}
                    onChange={(e) => setSintomas(e.target.value)}
                    placeholder={tv.phSintomas}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm focus:ring-2 focus:ring-[#F27B91]/40 focus:border-[#F27B91]/60 outline-none transition-all ${superficieInput}`}
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {sintomasChips.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => agregarSintomaRapido(chip)}
                        className="px-2.5 py-1 rounded-full text-[11px] font-medium border border-current/15 bg-current/[0.04] hover:bg-[#501228]/15 hover:border-[#F27B91]/40 transition-colors cursor-pointer"
                      >
                        + {chip}
                      </button>
                    ))}
                  </div>
                </div>

                {historial.length > 0 && (
                  <div>
                    <label htmlFor="vision-followup" className="block text-[11px] font-semibold opacity-80 mb-1.5 flex items-center gap-1.5">
                      <GitCompare className="w-3.5 h-3.5 text-[#F27B91]" />
                      <span>{tv.comparar}</span>
                    </label>
                    <select
                      id="vision-followup"
                      value={previousAnalysisId}
                      onChange={(e) => setPreviousAnalysisId(e.target.value)}
                      className={`w-full px-3.5 py-2 rounded-xl border text-xs focus:ring-2 focus:ring-[#F27B91]/40 focus:border-[#F27B91]/60 outline-none transition-all ${superficieInput}`}
                    >
                      <option value="">{tv.nuevoIndep}</option>
                      {historial.map((h) => {
                        let inp = {};
                        try {
                          inp = typeof h.input_summary === 'string' ? JSON.parse(h.input_summary) : h.input_summary || {};
                        } catch {}
                        const aId = h.analysis_id || inp.analysis_id || h.id;
                        return (
                          <option key={h.id || aId} value={aId}>
                            {aId} · {inp.focus_area || 'general'} ({h.created_at ? new Date(h.created_at).toLocaleDateString() : 'reciente'})
                          </option>
                        );
                      })}
                    </select>
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-current/10 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 text-[11px] opacity-80">
                  <span className="flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span>{tv.aviso}</span>
                  </span>
                  <button
                    type="button"
                    onClick={solicitarUbicacion}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-current/15 bg-current/[0.04] hover:border-[#F27B91]/50 transition-colors cursor-pointer"
                    title="Detectar tu ubicación GPS para priorizar veterinarias de emergencia cercanas"
                  >
                    <MapPin className={`w-3 h-3 ${estadoUbicacion === 'activa' ? 'text-emerald-400' : 'text-[#F27B91]'}`} />
                    <span>
                      {estadoUbicacion === 'activa'
                        ? tv.gpsActivo
                        : estadoUbicacion === 'detectando'
                          ? tv.gpsDetectando
                          : tv.gpsActivar}
                    </span>
                  </button>
                </div>
                <Button type="submit" variant="primary" icon={Sparkles} disabled={analizando}>
                  {analizando ? tv.analizando : previousAnalysisId ? tv.compararBtn : tv.analizarBtn}
                </Button>
              </div>
            </div>
          </div>
        </form>

        {analizando && (
          <div className="p-4 rounded-2xl border border-cyan-400/35 bg-cyan-500/10 flex items-center gap-3 text-xs animate-pulse">
            <Sparkles className="w-4 h-4 text-cyan-400 shrink-0" />
            <div>
              <p className="font-bold">Verificando animal real y realizando pre-triaje visual...</p>
              <p className="opacity-75">Evaluando especie, peso aproximado, condición corporal y posibles signos clínicos.</p>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="p-4 rounded-2xl bg-rose-500/12 border-2 border-rose-500/40 text-rose-700 dark:text-rose-200 flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-rose-500/20 text-rose-500 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-0.5 text-xs">
                <p className="font-bold text-sm">No se pudo generar el diagnóstico</p>
                <p className="leading-relaxed opacity-95">{errorMsg}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setErrorMsg('');
                setImagenes([]);
                setPhotoUrl('');
              }}
              aria-label="Limpiar alerta y fotos"
              className="p-1.5 rounded-xl hover:bg-rose-500/20 transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </Card>

      {/* Resultado del Detector & Pre-Triaje */}
      {resultado && (
        <div className="space-y-4">
          <Card className="p-5 sm:p-6 space-y-5 border-cyan-400/30">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-current/10">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={sev.variant}>{sev.label}</Badge>
                <Badge variant="info">
                  Confianza: {Math.round((resultado.confidence_score || 0) * 100)}% ({resultado.confidence_label || 'media'})
                </Badge>
                <span className="text-[11px] font-mono opacity-65">
                  {resultado.fallback_used ? 'Respaldo local heurístico' : `${resultado.provider || 'Gemini Vision'} · ${resultado.model || ''}`}
                </span>
              </div>
              <span className="text-[11px] font-mono opacity-65">ID: {resultado.analysis_id}</span>
            </div>

            {/* Veredicto Directo: ¿Ocupa ir a Emergencias o se puede tratar en casa / consulta? */}
            {triage && (
              <div
                className={`p-4 rounded-2xl border-2 space-y-3 ${
                  triage.immediate_emergency || triage.severity_level === 'urgente'
                    ? 'bg-rose-500/15 border-rose-500/60 text-rose-800 dark:text-rose-200'
                    : triage.severity_level === 'moderado'
                      ? 'bg-amber-500/15 border-amber-500/50 text-amber-900 dark:text-amber-200'
                      : 'bg-emerald-500/12 border-emerald-500/45 text-emerald-900 dark:text-emerald-200'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    {triage.immediate_emergency || triage.severity_level === 'urgente' ? (
                      <AlertTriangle className="w-6 h-6 text-rose-500 shrink-0 mt-0.5" />
                    ) : triage.severity_level === 'moderado' ? (
                      <Stethoscope className="w-6 h-6 text-amber-500 shrink-0 mt-0.5" />
                    ) : (
                      <CheckCircle2 className="w-6 h-6 text-emerald-500 shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-0.5">
                      <p className="font-bold text-sm sm:text-base">
                        {triage.immediate_emergency || triage.severity_level === 'urgente'
                          ? '🚨 REQUIERE EMERGENCIAS VETERINARIAS DE INMEDIATO'
                          : triage.severity_level === 'moderado'
                            ? '🩺 No es emergencia crítica, pero requiere consulta veterinaria (24–48 h)'
                            : '✅ Estado estable: se puede observar y cuidar en casa'}
                      </p>
                      <p className="text-xs opacity-90">
                        {triage.vet_escalation_message ||
                          (triage.requires_vet_visit
                            ? 'Acude con un médico veterinario siguiendo las clínicas recomendadas abajo.'
                            : 'Sin signos visuales graves detectados; aplica los primeros cuidados y vigila cambios.')}
                      </p>
                    </div>
                  </div>
                  {plan?.urgency_timeline && (
                    <span className="text-[11px] font-bold px-3 py-1.5 rounded-xl bg-black/15 dark:bg-white/10 shrink-0 self-start sm:self-center">
                      {plan.urgency_timeline}
                    </span>
                  )}
                </div>

                {(triage.immediate_emergency || triage.severity_level === 'urgente') && clinicas[0] && (
                  <div className="p-3.5 rounded-xl bg-rose-950/20 dark:bg-black/35 border border-rose-500/45 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold uppercase tracking-wider text-[10px] px-2 py-0.5 rounded-md bg-rose-600 text-white">
                          Veterinaria de emergencia más cercana
                        </span>
                        {clinicas[0].distance_km != null && (
                          <span className="font-semibold opacity-90">
                            A {clinicas[0].distance_km} km
                          </span>
                        )}
                      </div>
                      <p className="font-bold text-sm">{clinicas[0].name}</p>
                      <p className="flex items-start gap-1.5 opacity-95">
                        <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                        <span>
                          <strong>Dirección:</strong> {clinicas[0].address} ({clinicas[0].zone})
                        </span>
                      </p>
                      <p className="flex items-center gap-1.5 opacity-95">
                        <PhoneCall className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                        <span>
                          <strong>Contacto:</strong> {clinicas[0].phone}
                        </span>
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {clinicas[0].phone && (
                        <a
                          href={clinicas[0].call_link || `tel:${clinicas[0].phone}`}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold shadow-sm transition-colors"
                        >
                          <PhoneCall className="w-3.5 h-3.5" />
                          <span>Llamar {clinicas[0].phone}</span>
                        </a>
                      )}
                      {(clinicas[0].navigation_links?.google_maps || clinicas[0].navigation_links?.waze) && (
                        <a
                          href={clinicas[0].navigation_links?.google_maps || clinicas[0].navigation_links?.waze}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-current/25 font-semibold hover:bg-white/10 transition-colors"
                        >
                          <Navigation className="w-3.5 h-3.5" />
                          <span>Ir ahora</span>
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Perfil físico detectado */}
            {perfil && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-2xl bg-current/[0.04] border border-current/10 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider opacity-65 flex items-center gap-1">
                    <Dog className="w-3 h-3 text-[#F27B91]" />
                    <span>Especie / Raza</span>
                  </span>
                  <strong className="text-xs sm:text-sm block">{perfil.estimated_breed || perfil.species}</strong>
                </div>
                <div className="p-3.5 rounded-2xl bg-current/[0.04] border border-current/10 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider opacity-65 flex items-center gap-1">
                    <Scale className="w-3 h-3 text-cyan-400" />
                    <span>Peso aprox.</span>
                  </span>
                  <strong className="text-xs sm:text-sm block">{perfil.estimated_weight_range_kg || `${perfil.estimated_weight_kg} kg`}</strong>
                </div>
                <div className="p-3.5 rounded-2xl bg-current/[0.04] border border-current/10 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider opacity-65 flex items-center gap-1">
                    <HeartPulse className="w-3 h-3 text-emerald-400" />
                    <span>Etapa / Condición</span>
                  </span>
                  <strong className="text-xs sm:text-sm block">
                    {perfil.estimated_age_stage} · {perfil.body_condition}
                  </strong>
                </div>
                <div className="p-3.5 rounded-2xl bg-current/[0.04] border border-current/10 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider opacity-65 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-amber-400" />
                    <span>Manto y calor</span>
                  </span>
                  <strong className="text-xs sm:text-sm block">
                    {perfil.coat_color_and_type}
                    {perfil.brachycephalic_or_heat_sensitive ? ' · Sensible al calor' : ''}
                  </strong>
                </div>
              </div>
            )}

            {/* Resumen clínico visual */}
            {triage && (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-current/[0.04] border border-current/10 space-y-1.5">
                  <p className="text-xs font-bold uppercase tracking-wider opacity-70 flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-cyan-500" />
                    <span>Resumen del Pre-Triaje Visual</span>
                  </p>
                  <p className="text-xs sm:text-sm leading-relaxed">{triage.visual_summary}</p>
                </div>

                {Array.isArray(triage.detected_issues) && triage.detected_issues.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wider opacity-70">Hallazgos observados</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {triage.detected_issues.map((issue, idx) => (
                        <div key={idx} className="p-3 rounded-xl border border-current/10 bg-current/[0.02] space-y-1 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold">{issue.area || 'Zona evaluada'}</span>
                            <Badge variant={badgePorSeveridad(issue.severity).variant}>{issue.severity}</Badge>
                          </div>
                          <p>{issue.finding}</p>
                          {issue.approximate_cause && (
                            <p className="text-[11px] opacity-70">Causa posible: {issue.approximate_cause}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  {Array.isArray(triage.home_care_tips) && triage.home_care_tips.length > 0 && (
                    <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 space-y-1.5">
                      <p className="font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Primeros cuidados seguros</span>
                      </p>
                      <ul className="list-disc pl-4 space-y-1">
                        {triage.home_care_tips.map((tip, i) => <li key={i}>{tip}</li>)}
                      </ul>
                    </div>
                  )}

                  {Array.isArray(triage.what_not_to_do) && triage.what_not_to_do.length > 0 && (
                    <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/25 space-y-1.5">
                      <p className="font-bold text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4" />
                        <span>Qué NO hacer</span>
                      </p>
                      <ul className="list-disc pl-4 space-y-1">
                        {triage.what_not_to_do.map((item, i) => <li key={i}>{item}</li>)}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Plan de Acción Veterinaria */}
            {plan && (
              <div className="p-4 rounded-2xl border border-current/15 bg-current/[0.03] space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-sm flex items-center gap-1.5">
                    <Stethoscope className="w-4 h-4 text-[#F27B91]" />
                    <span>Especialista recomendado: {plan.recommended_specialist}</span>
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#501228] text-white font-semibold text-[11px]">
                    {plan.urgency_timeline}
                  </span>
                </div>

                {Array.isArray(plan.questions_for_your_vet) && plan.questions_for_your_vet.length > 0 && (
                  <div>
                    <p className="font-semibold opacity-75 mb-1">Preguntas útiles para tu veterinario:</p>
                    <ul className="list-disc pl-4 space-y-0.5 opacity-90">
                      {plan.questions_for_your_vet.map((q, i) => <li key={i}>{q}</li>)}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Clínicas Veterinarias GAM recomendadas */}
            {clinicas.length > 0 && (
              <div className="space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider opacity-75">
                  Clínicas Veterinarias GAM Recomendadas
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {clinicas.slice(0, 4).map((cl) => (
                    <div key={cl.id || cl.name} className="p-3.5 rounded-2xl border border-current/15 bg-current/[0.02] space-y-2 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-sm">{cl.name}</p>
                          <p className="opacity-70 flex items-center gap-1 mt-0.5">
                            <MapPin className="w-3 h-3 shrink-0 text-[#F27B91]" />
                            <span>
                              {cl.zone} · {cl.address}
                              {cl.distance_km != null ? ` (${cl.distance_km} km)` : ''}
                            </span>
                          </p>
                        </div>
                        {cl.is_24h_verified && <Badge variant="danger">24 Horas</Badge>}
                      </div>
                      <p className="text-[11px] opacity-80">{cl.specialty}</p>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {cl.phone && (
                          <a
                            href={cl.call_link || `tel:${cl.phone}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#501228] text-white font-semibold"
                          >
                            <PhoneCall className="w-3 h-3" />
                            <span>{cl.phone}</span>
                          </a>
                        )}
                        {(cl.navigation_links?.google_maps || cl.navigation_links?.waze || cl.navigation?.google_maps_url) && (
                          <a
                            href={cl.navigation_links?.google_maps || cl.navigation_links?.waze || cl.navigation?.google_maps_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-current/20 font-semibold hover:bg-current/5"
                          >
                            <Navigation className="w-3 h-3" />
                            <span>Cómo llegar</span>
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {resultado.legal_disclaimer && (
              <p className="text-[11px] opacity-65 pt-2 border-t border-current/10">
                {resultado.legal_disclaimer}
              </p>
            )}
          </Card>
        </div>
      )}

      {/* Historial reciente */}
      <Card className="p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h4 className="font-serif font-bold text-sm sm:text-base flex items-center gap-2">
            <History className="w-4 h-4 text-[#F27B91]" />
            <span>{tv.historialTitulo}</span>
          </h4>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            icon={RefreshCw}
            disabled={cargandoHistorial}
            onClick={cargarDatosIniciales}
          >
            {cargandoHistorial ? tv.cargando : tv.actualizar}
          </Button>
        </div>

        {historial.length === 0 ? (
          <p className="text-xs opacity-70">
            {tv.sinHistorial}
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {historial.map((h) => {
              let inp = {};
              let out = {};
              try {
                inp = typeof h.input_summary === 'string' ? JSON.parse(h.input_summary) : h.input_summary || {};
              } catch {}
              try {
                out = typeof h.output_summary === 'string' ? JSON.parse(h.output_summary) : h.output_summary || {};
              } catch {}
              const aId = h.analysis_id || inp.analysis_id || h.id;
              return (
                <div
                  key={h.id || aId}
                  className="p-3 rounded-xl border border-current/10 bg-current/[0.02] flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <Badge variant={badgePorSeveridad(out.severity_level).variant}>
                        {out.severity_level || 'leve'}
                      </Badge>
                      <span className="font-mono text-[11px] truncate">{inp.focus_area || 'general'}</span>
                    </div>
                    <p className="text-[11px] opacity-70 truncate">
                      {out.recommended_specialist || 'Evaluación general'} ·{' '}
                      {h.created_at ? new Date(h.created_at).toLocaleString() : 'reciente'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => cargarReporteDesdeHistorial(aId)}
                    >
                      {tv.ver}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="primary"
                      onClick={() => {
                        setPreviousAnalysisId(aId);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    >
                      {tv.seguir}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}

export default DetectorMascotaVision;
