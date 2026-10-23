# Verified Omega Notes

**Status: FULLY VERIFIED ON LIVE OMEGA DOCKER CONTAINER (`singularitynet/omega:v0.1.20`)**

The track brief from the live `basix-event` MCP server (`https://www.basix.market/api/mcp/b4`) and the official SingularityNET Omega repository (`https://github.com/singnet/Omega`) establish the exact runtime architecture, native orchestration loop, skill system, and persistent memory interface.

- **Official documentation / participant guide:**
  - Buildathon Live MCP Brief: `https://www.basix.market/api/mcp/b4` (`event_everything`, `event_track` for Track 01 `biomedical-research-assistance`)
  - Official Omega Repository & Docs: `https://github.com/singnet/Omega` (`docs/introduction.md`, `docs/reference-channels.md`, `docs/reference-configuration.md`, `docs/reference-plugin-api.md`, `docs/reference-skills-memory.md`, `docs/reference-skills-reasoning.md`)
- **Runtime / SDK and version:**
  - SingularityNET Omega (`singularitynet/omega:v0.1.20`), built on PeTTa (`https://github.com/trueagi-io/PeTTa`, `v1.0.4`), SWI-Prolog `10.0.2`, `petta_lib_chromadb`, and Python 3 bridges.
  - Runs inside Docker (`docker run --name omega ... singularitynet/omega:v0.1.20`) with persistent Docker volume `omega-memory:/PeTTa/repos/Omega/memory`.
- **Authentication method (never paste secrets here):**
  - Groq LLM Provider configured via `OPENAIAPI_API_KEY` with OpenAI-compatible endpoint (`https://api.groq.com/openai/v1/`) and model `llama-3.3-70b-versatile`.
  - Channel authentication:
    - For `commchannel=websocket`: `WS_URL=ws://host.docker.internal:3005/api/omega/ws` connected to Converis backend.
- **Live Preflight Smoke Test Result (PASSED):**
  - Container: `omega` running image `singularitynet/omega:v0.1.20`
  - Version: `Omega version=v0.1.20`
  - Native `(remember ...)` write:
    - Target: `/PeTTa/repos/Omega/memory/chroma_db` (collection: `memories`) and `/PeTTa/repos/Omega/memory/history.metta`
    - Succeeded in 1474ms: `{"status": "REMEMBER-SUCCESS", "doc_id": "converis_1792779362874", "collection_count": 1}`
  - Native `(query ...)` retrieval:
    - Query: `(query "insulin sensitivity mechanism gap TRE")`
    - Recalled matching investigation memory `inv-live-preflight-001` with preserved unresolved gaps:
      `"Mechanism link from TRE to insulin signaling phosphorylation remains unverified in human skeletal muscle biopsies."`
- **Date verified:** 2026-10-24
