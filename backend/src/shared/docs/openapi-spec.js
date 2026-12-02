module.exports = {
  openapi: "3.0.3",
  info: {
    title: "Sinergia Urbana Costa Rica - Backend Enterprise API",
    version: "1.9.0",
    description: "API REST Enterprise, Copiloto Cliente Google Gemini AI, IA Administrativa DeepSeek V3/R1, Videos de Cuidado de Mascotas, Transacciones ACID, BCCR, Feriados CR, Monitor Sísmico, Rutas Óptimas, SINPE QR, Confort Urbano, Calidad de Aire, Auditoría Inmutable y Métricas Prometheus para Costa Rica.",
    contact: {
      name: "Sinergia Urbana Core Engineering Team",
      url: "https://github.com/danielramirez272006-arch/proyecto-sn"
    }
  },
  servers: [
    {
      url: "/api",
      description: "Servidor API Local / Producción"
    }
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" }
    }
  },
  tags: [
    { name: "Salud, Métricas y Diagnóstico", description: "Métricas Prometheus, telemetría y verificación de latencia" },
    { name: "Autenticación y Sesiones", description: "PBKDF2 Hashing, JWT, rotación de Refresh Tokens y sesiones de invitado" },
    { name: "Catálogo y Lugares", description: "Búsqueda radial GPS, paginación avanzada y comercios verificados" },
    { name: "Planes Grupales (Social Dining)", description: "Coordinación transaccional, votación idempotente y confirmación inmutable" },
    { name: "Google Gemini Copiloto (Cliente)", description: "Copiloto conversacional de clientes: Chat multi-turn, clasificador de voz e itinerarios con Google Gemini" },
    { name: "DeepSeek AI (Admin y Agentes)", description: "Motor de razonamiento para administradores, moderadores y agentes autónomos" },
    { name: "Agentes Autónomos", description: "Scheduler y monitoreo de tareas periódicas en background" },
    { name: "Rescate Urbano", description: "Alertas ciudadanas SOS en tiempo real y auxilio vial" },
    { name: "Auditoría y Administración", description: "Pista inmutable de auditoría y operaciones de control" },
    { name: "Internacionalización (i18n)", description: "Soporte multilingüe para 10 idiomas, diccionarios y traducción automática" },
    { name: "Auditoría Criptográfica", description: "Hash Chain Ledger inmutable y verificación matemática de integridad" },
    { name: "Notificaciones Multicanal", description: "Web Push RFC 8292 VAPID, WhatsApp/SMS y cola Outbox resiliente" },
    { name: "Seguridad QR Criptográfico", description: "Generación y validación de tokens QR con HMAC-SHA256 y canje único" },
    { name: "Movilidad Sostenible", description: "Factores oficiales de emisión Costa Rica (MINAE/IMN), huella de CO2 y ahorro CRC" },
    { name: "Webhooks para Comercios", description: "Webhooks salientes firmados criptográficamente para socios locales" },
    { name: "Finanzas y BCCR", description: "Tipo de cambio oficial BCCR, multi-divisa y redondeo de efectivo" },
    { name: "Clima y Confort Urbano", description: "Open-Meteo satelital, alerta de aguaceros y calidad del aire GAM" },
    { name: "Geolocalización y Navegación", description: "Geocodificación territorial tica y deep-links para Waze/Google Maps" },
    { name: "Verificación Tributaria", description: "Consulta pública ante el Ministerio de Hacienda para cédulas físicas y jurídicas" },
    { name: "Calendario y Feriados CR", description: "Feriados patrios oficiales y suspensión de restricción vehicular en San José" },
    { name: "Optimización de Rutas", description: "Heurística de viaje óptimo para paradas múltiples de grupos" },
    { name: "Pagos SINPE Móvil", description: "Comandos nativos para los 7 principales bancos de Costa Rica y códigos QR" },
    { name: "Videos de Cuidado Animal", description: "Catálogo verificado de videos educativos de YouTube, análisis con Gemini y función «Pregúntale al video»" }
  ],
  paths: {
    "/metrics": {
      get: {
        tags: ["Salud, Métricas y Diagnóstico"],
        summary: "Métricas en formato estándar Prometheus (OpenMetrics)",
        responses: {
          "200": {
            description: "Texto plano con métricas de CPU, memoria, requests HTTP y DeepSeek AI",
            content: { "text/plain": {} }
          }
        }
      }
    },
    "/health": {
      get: {
        tags: ["Salud, Métricas y Diagnóstico"],
        summary: "Chequeo básico de salud del backend",
        responses: {
          "200": { description: "Servidor operativo con DeepSeek AI activo" }
        }
      }
    },
    "/health/db": {
      get: {
        tags: ["Salud, Métricas y Diagnóstico"],
        summary: "Chequeo de conectividad a la base de datos (MySQL / SQLite)",
        responses: {
          "200": { description: "Base de datos relacional conectada y operativa" }
        }
      }
    },
    "/health/supabase": {
      get: {
        tags: ["Salud, Métricas y Diagnóstico"],
        summary: "Chequeo de conexión y autenticación con Supabase Cloud (Auth & Storage)",
        responses: {
          "200": { description: "Estado y proveedor de Supabase" }
        }
      }
    },
    "/health/system": {
      get: {
        tags: ["Salud, Métricas y Diagnóstico"],
        summary: "Telemetría completa de memoria RAM, base de datos, DeepSeek y scheduler",
        responses: {
          "200": { description: "Métricas del sistema" }
        }
      }
    },
    "/auth/login": {
      post: {
        tags: ["Autenticación y Sesiones"],
        summary: "Inicio de sesión seguro con verificación PBKDF2 y emisión de Access + Refresh Tokens",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email", "password"],
                properties: {
                  email: { type: "string", format: "email", example: "organizer@ejemplo.cr" },
                  password: { type: "string", example: "password123" }
                }
              }
            }
          }
        },
        responses: {
          "200": { description: "Sesión iniciada con token JWT y refresh_token" }
        }
      }
    },
    "/auth/refresh": {
      post: {
        tags: ["Autenticación y Sesiones"],
        summary: "Rotación segura de Refresh Token y renovación de Access Token",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["refresh_token"],
                properties: {
                  refresh_token: { type: "string" }
                }
              }
            }
          }
        },
        responses: {
          "200": { description: "Nuevos tokens emitidos y anterior revocado" }
        }
      }
    },
    "/auth/logout": {
      post: {
        tags: ["Autenticación y Sesiones"],
        summary: "Cierre de sesión y revocación del Refresh Token",
        responses: {
          "200": { description: "Sesión revocada exitosamente" }
        }
      }
    },
    "/places": {
      get: {
        tags: ["Catálogo y Lugares"],
        summary: "Listar lugares con paginación avanzada y búsqueda radial GPS",
        parameters: [
          { name: "page", in: "query", schema: { type: "integer", default: 1 } },
          { name: "limit", in: "query", schema: { type: "integer", default: 20 } },
          { name: "lat", in: "query", schema: { type: "number" }, description: "Latitud GPS de origen" },
          { name: "lng", in: "query", schema: { type: "number" }, description: "Longitud GPS de origen" },
          { name: "radius_km", in: "query", schema: { type: "number" }, description: "Radio de búsqueda en km" },
          { name: "sort_by", in: "query", schema: { type: "string", default: "name" } },
          { name: "sort_order", in: "query", schema: { type: "string", enum: ["ASC", "DESC"], default: "ASC" } }
        ],
        responses: {
          "200": { description: "Lista paginada con metadatos y cálculo de distancia en km" }
        }
      }
    },
    "/social/plans": {
      post: {
        tags: ["Planes Grupales (Social Dining)"],
        summary: "Crear un nuevo plan grupal con opciones de paradas (requiere sesión)",
        description: "Requiere un token Bearer. El usuario autenticado queda como organizador del plan.",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["title"],
                properties: {
                  title: { type: "string", example: "Tarde de café y feria" },
                  description: { type: "string" },
                  organizer_name: { type: "string", example: "Daniel" },
                  organizer_email: { type: "string", example: "organizer@ejemplo.cr" },
                  options: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        label: { type: "string", example: "Opción A: Café El Roble" },
                        proposed_time: { type: "string", format: "date-time" },
                        stops: {
                          type: "array",
                          items: {
                            type: "object",
                            properties: {
                              place_id: { type: "string" },
                              order_index: { type: "integer" },
                              activity_type: { type: "string" }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        },
        responses: {
          "201": { description: "Plan creado exitosamente con código único de invitación" }
        }
      }
    },
    "/social/plans/{code}": {
      get: {
        tags: ["Planes Grupales (Social Dining)"],
        summary: "Obtener detalle completo de un plan grupal por código",
        parameters: [
          { name: "code", in: "path", required: true, schema: { type: "string" }, example: "PLAN-DEMO-2026" }
        ],
        responses: {
          "200": { description: "Detalle del plan con opciones y paradas" },
          "404": { description: "Plan no encontrado" }
        }
      },
      put: {
        tags: ["Planes Grupales (Social Dining)"],
        summary: "Editar manualmente un plan propio (requiere sesión)",
        description: "Solo el organizador autenticado que creó el plan puede editarlo.",
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: "code", in: "path", required: true, schema: { type: "string" } }
        ],
        responses: {
          "200": { description: "Plan actualizado" },
          "401": { description: "Se requiere iniciar sesión" },
          "403": { description: "El usuario no es el organizador del plan" }
        }
      }
    },
    "/social/plans/{code}/votes/{optionId}": {
      put: {
        tags: ["Planes Grupales (Social Dining)"],
        summary: "Emitir o actualizar voto (puedo, prefiero, no_puedo)",
        parameters: [
          { name: "code", in: "path", required: true, schema: { type: "string" } },
          { name: "optionId", in: "path", required: true, schema: { type: "string" } }
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["guest_name", "vote_type"],
                properties: {
                  guest_name: { type: "string", example: "Luis" },
                  vote_type: { type: "string", enum: ["puedo", "prefiero", "no_puedo"], example: "prefiero" }
                }
              }
            }
          }
        },
        responses: {
          "200": { description: "Voto registrado exitosamente" }
        }
      }
    },
    "/social/plans/{code}/confirm": {
      post: {
        tags: ["Planes Grupales (Social Dining)"],
        summary: "Confirmar y cerrar el plan seleccionado (requiere sesión; solo organizador)",
        description: "Requiere token Bearer y que el usuario autenticado sea el organizador del plan.",
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: "code", in: "path", required: true, schema: { type: "string" } }
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["selected_option_id"],
                properties: {
                  selected_option_id: { type: "string" }
                }
              }
            }
          }
        },
        responses: {
          "200": { description: "Plan confirmado con snapshot inmutable" },
          "401": { description: "Se requiere iniciar sesión" },
          "403": { description: "El usuario no es el organizador del plan" }
        }
      }
    },
    "/social/plans/{code}/proposals/{id}/decision": {
      post: {
        tags: ["Planes Grupales (Social Dining)"],
        summary: "Aceptar o rechazar una propuesta (requiere sesión; solo organizador)",
        description: "El usuario autenticado debe ser el organizador del plan.",
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: "code", in: "path", required: true, schema: { type: "string" } },
          { name: "id", in: "path", required: true, schema: { type: "string" } }
        ],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { type: "object", required: ["decision"], properties: { decision: { type: "string", enum: ["accept", "reject"] }, expected_revision: { type: "integer", description: "Requerido al aceptar la propuesta" } } } } }
        },
        responses: {
          "200": { description: "Decisión registrada" },
          "401": { description: "Se requiere iniciar sesión" },
          "403": { description: "El usuario no es el organizador del plan" }
        }
      }
    },
    "/concierge/voice-intent": {
      post: {
        tags: ["Google Gemini Copiloto (Cliente)"],
        summary: "Clasificar transcripción de voz o texto con Google Gemini (Cliente)",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["text"],
                properties: {
                  text: { type: "string", example: "Busco un café con terraza pet-friendly para ir con mi perro" }
                }
              }
            }
          }
        },
        responses: {
          "200": { description: "Intención clasificada, filtros y presupuesto" }
        }
      }
    },
    "/concierge/status": {
      get: {
        tags: ["Google Gemini Copiloto (Cliente)"],
        summary: "Consultar estado, modelo y métricas del motor Google Gemini (Cliente)",
        responses: {
          "200": { description: "Estado y telemetría de Google Gemini" }
        }
      }
    },
    "/concierge/chat": {
      post: {
        tags: ["Google Gemini Copiloto (Cliente)"],
        summary: "Conversación contextual multi-turn persistente con Google Gemini (Cliente)",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["message"],
                properties: {
                  session_id: { type: "string", example: "user_session_42" },
                  message: { type: "string", example: "¿Qué cafeterías con método V60 me recomiendas en San José?" }
                }
              }
            }
          }
        },
        responses: {
          "200": { description: "Respuesta del copiloto con sugerencias y contexto" }
        }
      }
    },
    "/concierge/multi-day-itinerary": {
      post: {
        tags: ["Google Gemini Copiloto (Cliente)"],
        summary: "Generador de itinerarios de múltiples días con presupuesto en colones y paradas",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  days: { type: "integer", default: 2 },
                  zone: { type: "string", default: "Gran Área Metropolitana" },
                  budget_crc: { type: "integer", default: 35000 }
                }
              }
            }
          }
        },
        responses: {
          "200": { description: "Itinerario detallado día por día con tips de movilidad" }
        }
      }
    },
    "/admin/agents/status": {
      get: {
        tags: ["Agentes Autónomos"],
        summary: "Consultar estado de los agentes en background y tareas programadas",
        responses: {
          "200": { description: "Lista de tareas, última ejecución y resultado" }
        }
      }
    },
    "/admin/agents/{jobName}/run": {
      post: {
        tags: ["Agentes Autónomos"],
        summary: "Forzar ejecución manual inmediata de una tarea de agente",
        parameters: [
          { name: "jobName", in: "path", required: true, schema: { type: "string" }, example: "affected-plans-monitor" }
        ],
        responses: {
          "200": { description: "Tarea ejecutada correctamente" }
        }
      }
    },
    "/audit/history": {
      get: {
        tags: ["Auditoría y Administración"],
        summary: "Consultar la pista de auditoría inmutable de eventos del sistema (Admin)",
        responses: {
          "200": { description: "Historial de mutaciones, IPs y usuarios" }
        }
      }
    },
    "/storage/upload": {
      post: {
        tags: ["Almacenamiento y Archivos"],
        summary: "Subir archivo propio a Storage (requiere sesión; bucket places solo admin)",
        description: "Requiere token Bearer. Los archivos se limitan a 5 MB y se valida que la firma del contenido coincida con el MIME. El bucket places está reservado para administradores.",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["file_name", "content_base64"],
                properties: {
                  bucket: { type: "string", default: "receipts" },
                  file_name: { type: "string", example: "comprobante_sinpe.jpg" },
                  content_base64: { type: "string" },
                  content_type: { type: "string", default: "image/jpeg" }
                }
              }
            }
          }
        },
        responses: {
          "201": { description: "Archivo subido exitosamente con URL pública" },
          "401": { description: "Se requiere iniciar sesión" },
          "403": { description: "El bucket places requiere rol administrador" },
          "400": { description: "Parámetros o tipo MIME inválido" },
          "413": { description: "Archivo excede el límite de 5MB" }
        }
      }
    },
    "/storage/status": {
      get: {
        tags: ["Almacenamiento y Archivos"],
        summary: "Estado del proveedor de almacenamiento y límites",
        responses: {
          "200": { description: "Proveedor activo y buckets permitidos" }
        }
      }
    },
    "/webhooks/supabase": {
      post: {
        tags: ["Webhooks y Sincronización"],
        summary: "Receptor de eventos de base de datos de Supabase",
        responses: {
          "200": { description: "Webhook procesado y retransmitido a SSE" }
        }
      }
    },
    "/cache/stats": {
      get: {
        tags: ["Salud, Métricas y Diagnóstico"],
        summary: "Estadísticas de aciertos y memoria de la caché TTL",
        responses: {
          "200": { description: "Hits, misses y ratio de acierto de caché" }
        }
      }
    },
    "/i18n/languages": {
      get: {
        tags: ["Internacionalización (i18n)"],
        summary: "Obtener la lista de los 10 idiomas oficiales soportados con metadatos y banderas",
        responses: {
          "200": { description: "Lista de idiomas disponibles y el idioma detectado para el cliente" }
        }
      }
    },
    "/i18n/translations/{lang}": {
      get: {
        tags: ["Internacionalización (i18n)"],
        summary: "Descargar el diccionario completo de traducciones para un idioma específico",
        parameters: [
          { name: "lang", in: "path", required: true, schema: { type: "string" }, example: "en" }
        ],
        responses: {
          "200": { description: "Diccionario JSON con todas las cadenas traducidas" }
        }
      }
    },
    "/i18n/detect": {
      get: {
        tags: ["Internacionalización (i18n)"],
        summary: "Detectar el idioma preferido del cliente según sus cabeceras Accept-Language",
        responses: {
          "200": { description: "Código de idioma detectado" }
        }
      }
    },
    "/i18n/translate": {
      post: {
        tags: ["Internacionalización (i18n)"],
        summary: "Traducir una clave a un idioma destino",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["key"],
                properties: {
                  key: { type: "string", example: "concierge.greeting" },
                  target_lang: { type: "string", example: "fr" }
                }
              }
            }
          }
        },
        responses: {
          "200": { description: "Texto traducido" }
        }
      }
    },
    "/health/deep": {
      get: {
        tags: ["Salud, Métricas y Diagnóstico"],
        summary: "Diagnóstico profundo de latencia y benchmarks en paralelo de PostgreSQL, Supabase y DeepSeek AI",
        responses: {
          "200": { description: "Tiempos de respuesta exactos en milisegundos por servicio" }
        }
      }
    },
    "/places/smart-search": {
      get: {
        tags: ["Catálogo y Lugares"],
        summary: "Búsqueda semántica con DeepSeek AI interpretando lenguaje natural y modismos ticos",
        parameters: [
          { name: "q", in: "query", required: true, schema: { type: "string" }, example: "café pet friendly con wifi pa bretear" }
        ],
        responses: {
          "200": { description: "Lugares clasificados por afinidad semántica con match_score y justificación IA" }
        }
      }
    },
    "/places/export/geojson": {
      get: {
        tags: ["Catálogo y Lugares"],
        summary: "Exportar el catálogo completo de lugares verificados en formato estándar GeoJSON RFC 7946",
        responses: {
          "200": { description: "FeatureCollection GeoJSON compatible con Leaflet, Mapbox y QGIS" }
        }
      }
    },
    "/events/export/ics": {
      get: {
        tags: ["Catálogo y Lugares"],
        summary: "Exportar todos los eventos y ferias en formato estándar de calendario iCalendar RFC 5545 (.ics)",
        responses: {
          "200": { description: "Archivo iCalendar para Google Calendar / Apple Calendar" }
        }
      }
    },
    "/social/scan-invoice": {
      post: {
        tags: ["Planes Grupales (Social Dining)"],
        summary: "Escanear ticket, factura electrónica o comprobante SINPE con DeepSeek AI",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  text: { type: "string", example: "Restaurante El Roble Total ₡18,450 SINPE Movil 88881111" }
                }
              }
            }
          }
        },
        responses: {
          "200": { description: "Desglose tributario con subtotal, IVA 13%, servicio 10% y propina" }
        }
      }
    },
    "/rescue/match-pet": {
      post: {
        tags: ["Rescate Urbano"],
        summary: "Cruce inteligente de mascotas perdidas y encontradas con DeepSeek AI y radio GPS",
        responses: {
          "200": { description: "Coincidencias ordenadas por porcentaje de similitud y distancia" }
        }
      }
    },
    "/audit/verify-chain": {
      get: {
        tags: ["Auditoría Criptográfica"],
        summary: "Verificar la integridad matemática de toda la cadena de bloques de auditoría",
        responses: {
          "200": { description: "Estado de validez de la cadena de hashes SHA-256 inmutables" }
        }
      }
    },
    "/notifications/vapid-public-key": {
      get: {
        tags: ["Notificaciones Multicanal"],
        summary: "Obtener clave pública VAPID (RFC 8292) para suscripciones Web Push en el navegador",
        responses: {
          "200": { description: "Clave pública VAPID" }
        }
      }
    },
    "/security/qr/generate": {
      post: {
        tags: ["Seguridad QR Criptográfico"],
        summary: "Generar código QR firmado con HMAC-SHA256, expiración y payload personalizado",
        responses: {
          "201": { description: "Token firmado, URL de validación y preview SVG" }
        }
      }
    },
    "/security/qr/redeem": {
      post: {
        tags: ["Seguridad QR Criptográfico"],
        summary: "Canjear código QR con validación de un solo uso e idempotencia",
        responses: {
          "200": { description: "Comprobante de canje exitoso" }
        }
      }
    },
    "/mobility/carbon-footprint": {
      post: {
        tags: ["Movilidad Sostenible"],
        summary: "Calcular ahorro de CO2 (g/kg) y colones (CRC) según estándares oficiales MINAE/IMN de Costa Rica",
        responses: {
          "200": { description: "Cálculo comparativo vs línea base de auto particular" }
        }
      }
    },
    "/merchants/webhooks/subscriptions": {
      post: {
        tags: ["Webhooks para Comercios"],
        summary: "Registrar endpoint de webhook para un comercio aliado",
        responses: {
          "201": { description: "Suscripción creada con clave secreta compartida para verificación HMAC" }
        }
      }
    },
    "/pet-videos": {
      get: {
        tags: ["Videos de Cuidado Animal"],
        summary: "Listar catálogo de videos educativos aprobados con filtros por especie y tema",
        parameters: [
          { name: "species", in: "query", schema: { type: "string" }, description: "perro, gato, ave, conejo" },
          { name: "topic", in: "query", schema: { type: "string" }, description: "alimentacion, higiene, adiestramiento, primeros_auxilios" },
          { name: "search", in: "query", schema: { type: "string" } }
        ],
        responses: {
          "200": { description: "Lista de videos verificados con conteo de fragmentos" }
        }
      }
    },
    "/pet-videos/{id}": {
      get: {
        tags: ["Videos de Cuidado Animal"],
        summary: "Obtener detalle de un video aprobado y sus fragmentos verificados",
        responses: {
          "200": { description: "Ficha del video con fragmentos estructurados" },
          "404": { description: "Video no encontrado o no aprobado" }
        }
      }
    },
    "/pet-videos/{id}/questions": {
      post: {
        tags: ["Videos de Cuidado Animal"],
        summary: "Función «Pregúntale al video»: responde preguntas saltando al segundo exacto (startSeconds) o busca en otros videos",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["question"],
                properties: {
                  question: { type: "string", example: "¿Cada cuánto tiempo debo bañar a mi perro?" }
                }
              }
            }
          }
        },
        responses: {
          "200": { description: "Respuesta con startSeconds, match_source y advertencia clínica si aplica" }
        }
      }
    },
    "/pet-videos/{id}/report-broken": {
      post: {
        tags: ["Videos de Cuidado Animal"],
        summary: "Reportar enlace roto o video no disponible en YouTube",
        responses: {
          "200": { description: "Reporte registrado" }
        }
      }
    },
    "/admin/pet-videos/search-youtube": {
      get: {
        tags: ["Videos de Cuidado Animal"],
        summary: "Buscar videos públicos en YouTube Data API v3 (Solo Admin)",
        responses: {
          "200": { description: "Lista de resultados de YouTube" }
        }
      }
    },
    "/admin/pet-videos/register": {
      post: {
        tags: ["Videos de Cuidado Animal"],
        summary: "Registrar video pegando su URL de YouTube con deduplicación canónica (Solo Admin)",
        responses: {
          "201": { description: "Video registrado como borrador" }
        }
      }
    },
    "/admin/pet-videos/{id}/analyze": {
      post: {
        tags: ["Videos de Cuidado Animal"],
        summary: "Analizar video con Gemini multimodal y extraer fragmentos estructurados (Solo Admin)",
        responses: {
          "200": { description: "Resultado del análisis con especie, tema, resumen y fragmentos" }
        }
      }
    },
    "/admin/pet-videos/{id}/approve": {
      post: {
        tags: ["Videos de Cuidado Animal"],
        summary: "Aprobar ficha para publicación en el catálogo (Solo Admin)",
        responses: {
          "200": { description: "Ficha aprobada con registro de quién y cuándo" }
        }
      }
    },
    "/admin/pet-videos/{id}/retire": {
      post: {
        tags: ["Videos de Cuidado Animal"],
        summary: "Retirar video del catálogo público (Solo Admin)",
        responses: {
          "200": { description: "Video archivado" }
        }
      }
    },
    "/auth/forgot-password": {
      post: {
        tags: ["Autenticación y Gobernanza (Ley 8968)"],
        summary: "Solicitar código temporal de recuperación de contraseña (15 min)",
        responses: { "200": { description: "Solicitud procesada y encolada en notification_outbox" } }
      }
    },
    "/auth/reset-password": {
      post: {
        tags: ["Autenticación y Gobernanza (Ley 8968)"],
        summary: "Restablecer contraseña con token temporal y revocar sesiones anteriores",
        responses: { "200": { description: "Contraseña actualizada con bcrypt" } }
      }
    },
    "/auth/delete-account": {
      post: {
        tags: ["Autenticación y Gobernanza (Ley 8968)"],
        summary: "Baja de cuenta y anonimización de datos (JWT + password, confirmEmail para cuentas Google o google_credential)",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  password: { type: "string", description: "Contraseña actual (cuentas con clave local)" },
                  confirmEmail: { type: "string", description: "Correo de la cuenta o la palabra 'eliminar' (cuentas solo Google)" },
                  google_credential: { type: "string", description: "ID Token fresco de Google; debe coincidir en email y google_sub" },
                  reason: { type: "string" }
                }
              }
            }
          }
        },
        responses: {
          "200": { description: "Solicitud registrada en data_deletion_requests; comprobante enviado por Brevo" },
          "400": { description: "Falta confirmación o la cuenta Google requiere re-autenticación" },
          "401": { description: "Verificación de identidad inválida o no coincide con la sesión" }
        }
      }
    },
    "/auth/google/config": {
      get: {
        tags: ["Autenticación y Gobernanza (Ley 8968)"],
        summary: "Indica si Google Sign-In está habilitado y expone el client_id público",
        responses: { "200": { description: "{ enabled, client_id }" } }
      }
    },
    "/auth/google": {
      post: {
        tags: ["Autenticación y Gobernanza (Ley 8968)"],
        summary: "Iniciar sesión o registrarse con Google ID Token (RS256 JWKS local, anti-replay)",
        requestBody: {
          required: true,
          content: { "application/json": { schema: { type: "object", required: ["credential"], properties: { credential: { type: "string" } } } } }
        },
        responses: {
          "200": { description: "Sesión creada (token, refresh_token, is_new_user, auth_provider, has_local_password)" },
          "401": { description: "Token de Google inválido, expirado o reutilizado" }
        }
      }
    },
    "/auth/set-password": {
      post: {
        tags: ["Autenticación y Gobernanza (Ley 8968)"],
        summary: "Agregar contraseña local (cuentas Google, sin clave previa) o cambiarla (requiere currentPassword)",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["newPassword"],
                properties: { newPassword: { type: "string", minLength: 8 }, currentPassword: { type: "string" } }
              }
            }
          }
        },
        responses: {
          "200": { description: "Contraseña configurada; alerta enviada por Brevo" },
          "400": { description: "Contraseña débil" },
          "401": { description: "Contraseña actual incorrecta" }
        }
      }
    },
    "/admin/ai/context": {
      get: {
        tags: ["Copiloto Admin IA (DeepSeek)"],
        summary: "Snapshot operativo real de Supabase y catálogo de acciones permitidas (Solo Admin)",
        security: [{ bearerAuth: [] }],
        responses: { "200": { description: "operational_snapshot y allowed_actions" } }
      }
    },
    "/admin/ai/query": {
      post: {
        tags: ["Copiloto Admin IA (DeepSeek)"],
        summary: "Consulta a DeepSeek Cloud con contexto real y acciones propuestas filtradas (Solo Admin)",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["prompt"],
                properties: {
                  prompt: { type: "string", maxLength: 2000 },
                  model: { type: "string", enum: ["deepseek-chat", "deepseek-reasoner"] },
                  include_context: { type: "boolean", default: true }
                }
              }
            }
          }
        },
        responses: {
          "200": { description: "Respuesta con is_live, proposed_actions (requires_confirmation) y resultado" },
          "400": { description: "Prompt vacío/excesivo o modelo no permitido" }
        }
      }
    },
    "/admin/ai/execute-action": {
      post: {
        tags: ["Copiloto Admin IA (DeepSeek)"],
        summary: "Ejecutar una acción segura propuesta, solo con confirmed:true y auditoría (Solo Admin)",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["action_type", "confirmed"],
                properties: {
                  action_type: {
                    type: "string",
                    enum: ["scan_pet_automation_events", "run_pet_hint_detection", "mark_place_pet_outdated", "acknowledge_pet_event", "run_agent_job", "retry_notification"]
                  },
                  params: { type: "object" },
                  confirmed: { type: "boolean" }
                }
              }
            }
          }
        },
        responses: {
          "200": { description: "Acción ejecutada y registrada en audit_trail" },
          "400": { description: "Sin confirmación humana, acción no permitida o parámetros faltantes" }
        }
      }
    },
    "/places/multisource/search": {
      get: {
        tags: ["Lugares Multi-Fuente Pet-Friendly"],
        summary: "Búsqueda radial combinando catálogo interno, OSM, Geoapify, Foursquare y Wikimedia",
        responses: { "200": { description: "Establecimientos con estado pet-friendly y foto verificada" } }
      }
    },
    "/admin/places/photos/pending": {
      get: {
        tags: ["Moderación de Fotografías (Supabase Storage)"],
        summary: "Listar fotografías en pending_review con URL firmada privada (Solo Admin)",
        responses: { "200": { description: "Cola de revisión de fotografías" } }
      }
    },
    "/admin/places/photos/upload": {
      post: {
        tags: ["Moderación de Fotografías (Supabase Storage)"],
        summary: "Subir fotografía en Base64 con sanitización EXIF al bucket privado (Solo Admin)",
        responses: { "201": { description: "Fotografía subida en estado pending_review" } }
      }
    },
    "/admin/places/photos/{photoId}/approve": {
      post: {
        tags: ["Moderación de Fotografías (Supabase Storage)"],
        summary: "Aprobar fotografía y promoverla al bucket público (Solo Admin)",
        responses: { "200": { description: "Fotografía aprobada y publicada" } }
      }
    },
    "/agents": {
      get: {
        tags: ["8 Agentes de IA"],
        summary: "Listar los 8 agentes de IA registrados, modelos y roles autorizados",
        responses: { "200": { description: "Catálogo de los 8 agentes de IA" } }
      }
    },
    "/agents/{agentName}/run": {
      post: {
        tags: ["8 Agentes de IA"],
        summary: "Ejecutar un agente de IA por nombre con anonimización PII y bitácora obligatoria en BD",
        parameters: [{ name: "agentName", in: "path", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "Resultado del agente y log_id en ai_interaction_logs" } }
      }
    },
    "/agents/logs": {
      get: {
        tags: ["8 Agentes de IA"],
        summary: "Consultar bitácora de ejecuciones en ai_interaction_logs (Solo Admin)",
        responses: { "200": { description: "Historial de ejecuciones de los agentes de IA" } }
      }
    },
    "/pets/analyze-photo/focus-areas": {
      get: {
        tags: ["Pre-Triaje Visual Veterinario"],
        summary: "Listar las 10 áreas clínicas soportadas y su especialidad veterinaria correspondiente",
        responses: {
          "200": { description: "Catálogo de áreas de enfoque clínico" }
        }
      }
    },
    "/pets/analyze-photo": {
      post: {
        tags: ["Google Gemini Copiloto (Cliente)", "Pre-Triaje Visual Veterinario"],
        summary: "Analizar 1 a 3 fotografías de mascota con Google Gemini Vision (sanitización EXIF, triaje aproximado, plan veterinario, clima GAM y rutas GPS a clínicas)",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  image_base64: { type: "string", description: "Data URL (data:image/jpeg;base64,...) o cadena Base64" },
                  images_base64: {
                    type: "array",
                    items: { type: "string" },
                    description: "Hasta 3 fotografías (ej. vista general + acercamiento de la lesión)"
                  },
                  photo_url: { type: "string", description: "URL de la fotografía si no se envía image_base64" },
                  focus_area: {
                    type: "string",
                    enum: [
                      "general",
                      "patas_almohadillas",
                      "piel_pelaje",
                      "ojos_orejas",
                      "dientes_encias",
                      "heridas_sangrado",
                      "garrapatas_parasitos",
                      "peso_condicion",
                      "postura_movilidad",
                      "golpe_calor_respiracion"
                    ],
                    default: "general"
                  },
                  symptoms: { type: "string", example: "Tiene la almohadilla muy roja y cojea después de caminar en el asfalto" },
                  lat: { type: "number", example: 9.9352 },
                  lng: { type: "number", example: -84.0631 },
                  previous_analysis_id: { type: "string", description: "ID de un análisis previo para comparar evolución" },
                  notify_emergency_email: { type: "string", description: "Correo opcional para encolar alerta urgente en notification_outbox" },
                  pet_context: {
                    type: "object",
                    properties: {
                      nombre: { type: "string" },
                      raza: { type: "string" },
                      pesoKg: { type: "number" },
                      edadAnos: { type: "number" }
                    }
                  }
                }
              }
            }
          }
        },
        responses: {
          "200": { description: "Diagnóstico visual aproximado, veterinary_action_plan, clima térmico GAM y clínicas con distancia GPS y enlaces Waze/Maps" },
          "400": { description: "Imagen faltante o formato inválido" },
          "413": { description: "La imagen supera el límite de 8 MB" }
        }
      }
    },
    "/pets/analyze-photo/follow-up": {
      post: {
        tags: ["Pre-Triaje Visual Veterinario"],
        summary: "Comparar nueva fotografía de seguimiento contra un análisis previo (evolución mejorando / estable / empeorando)",
        responses: {
          "200": { description: "Comparativa evolutiva y recomendación de escalado veterinario" }
        }
      }
    },
    "/pets/analyze-photo/history": {
      get: {
        tags: ["Pre-Triaje Visual Veterinario"],
        summary: "Consultar historial reciente de análisis visuales de mascotas",
        responses: {
          "200": { description: "Lista de análisis registrados en ai_interaction_logs" }
        }
      }
    },
    "/pets/analyze-photo/{analysisId}": {
      get: {
        tags: ["Pre-Triaje Visual Veterinario"],
        summary: "Obtener el reporte completo de un análisis visual por su analysis_id",
        parameters: [{ name: "analysisId", in: "path", required: true, schema: { type: "string" } }],
        responses: {
          "200": { description: "Reporte completo de triaje visual" },
          "404": { description: "Reporte no encontrado" }
        }
      }
    }
  }
};
