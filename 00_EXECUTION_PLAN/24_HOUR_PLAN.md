# 24-Hour Build Plan

## North-star outcome

A working Omega-powered research workflow that accepts a focused question, searches public biomedical literature, returns source-linked structured findings, distinguishes measured outcomes from proposed mechanisms, shows uncertainty/conflicts, and reuses saved investigation state in a genuinely new session.

## Priority tiers

### P0 — must work
1. Confirm the actual Omega developer interface and native orchestration/memory.
2. One end-to-end focused question.
3. Public literature search and retrieval, prioritizing human studies.
4. A maximum of 10 inspected papers per investigation (can inspect fewer if fewer are relevant).
5. Structured extraction and claim-level source attribution.
6. Measured vs inferred vs hypothesized mechanism labels.
7. Explicit uncertainty and insufficient-evidence behavior.
8. Conflict comparison when a real conflict is found.
9. Persistent memory reuse in a new session.
10. Visible disclaimer and privacy boundary.
11. A working 3-minute demo.

### P1 — only after P0 works
- Clean evidence table and source detail drawer
- Simple mechanism chain with evidence status per link
- Export JSON/CSV
- Compact tool execution trace
- Search query and scope disclosure

### P2 — cut first
- Complex animated pathway graphs
- Full-text PDF parsing
- Effect-size meta-analysis
- Duplicate-trial resolution beyond “possible duplicate” flags
- Multiple autonomous agents
- User accounts, collaboration, billing, settings pages
- Vector database or knowledge graph database
- Custom model training

## Hour-by-hour schedule

### H0–H1: Validate constraints
- Inspect the repository and available Omega documentation/SDK.
- Prove how to create/run an Omega agent, register/call tools, and persist/retrieve memory.
- Record verified interface details in `02_OMEGA_INTEGRATION/VERIFIED_OMEGA_NOTES.md`.
- If any required Omega capability is unavailable, surface it immediately and ask organizer/support or choose the documented supported route. Do not quietly replace it with a mock.

**Exit gate:** one minimal Omega invocation works, or blocker is documented.

### H1–H3: Skeleton and contracts
- Confirm stack and run commands.
- Implement schemas from `05_DATA_CONTRACTS/`.
- Add server-side environment configuration.
- Create UI shell and loading/error/empty states.

**Exit gate:** app runs locally; schemas validate.

### H3–H6: Literature tool
- Integrate Europe PMC REST API first, or PubMed E-utilities if better supported.
- Query with terms derived from the user question; retrieve metadata and abstract where available.
- Normalize stable IDs, publication year, title, authors, DOI/PMID/PMCID, study type if known, canonical URL, abstract, and access status.
- Deduplicate exact identifiers.
- Cap paper inspections at 10.
- Handle no results, API errors, rate limits, and missing abstracts.

**Exit gate:** real public search returns verifiable records and source links.

### H6–H9: Evidence extraction and attribution
- Extract population, intervention, comparator, outcomes, result, design, limitations, mechanism claims, and supporting text.
- Require a source identifier for every evidence record.
- Label support as verified passage, abstract-supported, metadata-only, or unverified.
- Preserve missing numeric values as null.
- Reject malformed model output and retry once with a validation-focused repair prompt; then mark extraction incomplete.

**Exit gate:** one paper can be opened from a finding and the finding can be traced to source material.

### H9–H12: Mechanism Gap Auditor
- Represent a small mechanism chain as nodes and evidence-linked edges.
- Statuses: directly tested, indirectly supported, hypothesized, unresolved, contradicted, not assessed.
- Show why each edge received its status and what evidence would be needed to upgrade it.
- Do not assert causality from correlation or outcome changes alone.

**Exit gate:** an example clearly separates observed outcome from proposed explanation.

### H12–H14: Conflict and insufficient evidence
- Compare papers only when their findings address sufficiently comparable questions.
- Surface study differences and uncertainty.
- If no real contradiction exists, say so.
- Implement an insufficient-evidence result for empty/weak retrieval and unsupported mechanism claims.

**Exit gate:** both conflict and insufficiency tests pass with no fabricated claims.

### H14–H16: Persistent memory
- Save investigation summary, question/scope, source IDs, verified findings, conflicts, gaps, and next-step queries using Omega native memory.
- Start a new session and ask a follow-up.
- Show the memory retrieval/tool event and identify reused findings.
- Verify stale findings are not blindly treated as current; re-fetch sources when needed.

**Exit gate:** genuine cross-session reuse demonstrated.

### H16–H19: UI/UX
- Implement the UI specified in `04_DESIGN/UI_UX_SPEC.md`.
- Prioritize clear evidence hierarchy, source drawer, uncertainty states, and responsive layout.
- Add a compact tool trace and search scope.
- Do not polish animation before all P0 behavior works.

**Exit gate:** main workflow is usable at desktop and mobile widths.

### H19–H21: QA
- Run `08_QA/ACCEPTANCE_TESTS.md`.
- Check every claim link, missing values, error states, and memory reuse.
- Run lint/typecheck/test/build.
- Fix P0 defects only; do not add new features.

### H21–H23: Demo hardening
- Select a question with publicly retrievable human-study literature.
- Preflight live APIs and memory behavior.
- Prepare a backup question and transparent cached/fixture fallback if allowed.
- Never present fixture data as live research.
- Rehearse the exact 3-minute script.

### H23–H24: Freeze
- Stop feature development.
- Verify startup instructions and disclaimer.
- Save a short limitations list.
- Rehearse once more.

## Scope-cut rule

If behind schedule:
1. Remove export.
2. Remove graph visualization; use a simple linear evidence chain.
3. Remove full-text parsing; label abstract-only assessments.
4. Reduce visual complexity; preserve information hierarchy.
5. Never cut citations, scientific uncertainty, native Omega memory/orchestration, public-data boundary, or the required demo cases.

## Definition of done

Every P0 item is demonstrated and the relevant acceptance tests pass. “Implemented” without a test is not done.
