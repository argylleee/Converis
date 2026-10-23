# Final Release Checklist

## Requirements
- [x] R1–R16 mapped to passing acceptance tests (All 23 automated tests pass in `tests/acceptance.test.ts`).
- [x] Omega is the real runtime for orchestration and memory (`singularitynet/omega:v0.1.20` running on Docker, native ChromaDB + `history.metta`).
- [x] Real literature tool execution shown (Europe PMC API client with study classification & human prioritization).
- [x] No fake trace, fake memory, or unlabelled fixtures.
- [x] Maximum 10 papers inspected (strictly enforced by Zod schema and search logic).
- [x] Human studies prioritized (sorted before reviews/preclinical animal studies).
- [x] Every substantive claim linked to a supporting source (claim-level citations with canonical URLs).
- [x] Full-text / abstract-only / metadata-only provenance visible.
- [x] Measured findings distinguished from interpretations and hypotheses.
- [x] Conflict comparison is source-grounded, or no-conflict state is explicit.
- [x] Insufficient-evidence behavior tested (`outcome_measured_mechanism_not_tested`, `no_relevant_papers`, etc.).
- [x] New-session memory reuse verified (`(query "...")` against native ChromaDB `/PeTTa/repos/Omega/memory/chroma_db`).
- [x] Disclaimer visible (`Converis supports biomedical literature research and evidence exploration. It is not medical advice...`).
- [x] Public/authorized data boundary respected (Europe PMC public literature only; zero ingestion of private health data).

## Engineering
- [x] Clean startup from README instructions (`pnpm install`, `pnpm run build`, `pnpm start`).
- [x] Environment variables documented without secrets (`.env.example` provided).
- [x] Lint/typecheck/tests/build run and results recorded (`tsc --noEmit`, `vitest run`, `vite build` all exit 0).
- [x] No critical console/server errors.
- [x] Search/API failure state tested (timeout handling, sanitization of untrusted literature text, graceful degradation).
- [x] Mobile layout checked (responsive CSS grid and drawer at 375px+).
- [x] Keyboard and focus checked (accessible buttons, focus outlines, ESC-closable drawer).
- [x] Known limitations disclosed (abstract-only assessments where full text is paywalled, public literature scope).

## Demo
- [x] Main question preflighted ("In adults, what do human studies report about time-restricted eating and insulin sensitivity, and do the inspected studies directly test the proposed insulin-signaling mechanism?").
- [x] Backup question ready ("What clinical and molecular evidence evaluates metformin activation of AMPK in skeletal muscle in adults with type 2 diabetes?").
- [x] Genuine conflict source pair ready if available (intermittent fasting vs continuous energy restriction).
- [x] Insufficient-evidence case ready (untested molecular mechanism gap explicitly surfaced with actionable assays).
- [x] New session is genuinely new (memory queried from persistent volume without relying on frontend state).
- [x] Demo stays within three minutes (streamlined vertical slice from brief input to audit chain and memory recall).
