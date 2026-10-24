# Converis — Mechanism Gap Auditor

> **AI Omega Agent Dev Buildathon — Track 01: Biomedical Literature Research Assistant (Rejuve.bio)**  
> Built by **Clarteon** · Powered by **SingularityNET Omega** (`singularitynet/omega:v0.1.20`) with native MeTTa / PeTTa orchestration and persistent ChromaDB memory.

---

## 1. What is Converis?

**Converis** is an evidence-first biomedical research workbench built for researchers, translational scientists, and clinicians. Its flagship capability is the **Mechanism Gap Auditor**:

- **The Problem:** In biomedical literature, a therapeutic intervention often shows an empirical clinical outcome (e.g. improved insulin sensitivity), while the accompanying text asserts a specific molecular pathway (e.g. IRS-1/Akt phosphorylation) that was *never directly measured or validated in that study*.
- **The Solution:** Converis inspects up to 10 prioritized human studies, extracts directly measured outcomes, and audits each link in the hypothesized mechanism chain with SingularityNET Omega Subjective Truth Values `(stv f c)` in MeTTa. When an outcome is observed but the pathway remains unmeasured, Converis explicitly classifies the link as `not_assessed` or `hypothesized`, labels missing molecular assays, and preserves scientific uncertainty.

---

## 2. Key Architectural & UI Features

1. **Native SingularityNET Omega Runtime:**
   - Executes inside the official Docker image `singularitynet/omega:v0.1.20`.
   - Real persistent long-term memory via ChromaDB at `/PeTTa/repos/Omega/memory/chroma_db` (collection: `memories`) and episodic history in `history.metta`.
   - Native Subjective Truth Value `(stv f c)` evaluations based on NARS / MeTTa formal logic (`lib_nal.metta`).
   - Cross-session memory recall & thread forking: Queries previously audited gaps in fresh follow-up sessions and nests continued threads directly below their parent main session.

2. **Europe PMC Literature Retrieval Tool:**
   - Real-time search against Europe PMC REST API (`https://www.ebi.ac.uk/europepmc/webservices/rest/search`).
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
   - **Export:** Full investigation evidence export in JSON and CSV formats.

5. **Security & Prompt Injection Protection:**
   - All retrieved text is sanitized (`sanitizeUntrustedLiteratureText`) to neutralize prompt injection instructions hidden in untrusted papers.
   - Persistent non-medical-advice disclaimer and public-literature-only boundary.

---

## 3. Quick Start

### Prerequisites
- Node.js >= 20
- pnpm >= 9
- Docker Desktop (WSL2 engine on Windows or Docker on Linux/macOS)
- Groq API Key (or OpenAI-compatible API key)

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/BASIXmarket-io/omniversity-b4-clarteon.git
   cd omniversity-b4-clarteon
   ```

2. **Configure environment:**
   Create a `.env` file in the root directory:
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

4. **Build the frontend:**
   ```bash
   pnpm run build
   ```

5. **Start Omega Docker Container:**
   ```bash
   pnpm run omega:start
   ```

6. **Start the Converis Server:**
   ```bash
   pnpm start
   ```
   Open your browser at `http://localhost:3005`.

---

## 4. Testing & Verification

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

## 5. Known Limitations

- **Abstract-Only Default Access:** Europe PMC returns metadata and abstracts for most indexed publications. Unless full text is explicitly retrieved and verified, Converis labels records as `abstract_only` ("Abstract-only assessment") and never implies full-text review.
- **10-Paper Inspection Cap:** Each investigation inspects at most 10 prioritized studies (configurable 5, 6, 8, or 10) to preserve claim-level citation verification and prevent synthesis dilution. Search results are not a comprehensive systematic review.
- **Docker Dependency for Live Omega Memory:** Live PeTTa/MeTTa execution and ChromaDB vector recall require the `singularitynet/omega:v0.1.20` container to be running. If Docker is stopped, the UI status indicator reports `Omega offline` and fails closed on live memory writes.
- **Provider Model Availability & Rate Limits:** OpenAI-compatible providers (such as Groq free tier) may rate-limit requests or restrict access to specific models; the server automatically falls back across configured model candidates (`llama-3.3-70b-versatile` → `llama-3.1-8b-instant` → `openai/gpt-oss-120b` → `qwen/qwen3-32b`) when a `404` or `429` occurs.

---

## 6. Seed Demonstration Queries

1. **Time-Restricted Eating & Insulin Signaling:**
   > *"In adults, what do human studies report about time-restricted eating and insulin sensitivity, and do the inspected studies directly test the proposed insulin-signaling mechanism?"*
2. **Metformin & Muscle AMPK Activation:**
   > *"In older adults, do human skeletal muscle biopsy studies directly measure AMPK phosphorylation after metformin treatment alongside insulin sensitivity?"*
3. **Nicotinamide Mononucleotide (NMN) & Mitochondrial NAD+:**
   > *"In middle-aged and older adults, does oral nicotinamide mononucleotide (NMN) supplementation increase intracellular NAD+ and directly test mitochondrial respiratory function?"*
4. **Spermidine & Autophagy:**
   > *"In human clinical studies, does dietary spermidine supplementation directly measure autophagic flux in peripheral tissues alongside cognitive or cardiometabolic outcomes?"*

---

## 7. Disclaimer

Converis supports biomedical literature research and evidence exploration. It is **not** medical advice, diagnosis, or clinical guidance, and does not establish treatment efficacy. Results depend on the literature retrieved and may omit relevant papers. Always verify claims against primary peer-reviewed publications.
