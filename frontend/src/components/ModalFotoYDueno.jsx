import React, { useState } from 'react';
import { Camera, Building2, Upload, CheckCircle2, AlertTriangle, ExternalLink, Loader2 } from 'lucide-react';
import { Modal } from './ui/Modal';
import { Button } from './ui/Button';
import { api } from '../shared/services/api-client';
import { useSesion } from '../context/SesionContext';

export function ModalFotoYDueno({ abierto, onClose, placeId, placeName }) {
  const { usuario } = useSesion();
  const estaAutenticado = Boolean(usuario);
  const [tab, setTab] = useState('foto'); // 'foto' | 'dueno'
  const [photoType, setPhotoType] = useState('terraza');
  const [preview, setPreview] = useState('');
  const [imageBase64, setImageBase64] = useState('');
  const [altText, setAltText] = useState('');

  const [businessEmail, setBusinessEmail] = useState('');
  const [businessPhone, setBusinessPhone] = useState('');
  const [verificationMethod, setVerificationMethod] = useState('domain_email');
  const [evidenceNotes, setEvidenceNotes] = useState('');

  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');

  if (!abierto || !placeId) return null;

  const handleFileChange = (e) => {
    setError('');
    setMensaje('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      setError('La imagen no debe superar los 6 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      setPreview(result);
      setImageBase64(result);
    };
    reader.readAsDataURL(file);
  };

  const handleUploadPhoto = async (e) => {
    e.preventDefault();
    setError('');
    setMensaje('');
    if (!estaAutenticado) {
      setError('Inicia sesión para subir una fotografía real del restaurante.');
      return;
    }
    if (!imageBase64) {
      setError('Selecciona una imagen (JPG, PNG o WebP).');
      return;
    }
    setEnviando(true);
    try {
      const res = await api.post(`/places/${encodeURIComponent(placeId)}/photos/community`, {
        image_base64: imageBase64,
        photo_type: photoType,
        alt_text: altText.trim(),
      });
      if (res?.is_verified_owner) {
        setMensaje('¡Foto oficial publicada inmediatamente como dueño verificado!');
      } else {
        setMensaje('¡Gracias! Tu foto fue enviada a moderación y se publicará al ser aprobada.');
      }
      setPreview('');
      setImageBase64('');
      setAltText('');
    } catch (err) {
      setError(err?.message || 'No se pudo subir la fotografía.');
    } finally {
      setEnviando(false);
    }
  };

  const handleClaimOwner = async (e) => {
    e.preventDefault();
    setError('');
    setMensaje('');
    if (!estaAutenticado) {
      setError('Inicia sesión con tu cuenta para reclamar este comercio.');
      return;
    }
    if (!businessEmail.trim() && !businessPhone.trim()) {
      setError('Indica al menos un correo corporativo o teléfono del comercio.');
      return;
    }
    setEnviando(true);
    try {
      await api.post(`/places/${encodeURIComponent(placeId)}/claim-owner`, {
        business_email: businessEmail.trim() || null,
        business_phone: businessPhone.trim() || null,
        verification_method: verificationMethod,
        evidence_notes: evidenceNotes.trim(),
      });
      setMensaje('Solicitud enviada. Un administrador verificará tu propiedad para habilitar la publicación directa de fotos oficiales.');
      setBusinessEmail('');
      setBusinessPhone('');
      setEvidenceNotes('');
    } catch (err) {
      setError(err?.message || 'No se pudo registrar la solicitud de propietario.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Modal
      abierto={abierto}
      onClose={onClose}
      titulo={`Fotografía y Propietario — ${placeName || 'Restaurante'}`}
      tamano="md"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
          <div className="inline-flex rounded-xl bg-white/5 p-1 gap-1">
            <button
              type="button"
              onClick={() => { setTab('foto'); setError(''); setMensaje(''); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                tab === 'foto' ? 'bg-[#55152D] text-white' : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              <Camera className="w-3.5 h-3.5" />
              Subir foto real
            </button>
            <button
              type="button"
              onClick={() => { setTab('dueno'); setError(''); setMensaje(''); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                tab === 'dueno' ? 'bg-[#55152D] text-white' : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              Soy el dueño
            </button>
          </div>

          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${placeName || ''} Costa Rica`)}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#F27B91] hover:underline"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Ver fotos en Google Maps
          </a>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-200 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {mensaje && (
          <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-200 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{mensaje}</span>
          </div>
        )}

        {tab === 'foto' ? (
          <form onSubmit={handleUploadPhoto} className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#CBD5E1]">Tipo de fotografía</label>
              <select
                value={photoType}
                onChange={(e) => setPhotoType(e.target.value)}
                className="w-full rounded-xl bg-[#0F172A] border border-white/10 px-3 py-2 text-xs text-white"
              >
                <option value="terraza">Terraza pet-friendly</option>
                <option value="fachada">Fachada del local</option>
                <option value="interior">Interior</option>
                <option value="plato">Platillo / Café</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#CBD5E1]">Archivo de imagen (JPG, PNG, WebP · máx. 6 MB)</label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="w-full text-xs text-[#CBD5E1] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-[#55152D] file:text-white file:text-xs file:font-semibold"
              />
            </div>

            {preview && (
              <div className="rounded-xl overflow-hidden border border-white/10 max-h-48">
                <img src={preview} alt="Vista previa" className="w-full h-44 object-cover" />
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#CBD5E1]">Descripción breve (opcional)</label>
              <input
                type="text"
                value={altText}
                onChange={(e) => setAltText(e.target.value)}
                placeholder="Ej. Terraza techada con bebederos para perros"
                className="w-full rounded-xl bg-[#0F172A] border border-white/10 px-3 py-2 text-xs text-white"
              />
            </div>

            <Button
              type="submit"
              disabled={enviando}
              className="w-full bg-[#55152D] hover:bg-[#6E1E3A] text-white"
            >
              {enviando ? <Loader2 className="w-4 h-4 animate-spin mr-1.5" /> : <Upload className="w-4 h-4 mr-1.5" />}
              {enviando ? 'Subiendo...' : 'Enviar fotografía'}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleClaimOwner} className="space-y-3">
            <p className="text-xs text-[#94A3B8]">
              Los dueños verificados obtienen la insignia <strong>Oficial del comercio</strong> y sus fotos se publican directamente como portada.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#CBD5E1]">Correo corporativo</label>
                <input
                  type="email"
                  value={businessEmail}
                  onChange={(e) => setBusinessEmail(e.target.value)}
                  placeholder="contacto@turestaurante.cr"
                  className="w-full rounded-xl bg-[#0F172A] border border-white/10 px-3 py-2 text-xs text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#CBD5E1]">Teléfono / WhatsApp del local</label>
                <input
                  type="text"
                  value={businessPhone}
                  onChange={(e) => setBusinessPhone(e.target.value)}
                  placeholder="2222-0000"
                  className="w-full rounded-xl bg-[#0F172A] border border-white/10 px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#CBD5E1]">Método de verificación</label>
              <select
                value={verificationMethod}
                onChange={(e) => setVerificationMethod(e.target.value)}
                className="w-full rounded-xl bg-[#0F172A] border border-white/10 px-3 py-2 text-xs text-white"
              >
                <option value="domain_email">Correo con dominio oficial del restaurante</option>
                <option value="municipal_patent">Patente municipal / Cédula jurídica</option>
                <option value="phone_callback">Confirmación al teléfono oficial</option>
                <option value="manual_review">Revisión manual por administrador</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#CBD5E1]">Notas o evidencia (opcional)</label>
              <textarea
                rows={2}
                value={evidenceNotes}
                onChange={(e) => setEvidenceNotes(e.target.value)}
                placeholder="Enlace a Instagram/sitio oficial o número de patente..."
                className="w-full rounded-xl bg-[#0F172A] border border-white/10 px-3 py-2 text-xs text-white"
              />
            </div>

            <Button
              type="submit"
              disabled={enviando}
              className="w-full bg-[#55152D] hover:bg-[#6E1E3A] text-white"
            >
              {enviando ? <Loader2 className="w-4 h-4 animate-spin mr-1.5" /> : <Building2 className="w-4 h-4 mr-1.5" />}
              {enviando ? 'Enviando...' : 'Solicitar verificación de dueño'}
            </Button>
          </form>
        )}
      </div>
    </Modal>
  );
}
