# Synodos Pet OS — Capa de Servicios de IA (`backend/src/ia-services/`)

Punto de entrada centralizado que organiza todos los proveedores, servicios y agentes de Inteligencia Artificial del backend por responsabilidad:

```text
backend/src/ia-services/
├── index.js          # Exportador unificado (providers, clientAi, adminAi, agents)
├── providers/        # Clientes IA resilientes con timeouts, parser JSON tolerante y fallback
│   └── index.js      # geminiClient, deepSeekClient, geminiVideoClient
├── client-ai/        # IA orientada al usuario final (Google Gemini + RAG híbrido)
│   └── index.js      # conciergeService (Argos), ragService, petVisionTriageService, smart-search
├── admin-ai/         # IA orientada a administración (DeepSeek Cloud — Human-in-the-Loop)
│   └── index.js      # adminAiCopilotService, petPolicyHintDetector
└── agents/           # Hub y los 8 Agentes de IA con RBAC, redacción PII y auditoría
    └── index.js      # aiAgentsHubService, autoTaggerAi, proposeAlternative, dailyBriefingJob,
                      # lostPetVisualMatcher, invoicePriceExtractor, reportConsensusJob
```

## Separación de Modelos
- **Google Gemini (`gemini-3.1-flash-lite`):** Copiloto Argos (chat + RAG), pre-triaje visual de mascotas (`POST /api/pets/analyze-photo`), búsqueda inteligente de lugares y análisis de videos veterinarios.
- **DeepSeek Cloud (`deepseek-chat` / `deepseek-reasoner`):** Copiloto Admin con snapshot operativo real de Supabase y confirmación humana obligatoria (`POST /api/admin/ai/query`, `/execute-action`), Auto-Tagger estricto, detector de indicios pet-friendly, extractor de facturas y matcher de mascotas perdidas.
