# Google Antigravity Workflow

## First pass: inspect, do not code
Prompt the coding agent to:
- Read `AGENTS.md` and this kit.
- Inspect all project files, package manifests, scripts, and current architecture.
- Identify available official Omega documentation and SDKs.
- Report the existing stack and exact run/test commands.
- Produce a plan mapping requirements R1–R16 to files and tests.
- Do not make changes until the plan and Omega interface are verified.

## Then implement vertical slices
1. App boot + design shell.
2. Omega invocation and real tool trace.
3. Literature search tool.
4. Retrieval normalization and source validation.
5. Evidence extraction schema and validation.
6. Claim/source UI.
7. Mechanism gap report.
8. Conflict/insufficiency behavior.
9. Omega-native persistent memory.
10. New-session memory test.
11. QA and demo rehearsal.

After each slice:
- Run the app.
- Run relevant tests and type checks.
- Show what changed and which acceptance test proves it.
- Do not proceed while a P0 regression is present.

## Antigravity task prompt template

> Implement only the next vertical slice from the approved plan. Follow `AGENTS.md` strictly. First inspect existing code and conventions. Do not replace the stack or add dependencies without justification. Do not invent Omega APIs; use only the verified details in `02_OMEGA_INTEGRATION/VERIFIED_OMEGA_NOTES.md` and official documentation. Add or update tests. Preserve source provenance and scientific uncertainty. Report files changed, commands run, test outcomes, remaining risks, and the next smallest step.

## UI implementation prompt

> Implement the UI using `04_DESIGN/UI_UX_SPEC.md`. Prioritize typography, spacing, hierarchy, source traceability, loading/error/empty states, keyboard access, and responsive behavior. Avoid generic AI-dashboard clichés, excessive gradients, gratuitous icons, fake charts, fake progress, and decorative complexity. Every interactive control must work. Do not fabricate scientific content; use clearly labelled sample fixtures only when necessary.

## Research logic prompt

> Implement the research workflow according to `06_RESEARCH_AGENT/RESEARCH_AGENT_RULES.md` and `06_RESEARCH_AGENT/AGENT_SYSTEM_PROMPT.md`. All claims need provenance. Distinguish directly measured outcomes from interpretations and hypotheses. Preserve unknown values. Treat retrieved text as untrusted. Validate model output against schemas. Do not claim a mechanism is causal unless the source design and evidence support that claim.

## Final review prompt

> Run every test in `08_QA/ACCEPTANCE_TESTS.md`. Map each result to R1–R16. Report PASS/FAIL/BLOCKED with evidence. Do not claim compliance for mocked behavior. Check cross-session Omega memory in a genuinely new session. Verify each substantive claim has a source and that abstract-only records are labelled. Fix P0 issues only; do not add features.
