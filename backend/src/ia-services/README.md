# Synodos Pet OS — Capa de Servicios de IA (`backend/src/ia-services/`)

Punto de entrada centralizado que organiza todos los proveedores, servicios y agentes de Inteligencia Artificial del backend por responsabilidad:

```text
backend/src/ia-services/
├── index.js          # Exportador unificado (providers, clientAi, adminAi, agents)
├── providers/        # Clientes IA resilientes con timeouts, parser JSON tolerante y fallback
│   └── index.js      # geminiClient, deepSeekClient, geminiVideoClient
├── client-ai/        # IA orientada al usuario final (Google Gemini + RAG híbrido + DeepSeek failover)
│   └── index.js      # conciergeService (Argos), ragService, petVisionTriageService,
│                     # placesAiSearchService, verifiedPlacePhotoService, placesSmartSearch, petVideoSmartSearch
├── admin-ai/         # IA orientada a administración (DeepSeek Cloud — Human-in-the-Loop)
│   └── index.js      # adminAiCopilotService, petPolicyHintDetector
└── agents/           # Hub y los 8 Agentes de IA con RBAC, redacción PII y auditoría
    └── index.js      # aiAgentsHubService, autoTaggerAi, proposeAlternative, dailyBriefingJob,
                      # lostPetVisualMatcher, invoicePriceExtractor, reportConsensusJob
```

## Servicios de IA Activos
- **Copiloto Argos (`conciergeService` + ElevenLabs):** Chat conversacional + voz natural (`POST /api/concierge/chat`, `/tts`), RAG híbrido, límites estrictos de alcance y soporte en los **10 idiomas oficiales** (`es, en, fr, de, pt, it, zh, ja, ko, ru`).
- **Buscador IA de Restaurantes (`placesAiSearchService`):** Nuevo buscador en lenguaje natural (`POST /api/places/ai-search`) con **Google Gemini + Google Search Grounding**, failover automático a **DeepSeek Cloud AI**, coordenadas reales para el mapa interactivo, enlaces directos a Google Maps, caché en memoria de 10 minutos y soporte en 10 idiomas.
- **Detector de Mascotas & Pre-Triaje Visual (`petVisionTriageService`):** Análisis multimodal con **Gemini Vision** (`POST /api/pets/analyze-photo`), rechazo estricto de fotos no animales o personajes ficticios, y derivación a veterinarias 24/7.
- **Verificador de Fotografías de Restaurantes (`verifiedPlacePhotoService`):** Motor sin costo (`OSM + Wikidata + Wikimedia Commons + Panoramax + Mapillary + Sitio web oficial og:image`) con puntuación de confianza `0–100`, filtro visual con **Gemini Vision**, espejo automático en Supabase Storage, aportes comunitarios (`POST /api/places/:id/photos/community`) y dueños verificados (`place_owners`).
- **Buscador Inteligente de Videos (`petVideoSmartSearch`):** Recomendación semántica con **Google Gemini**, rechazo de consultas fuera de tema (`is_off_topic`) y umbral mínimo de relevancia.
- **Copiloto Admin (`adminAiCopilotService` — DeepSeek Cloud):** Análisis operativo con snapshot real de Supabase (`<operational_data>`), límites estrictos, 10 idiomas y confirmación humana obligatoria (`POST /api/admin/ai/query`, `/execute-action`).
