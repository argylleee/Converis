# Converis — Mechanism Gap Auditor

> **AI Omega Agent Dev Buildathon — Track 01: Biomedical Literature Research Assistant (Rejuve.bio)**  
> Powered by **SingularityNET Omega** (`singularitynet/omega:v0.1.20`) with native MeTTa / PeTTa orchestration and persistent ChromaDB memory.

---

## 1. What is Converis?

**Converis** is an evidence-first biomedical research assistant built for researchers, translational scientists, and clinicians. Its flagship capability is the **Mechanism Gap Auditor**:

- **The Problem:** In biomedical literature, a therapeutic intervention often shows an empirical clinical outcome (e.g. improved insulin sensitivity), while the accompanying text asserts a specific molecular pathway (e.g. IRS-1/Akt phosphorylation) that was *never directly measured or validated in that study*.
- **The Solution:** Converis inspects up to 10 prioritized human studies, extracts directly measured outcomes, and audits each link in the hypothesized mechanism chain with SingularityNET Omega Subjective Truth Values `(stv f c)` in MeTTa. When an outcome is observed but the pathway remains unmeasured, Converis explicitly classifies the link as `not_assessed` or `hypothesized`, labels missing molecular assays, and preserves scientific uncertainty.

---

## 2. Key Architectural Features

1. **Native SingularityNET Omega Runtime:**
   - Executes inside the official Docker image `singularitynet/omega:v0.1.20`.
   - Real persistent long-term memory via ChromaDB at `/PeTTa/repos/Omega/memory/chroma_db` (collection: `memories`) and episodic history in `history.metta`.
   - Native Subjective Truth Value `(stv f c)` evaluations based on NARS / MeTTa formal logic (`lib_nal.metta`).
   - Cross-session memory recall: Queries previously audited gaps in fresh sessions to build cumulative evidence trails.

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

4. **Security & Prompt Injection Protection:**
   - All retrieved text is sanitized (`sanitizeUntrustedLiteratureText`) to neutralize prompt injection instructions hidden in untrusted papers.
   - Persistent non-medical-advice disclaimer.

---

## 3. Quick Start

### Prerequisites
- Node.js >= 20
- pnpm >= 9
- Docker Desktop (WSL2 engine on Windows or Docker on Linux/macOS)
- Free Groq API Key (or OpenAI / Anthropic / ASICloud API key)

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

Converis includes an automated acceptance test suite verifying requirements AT-01 through AT-19:

```bash
# Run type checking
pnpm run typecheck

# Run Vitest acceptance tests
pnpm test

# Run live Omega Docker memory preflight
pnpm exec tsx scripts/test-live-omega.ts
```

All 23 automated tests pass cleanly against the formal JSON Schema and Zod contracts defined in `05_DATA_CONTRACTS/`.

---

## 5. Seed Demonstration Queries

1. **Time-Restricted Eating & Insulin Signaling:**
   > *"In adults, what do human studies report about time-restricted eating and insulin sensitivity, and do the inspected studies directly test the proposed insulin-signaling mechanism?"*
   - Shows human RCT findings on glycemic markers while identifying that muscle biopsies (IRS-1/Akt phosphorylation) were unmeasured in the trials.

2. **Metformin & Muscle AMPK Activation:**
   > *"What clinical and molecular evidence evaluates metformin activation of AMPK in skeletal muscle in adults with type 2 diabetes?"*
   - Directly tests molecular assay verification and abstract-only caveats.

3. **Nicotinamide Mononucleotide (NMN) & Mitochondrial Function:**
   > *"Does nicotinamide mononucleotide (NMN) increase NAD+ levels and improve mitochondrial function in healthy older adults, and what remains an unverified hypothesis?"*
   - Tests hypothesis isolation and cross-session memory recall.

---

## 6. Disclaimer

Converis supports biomedical literature research and evidence exploration. It is **not** medical advice, diagnosis, or clinical guidance, and does not establish treatment efficacy. Results depend on the literature retrieved and may omit relevant papers. Always verify claims against primary peer-reviewed publications.
