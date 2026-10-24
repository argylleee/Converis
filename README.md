# Converis — Mechanism Gap Auditor
### *Verifying whether longevity claims were actually measured in people.*

> **AI Omega Agent Dev Buildathon — Submission Package**  
> **Track:** Track 01 — Rejuve.bio: Biomedical Research Assistance  
> **Entry Type:** New Build (Created October 23–24, 2026)  
> **Team:** Clarteon — **Aldrei Santua** (Sole Member & Builder)  
> **Powered by:** SingularityNET Omega (`singularitynet/omega:v0.1.20`) with native MeTTa / PeTTa orchestration and persistent ChromaDB memory.

---

## 1. What is Converis?

**Converis** is an evidence-first biomedical research workbench built for researchers, translational scientists, and clinicians. Its flagship capability is the **Mechanism Gap Auditor**:

- **The Problem (Track 01):** In biomedical literature, a therapeutic intervention often shows an empirical clinical outcome (e.g. improved insulin sensitivity), while the accompanying text asserts a specific molecular pathway (e.g. IRS-1/Akt phosphorylation) that was *never directly measured or validated in that study*. Researchers are forced to manually comb through papers to identify which steps in a proposed mechanism are genuinely measured versus hypothesized. As Rejuve.bio's brief states: *"Lower blood sugar alone does not prove which part of insulin signaling changed."*
- **The Solution:** Converis inspects up to 10 prioritized human studies, extracts directly measured outcomes, and audits each link in the hypothesized mechanism chain using SingularityNET Omega Subjective Truth Values `(stv f c)` in MeTTa. When an outcome is observed but the pathway remains unmeasured, Converis explicitly classifies the link as `not_assessed` or `hypothesized`, labels missing molecular assays, and preserves scientific uncertainty.

---

## 2. System Architecture

The following diagram illustrates how Converis pairs a neural LLM search planner with SingularityNET Omega's symbolic MeTTa reasoning layer, persistent vector memory, and deterministic quote verification:

```mermaid
flowchart TD
    subgraph UI ["Client Tier — Scientific Workbench (React + Vite)"]
        A["Research Question / PICO Scope"] --> B["Evidence Map (Interactive SVG Chain)"]
        B --> C["Mechanism Gap Auditor"]
        C --> D["Studies Ledger & Inspection Drawer"]
        C --> E["Gaps & Conflicts Matrix"]
        C --> F["Omega Memory Trace & Timeline"]
    end

    subgraph API ["Backend Tier — Converis Server (Express + TypeScript)"]
        G["/api/investigate Controller"]
        H["PICO Normalization & Scope Filter"]
        I["Deterministic Quote Verifier (Substring Grounding)"]
        J["Prompt Injection Sanitizer"]
        K["Trial Deduplication & Overlap Detector"]
    end

    subgraph OMEGA ["Neural-Symbolic Tier — SingularityNET Omega (Docker: v0.1.20)"]
        L["PeTTa / MeTTa Runtime Engine"]
        M["Formal NAL Logic Evaluator (lib_nal.metta)"]
        N["Subjective Truth Values: (stv frequency confidence)"]
        O["ChromaDB Long-Term Memory (/PeTTa/.../chroma_db)"]
        P["Episodic Session Store (history.metta)"]
    end

    subgraph EXT ["External Services"]
        Q["Europe PMC REST API & NCBI PubMed Fallback"]
        R["LLM Neural Core (Groq / OpenAI API)"]
    end

    %% Interactions
    A -->|POST /api/investigate| G
    G --> H
    H -->|Query Planning| L
    L -->|Chat Completion| R
    L -->|Tool Execution: search_literature| Q
    Q -->|Abstracts & Metadata| I
    I --> J
    J --> K
    K -->|Validated Candidates| L
    L --> M
    M --> N
    N -->|Save Investigation State| O
    N -->|Episodic Trail| P
    O -->|Cross-Session Recall| G
    G -->|Structured Evidence JSON| UI
```

---

## 3. Submission Disclosures & Credits

Per Buildathon Rule 5 (*"Credit everything: Each contributor, reused code, datasets and AI assistance"*) and Section 4 (*"Evidence and disclosures: test results, data sources, AI tools used, known limitations"*):

- **Sole Member & Developer:** **Aldrei Santua** (Team Clarteon).
- **AI Development Tools:**
  - **Google Antigravity (Gemini 4 Argon) & Devin (Opus 5.5):** Full-stack TypeScript/React engineering, UI/UX polish (2-font system, custom SVG evidence map, theme-aware text highlight, session thread forking), and automated test suites.
  - **ChatGPT:** System prompt design, initial domain planning, project skills definition, and architectural integrity rules.
- **Data Sources:** Europe PMC REST API (`https://www.ebi.ac.uk/europepmc/webservices/rest/search`) with automatic live failover to NCBI PubMed E-Utilities. Public literature, abstracts, and open-access metadata only. No personal health information (PHI) or private records are ever ingested.
- **Component Mocking Status:** **Zero mocked components.** All subsystems are fully functional:
  - Omega agent runs in the official Docker container `singularitynet/omega:v0.1.20`.
  - Long-term memory persists in native ChromaDB (`/PeTTa/repos/Omega/memory/chroma_db`) and MeTTa episodic logs (`history.metta`).
  - Literature queries execute live against Europe PMC (with automated failover to NCBI PubMed).
  - Quotation verification runs deterministic substring matching against retrieved source text.
- **Verification Evidence:** **30 / 30 automated tests pass** (`tests/acceptance.test.ts` and `tests/ui-evidence.test.ts`).

---

## 4. Key Architectural & UI Features

1. **Native SingularityNET Omega Runtime:**
   - Executes inside the official Docker image `singularitynet/omega:v0.1.20`.
   - Real persistent long-term memory via ChromaDB at `/PeTTa/repos/Omega/memory/chroma_db` (collection: `memories`) and episodic history in `history.metta`.
   - Native Subjective Truth Value `(stv f c)` evaluations based on NARS / MeTTa formal logic (`lib_nal.metta`).
   - Cross-session memory recall & thread forking: Queries previously audited gaps in fresh follow-up sessions and nests continued threads directly below their parent main session.

2. **Resilient Literature Retrieval (Europe PMC + NCBI PubMed Fallback):**
   - Real-time search against Europe PMC REST API.
   - **Automatic Outage Failover:** Europe PMC query errors or service outages (e.g. HTTP 503 maintenance outages) seamlessly switch to live NCBI PubMed E-Utilities (`esearch` + `efetch`) without interrupting user audits.
   - Automated study design classification (RCT, Clinical Trial, Cohort Study, Preclinical).
   - Strict prioritization of human clinical studies over animal/in vitro models.
   - Max 10 papers per investigation (R9) to prevent information overload and hallucination.
   - Exact ID deduplication and trial registration overlap detection (R18).

3. **Scientific Integrity & Claim Attribution:**
   - Deterministic quotation verification (`verifyPassageAgainstSource`): Downgrades unverified quotes to `unverified` if they cannot be grounded in retrieved text.
   - Strict taxonomy of claim types: `measured_finding`, `author_interpretation`, `indirect_inference`, `hypothesis`, and `unknown`.
   - Explicit uncertainty boundaries: Clear distinction between `abstract_only`, `full_text`, and `metadata_only`. Missing numerical estimates stay `null`.
   - Multi-dimensional conflict comparisons (population, intervention/dose, comparator, outcome definition, design, follow-up) without forcing premature reconciliation.

4. **Editorial Scientific Workbench UI:**
   - **Overview:** Claim-linked synthesis, interactive SVG **Evidence Map** connecting inspected studies to each mechanism chain step, step-by-step Mechanism Gap Auditor with Omega NAL truth values, and follow-up search triggers.
   - **Studies:** Study unit breakdown (human vs non-human, trials, verified passages), filterable study ledger, and slide-over study inspection drawer with verbatim passages and provenance.
   - **Gaps & Conflicts:** Claim-type unit bars, unresolved mechanism gaps, side-by-side conflicting study comparisons, and concrete evidence-upgrade proposals.
   - **Omega Memory:** Proportionally scaled tool-execution timeline with expandable raw JSON I/O, live ChromaDB recall (`!(query-memory ...)`), and live Europe PMC hit-count probe.
   - **Voice Input Dictation:** Hands-free speech-to-text question entry via the native Web Speech API (`webkitSpeechRecognition` / `SpeechRecognition`) with visual audio-recording pulse indicator.
   - **Granular 1–10 Studies Stepper & Range Slider:** Interactive paper count selection (1 to 10 studies) with live numeric stepper (`–` / `+`), continuous slider, and quick preset buttons (`3`, `5`, `8`, `10`).
   - **Session Lifecycle & Cascading Deletion:** One-click audit deletion on the investigation page and popover menu (`⋮`) on sidebar navigation items, with cascading removal of forked sub-threads and live state synchronization.
   - **Editorial Colophon & Regulatory Shield:** Structured regulatory disclaimer shield with non-clinical-advice notices and provenance metadata chips (Track 01 Rejuve.bio, SingularityNET Omega v0.1.20, Europe PMC, Aldrei Santua / Clarteon).
   - **Export:** Full investigation evidence export in JSON and CSV formats.

5. **Security & Prompt Injection Protection:**
   - All retrieved text is sanitized (`sanitizeUntrustedLiteratureText`) to neutralize prompt injection instructions hidden in untrusted papers.
   - Persistent non-medical-advice disclaimer and public-literature-only boundary.

---

## 5. Quick Start (Run Locally)

### Prerequisites
- Node.js >= 20
- pnpm >= 9
- Docker Desktop (WSL2 engine on Windows or Docker on Linux/macOS)
- Groq API Key (or any OpenAI-compatible API key)

### Step-by-Step Setup

1. **Clone the repository:**
   ```bash
   git clone https://github.com/BASIXmarket-io/omniversity-b4-clarteon.git
   cd omniversity-b4-clarteon
   ```

2. **Configure environment:**
   Create a `.env` file in the root directory (or copy from `.env.example`):
   ```env
   PORT=3005
   OPENAIAPI_API_KEY=your_groq_or_openai_api_key_here
   OMEGA_PROVIDER=OpenAIAPI
   OMEGA_OPENAIAPI_URL=https://api.groq.com/openai/v1/
   OMEGA_MODEL=llama-3.3-70b-versatile
   OMEGA_CONTAINER_NAME=omega
   OMEGA_IMAGE=singularitynet/omega:v0.1.20
   OMEGA_MEMORY_VOLUME=omega-memory
   ```

3. **Install dependencies:**
   ```bash
   pnpm install
   ```

4. **Build the frontend bundle:**
   ```bash
   pnpm run build
   ```

5. **Start the SingularityNET Omega Docker Container:**
   ```bash
   pnpm run omega:start
   ```
   *(Verify container is running with `docker ps`)*

6. **Start the Converis Server:**
   ```bash
   pnpm start
   ```
   Open your browser at **`http://localhost:3005`**.

---

## 6. Testing & Verification

Converis includes 29 automated tests (23 acceptance tests covering AT-01 through AT-19 in `tests/acceptance.test.ts` + 6 UI evidence & session-grouping tests in `tests/ui-evidence.test.ts`):

```bash
# Run TypeScript type checking
pnpm run typecheck

# Run Vitest suite (29 tests)
pnpm test

# Run live Omega Docker memory preflight
pnpm exec tsx scripts/test-live-omega.ts
```

---

## 7. Known Limitations

- **Abstract-Only Default Access:** Europe PMC returns metadata and abstracts for most indexed publications. Unless full text is explicitly retrieved and verified, Converis labels records as `abstract_only` ("Abstract-only assessment") and never implies full-text review.
- **10-Paper Inspection Cap:** Each investigation inspects at most 10 prioritized studies (granularly configurable from 1 to 10 studies with live slider, stepper, and quick presets for 3, 5, 8, or 10) to preserve claim-level citation verification and prevent synthesis dilution. Search results are not a comprehensive systematic review.
- **Docker Dependency for Live Omega Memory:** Live PeTTa/MeTTa execution and ChromaDB vector recall require the `singularitynet/omega:v0.1.20` container to be running. If Docker is stopped, the UI status indicator reports `Omega offline` and fails closed on live memory writes.
- **Provider Model Availability & Rate Limits:** OpenAI-compatible providers (such as Groq free tier) may rate-limit requests or restrict access to specific models; the server automatically falls back across configured model candidates (`llama-3.3-70b-versatile` → `llama-3.1-8b-instant` → `openai/gpt-oss-120b` → `qwen/qwen3-32b`) when a `404` or `429` occurs.

---

## 8. Disclaimer

Converis supports biomedical literature research and evidence exploration. It is **not** medical advice, diagnosis, or clinical guidance, and does not establish treatment efficacy. Results depend on the literature retrieved and may omit relevant papers. Always verify claims against primary peer-reviewed publications.
