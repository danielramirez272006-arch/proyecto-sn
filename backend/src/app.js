const path = require('node:path');
const fs = require('node:fs');
const express = require('express');
const cors = require('cors');
const env = require('./shared/config/env-config');
const apiRouter = require('./shared/routing/api-router');
const rateLimiter = require('./shared/middlewares/rate-limiter');
const securityHeaders = require('./shared/middlewares/security-headers');
const requestTracer = require('./shared/middlewares/request-tracer');
const { i18nMiddleware } = require('./shared/i18n/i18n-config');
const { payloadSanitizer } = require('./shared/middlewares/payload-sanitizer');
const responseCompressor = require('./shared/middlewares/response-compressor');
const errorHandler = require('./shared/middlewares/error-handler');

const app = express();

// No revelar el framework y confiar en proxies en producción (Render/Railway/Nginx) o si TRUST_PROXY=true
app.disable('x-powered-by');
if (process.env.TRUST_PROXY === 'true' || env.isProd) {
  app.set('trust proxy', 1);
}

// 0. Observabilidad y Trazabilidad de Peticiones (x-request-id)
app.use(requestTracer);

// 0.1 Internacionalización (i18n) con soporte para 10 idiomas
app.use(i18nMiddleware);

// 1. Encabezados de seguridad HTTP (CSP, X-Content-Type-Options, FrameGuard)
app.use(securityHeaders);

// 2. Configuración de CORS (soporta múltiples orígenes separados por coma en FRONTEND_URL)
const allowedOrigins = String(env.frontendUrl || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(cors({
  origin: env.isProd
    ? (origin, cb) => {
        if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
        return cb(new Error('Origen CORS no autorizado'));
      }
    : true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-guest-token', 'x-request-id', 'x-language', 'accept-language', 'X-RateLimit-Limit', 'X-RateLimit-Remaining']
}));

// 3. Parsers de cuerpo con límite de tamaño (12 MB para subida de fotografías admin y triaje visual de mascotas)
app.use('/api/admin/places/photos/upload', express.json({ limit: '12mb' }));
app.use('/api/pets/analyze-photo', express.json({ limit: '12mb' }));
app.use('/api/vet/analyze-photo', express.json({ limit: '12mb' }));
app.use('/api/storage/upload', express.json({ limit: '7mb' }));
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));
app.use(payloadSanitizer);
app.use(responseCompressor);

// 4. Escudo anti-spam / Rate limiting
app.use(rateLimiter(300, 60000));

// 5. Montaje de API Router Central
app.use('/api', apiRouter);

// 5.1 Frontend de pruebas local (no se sube a git)
const demoFrontendPath = path.resolve(__dirname, '../../demo-frontend');
if (fs.existsSync(demoFrontendPath)) {
  app.use('/demo', express.static(demoFrontendPath));
  app.get('/demo*', (req, res) => res.sendFile(path.join(demoFrontendPath, 'index.html')));
}

// 5.2 Frontend principal compilado (frontend/dist) - unificado con el backend
const frontendDistPath = path.resolve(__dirname, '../../frontend/dist');
if (fs.existsSync(frontendDistPath)) {
  app.use(express.static(frontendDistPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/demo')) {
      return next();
    }
    return res.sendFile(path.join(frontendDistPath, 'index.html'));
  });
}

// 6. Manejador de rutas no encontradas
app.use((req, res) => {
  res.status(404).json({
    ok: false,
    data: null,
    meta: {
      timestamp: new Date().toISOString(),
      request_id: req.id || null
    },
    error: {
      code: 'ROUTE_NOT_FOUND',
      message: `Ruta ${req.method} ${req.originalUrl} no encontrada en este servidor`,
    }
  });
});

// 7. Manejador Centralizado de Errores
app.use(errorHandler);

module.exports = app;
