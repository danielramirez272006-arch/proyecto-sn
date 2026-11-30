const crypto = require('node:crypto');
const supabaseConfig = require('../../shared/config/supabase-config');
const { formatSuccess, formatError } = require('../../shared/utils/http-response');

const ALLOWED_BUCKETS = ['receipts', 'places', 'avatars', 'reports', 'general'];
const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf'
];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

function matchesContentType(buffer, contentType) {
  if (contentType === 'image/jpeg') return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (contentType === 'image/png') return buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (contentType === 'image/gif') return ['GIF87a', 'GIF89a'].includes(buffer.subarray(0, 6).toString('ascii'));
  if (contentType === 'image/webp') return buffer.length >= 12 && buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP';
  if (contentType === 'application/pdf') return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  return false;
}

class StorageController {
  async uploadFile(req, res) {
    try {
      const { 
        bucket = 'receipts', 
        file_name, 
        content_base64, 
        content_type
      } = req.body;

      if (typeof file_name !== 'string' || !file_name.trim()) {
        return res.status(400).json(formatError('MISSING_FILENAME', 'El campo file_name es obligatorio'));
      }

      if (typeof content_base64 !== 'string' || !content_base64) {
        return res.status(400).json(formatError('MISSING_CONTENT', 'El campo content_base64 con los datos del archivo es obligatorio'));
      }

      if (!ALLOWED_BUCKETS.includes(bucket)) {
        return res.status(400).json(formatError('INVALID_BUCKET', `Bucket no permitido. Buckets válidos: ${ALLOWED_BUCKETS.join(', ')}`));
      }

      const dataUriMatch = content_base64.match(/^data:([^;,]+);base64,([\s\S]*)$/);
      if (content_base64.startsWith('data:') && !dataUriMatch) {
        return res.status(400).json(formatError('INVALID_FILE_DATA', 'El contenido base64 no es válido'));
      }
      const dataUriMime = dataUriMatch?.[1];
      const resolvedContentType = content_type || dataUriMime || 'image/jpeg';
      if (dataUriMime && content_type && dataUriMime !== content_type) {
        return res.status(400).json(formatError('CONTENT_TYPE_MISMATCH', 'El tipo MIME no coincide con content_type'));
      }

      if (!ALLOWED_MIME_TYPES.includes(resolvedContentType)) {
        return res.status(400).json(formatError('UNSUPPORTED_MEDIA_TYPE', `Tipo de archivo no permitido. Tipos válidos: ${ALLOWED_MIME_TYPES.join(', ')}`));
      }

      // Convertir base64 a buffer
      const cleanBase64 = dataUriMatch ? dataUriMatch[2] : content_base64;
      const maxBase64Length = 4 * Math.ceil(MAX_FILE_SIZE_BYTES / 3);
      if (cleanBase64.length > maxBase64Length || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(cleanBase64)) {
        return res.status(413).json(formatError('PAYLOAD_TOO_LARGE', 'El archivo supera el límite o el contenido base64 no es válido'));
      }
      const buffer = Buffer.from(cleanBase64, 'base64');

      if (buffer.length === 0 || buffer.length > MAX_FILE_SIZE_BYTES) {
        return res.status(413).json(formatError('PAYLOAD_TOO_LARGE', `El archivo excede el tamaño máximo de 5MB (tamaño recibido: ${(buffer.length / (1024 * 1024)).toFixed(2)}MB)`));
      }

      if (!matchesContentType(buffer, resolvedContentType)) {
        return res.status(400).json(formatError('CONTENT_SIGNATURE_MISMATCH', 'El contenido no coincide con el tipo MIME declarado'));
      }

      // Sanitizar nombre de archivo para evitar Path Traversal
      const safeFileName = file_name.trim().slice(0, 120).replace(/[^a-zA-Z0-9._-]/g, '_');
      const uniquePath = `${req.user.id}/${Date.now()}_${crypto.randomBytes(8).toString('hex')}_${safeFileName}`;

      const uploadResult = await supabaseConfig.uploadStorageFile(
        bucket,
        uniquePath,
        buffer,
        resolvedContentType
      );

      return res.status(201).json(formatSuccess({
        bucket,
        file_name: safeFileName,
        path: uploadResult.path || uniquePath,
        url: uploadResult.url || uploadResult.publicUrl,
        size_bytes: buffer.length,
        content_type: resolvedContentType,
        provider: uploadResult.fallback ? 'Local Virtual Storage' : 'Supabase Cloud Storage',
        fallback: Boolean(uploadResult.fallback),
        created_at: new Date().toISOString()
      }, 'Archivo subido exitosamente'));
    } catch (err) {
      console.error('[StorageController] Error en subida:', err);
      return res.status(500).json(formatError('STORAGE_ERROR', 'No se pudo procesar el archivo. Intenta nuevamente.'));
    }
  }

  async getStorageStatus(req, res) {
    const health = await supabaseConfig.checkHealth();
    return res.status(200).json(formatSuccess({
      storage_provider: health.configured ? 'Supabase Storage Cloud' : 'Local Fallback Storage',
      configured: health.configured,
      allowed_buckets: ALLOWED_BUCKETS,
      max_size_mb: 5
    }));
  }
}

module.exports = new StorageController();

