const HTTP_METHODS = ['get', 'post', 'put', 'patch', 'delete', 'head', 'options'];

const TAGS_BY_PREFIX = [
  ['/auth', 'Autenticación y Sesiones'],
  ['/admin', 'Auditoría y Administración'],
  ['/agents', 'Agentes Autónomos'],
  ['/rag', 'Recuperación de Conocimiento (RAG)'],
  ['/places', 'Catálogo y Lugares'],
  ['/events', 'Eventos y Calendario'],
  ['/social', 'Planes Grupales (Social Dining)'],
  ['/concierge', 'Google Gemini Copiloto (Cliente)'],
  ['/storage', 'Almacenamiento y Archivos'],
  ['/notifications', 'Notificaciones Multicanal'],
  ['/security/qr', 'Seguridad QR Criptográfico'],
  ['/mobility', 'Movilidad Sostenible'],
  ['/merchants', 'Webhooks para Comercios'],
  ['/finance', 'Finanzas y BCCR'],
  ['/weather', 'Clima y Confort Urbano'],
  ['/businesses', 'Verificación Tributaria'],
  ['/calendar', 'Calendario y Feriados CR'],
  ['/rescue', 'Rescate Urbano'],
  ['/pets', 'Pre-Triaje Visual Veterinario'],
  ['/vet/videos', 'Videos de Cuidado Animal'],
  ['/pet-videos', 'Videos de Cuidado Animal'],
  ['/vet', 'Servicios Veterinarios'],
  ['/live', 'Mapa Urbano en Vivo'],
  ['/client', 'Panel del Cliente'],
  ['/a11y', 'Accesibilidad Urbana'],
  ['/synergy', 'Motor de Sinergia Urbana'],
  ['/food', 'Radar Gastronómico'],
  ['/i18n', 'Internacionalización (i18n)'],
  ['/health', 'Salud, Métricas y Diagnóstico'],
  ['/metrics', 'Salud, Métricas y Diagnóstico'],
  ['/docs', 'Documentación de API'],
  ['/audit', 'Auditoría Criptográfica'],
  ['/cache', 'Salud, Métricas y Diagnóstico'],
  ['/webhooks', 'Webhooks e Integraciones'],
];

const TAG_DESCRIPTIONS = {
  'Recuperación de Conocimiento (RAG)': 'Búsqueda y administración de documentos de conocimiento.',
  'Eventos y Calendario': 'Consulta de eventos y exportaciones de calendario.',
  'Servicios Veterinarios': 'Directorio y herramientas de orientación veterinaria.',
  'Mapa Urbano en Vivo': 'Escena urbana, reportes ciudadanos y transmisiones en vivo.',
  'Panel del Cliente': 'Resumen y datos privados del cliente autenticado.',
  'Accesibilidad Urbana': 'Rutas accesibles, lugares sensoriales y reportes de barreras.',
  'Motor de Sinergia Urbana': 'Rutas, costos y recomendaciones urbanas combinadas.',
  'Radar Gastronómico': 'Lugares, combinaciones y herramientas de consumo gastronómico.',
  'Documentación de API': 'Especificación OpenAPI y documentación interactiva.',
  'Webhooks e Integraciones': 'Entradas de integración y webhooks del sistema.',
};

function normalizeMountPath(regexp) {
  if (regexp?.fast_slash) return '';
  const source = regexp?.source || '';
  let path = source.startsWith('^\\/') ? source.slice(3) : source;
  const end = path.indexOf('\\/?(?=');
  if (end >= 0) path = path.slice(0, end);
  return path.replaceAll('\\/', '/');
}

function openApiPath(routePath) {
  return routePath.replace(/:([A-Za-z0-9_]+)/g, '{$1}').replace(/\/$/, '') || '/';
}

function collectRoutes(router, basePath = '', inheritedAdmin = false, routes = []) {
  let routerRequiresAdmin = inheritedAdmin;
  for (const layer of router.stack || []) {
    if (layer.route) {
      const definitions = Array.isArray(layer.route.path) ? layer.route.path : [layer.route.path];
      for (const routePath of definitions) {
        const normalized = routePath === '/' ? '' : routePath.replace(/\/$/, '');
        const path = openApiPath(`${basePath}${normalized}`);
        for (const method of Object.keys(layer.route.methods)) {
          if (HTTP_METHODS.includes(method)) {
            const guarded = layer.route.stack.some((handler) =>
              ['requireAuth', 'requireAdmin', 'requireRole', 'requireAuthInProd', 'requireAdminInProd', 'requireDocsAccess'].includes(handler.handle?.name)
            );
            routes.push({
              path,
              method,
              secured: routerRequiresAdmin || guarded || path.startsWith('/admin/'),
              routePath,
            });
          }
        }
      }
      continue;
    }

    if (layer.name === 'router') {
      const mountPath = normalizeMountPath(layer.regexp);
      const childBase = `${basePath}${mountPath ? `/${mountPath.replace(/^\//, '')}` : ''}`;
      collectRoutes(layer.handle, childBase, routerRequiresAdmin || childBase === '/admin', routes);
    } else if (layer.handle?.name === 'requireRole' || layer.handle?.name === 'requireAdmin') {
      routerRequiresAdmin = true;
    }
  }
  return routes;
}

function getTag(path) {
  return TAGS_BY_PREFIX.find(([prefix]) => path === prefix || path.startsWith(`${prefix}/`))?.[1]
    || 'Salud, Métricas y Diagnóstico';
}

function titlePath(path) {
  return path.replace(/\{([^}]+)\}/g, '$1').replaceAll('/', ' ').replaceAll('-', ' ').trim();
}

function operationSummary(method, path) {
  const verb = {
    get: 'Consultar',
    post: 'Crear o ejecutar',
    put: 'Actualizar',
    patch: 'Actualizar',
    delete: 'Eliminar',
    head: 'Consultar encabezados de',
    options: 'Consultar opciones de',
  }[method] || method.toUpperCase();
  return `${verb} ${titlePath(path)}`.slice(0, 120);
}

function addPathParameters(operation, path) {
  const names = [...path.matchAll(/\{([^}]+)\}/g)].map((match) => match[1]);
  if (!names.length) return;
  const documented = new Set((operation.parameters || []).filter((parameter) => parameter.in === 'path').map((parameter) => parameter.name));
  operation.parameters = [
    ...(operation.parameters || []),
    ...names.filter((name) => !documented.has(name)).map((name) => ({
      name,
      in: 'path',
      required: true,
      schema: { type: 'string' },
    })),
  ];
}

function ensureOpenApiCoverage(router, spec) {
  const routes = collectRoutes(router);
  const tags = new Set((spec.tags || []).map((tag) => tag.name));

  for (const route of routes) {
    const tag = getTag(route.path);
    if (!tags.has(tag)) {
      spec.tags.push({ name: tag, description: TAG_DESCRIPTIONS[tag] || `Operaciones de ${tag}.` });
      tags.add(tag);
    }

    const pathItem = (spec.paths[route.path] ||= {});
    let operation = pathItem[route.method];
    if (!operation) {
      operation = {
        tags: [tag],
        summary: operationSummary(route.method, route.path),
        description: `Operación REST ${route.method.toUpperCase()} ${route.path}. El cuerpo y la respuesta siguen el formato estándar de la API.`,
        responses: {
          default: { description: 'Respuesta de la operación o error en el formato estándar de la API.' },
        },
      };
      if (['post', 'put', 'patch'].includes(route.method)) {
        operation.requestBody = {
          required: false,
          content: {
            'application/json': {
              schema: { type: 'object', additionalProperties: true },
            },
          },
        };
      }
      if (route.path === '/docs/openapi.json') {
        operation.responses = {
          '200': { description: 'Especificación OpenAPI del backend.', content: { 'application/json': { schema: { type: 'object' } } } },
        };
      } else if (route.path === '/docs') {
        operation.responses = {
          '200': { description: 'Interfaz Swagger UI.', content: { 'text/html': { schema: { type: 'string' } } } },
        };
      }
      pathItem[route.method] = operation;
    }

    addPathParameters(operation, route.path);
    if (route.secured && !operation.security) operation.security = [{ bearerAuth: [] }];
  }

  return { routeCount: routes.length, pathCount: Object.keys(spec.paths).length };
}

module.exports = { collectRoutes, ensureOpenApiCoverage };
