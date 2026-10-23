# Converis — Buildathon Implementation Kit

**Product:** Converis  
**Core capability:** Mechanism Gap Auditor  
**Track:** Rejuve.bio — biomedical research assistance  
**Build environment:** Google Antigravity with AI-assisted coding  
**Timebox:** Under 24 hours  
**Primary rule:** Omega must be the actual research agent/runtime for orchestration, tool execution, and persistent memory, as required by the supplied track screenshots. Do not substitute a generic chatbot that merely uses Omega during development.

## Start here

1. Read `00_EXECUTION_PLAN/24_HOUR_PLAN.md`.
2. Read `01_PRODUCT/PRODUCT_BRIEF.md` and `01_PRODUCT/REQUIREMENTS_TRACEABILITY.md`.
3. Read `02_OMEGA_INTEGRATION/OMEGA_INTEGRATION_GATE.md` before implementing agent calls. The screenshots require Omega-native orchestration and persistent memory, but no Omega API contract was supplied with this kit. Verify the actual interface and never invent endpoints or SDK methods.
4. In Antigravity, add `AGENTS.md` and `03_ANTIGRAVITY/ANTIGRAVITY_WORKFLOW.md` to the project context. Ask the coding agent to inspect the existing repository before changing files.
5. Build in vertical slices. Get one end-to-end research question working before polishing secondary views.
6. Run `08_QA/ACCEPTANCE_TESTS.md` and rehearse `09_DEMO/THREE_MINUTE_DEMO.md`.

## What is in this kit

- Product definition, scope, non-goals, and requirements traceability
- 24-hour execution plan and scope-cut rules
- Architecture, data contracts, research pipeline, source attribution, and failure behavior
- Omega integration gate and adapter contract
- Antigravity project rules and build workflow
- UI/UX specification, design tokens, layout, component inventory, responsive and accessibility guidance
- Scientific reasoning rules and research-agent prompt
- Public literature source guidance
- Data schemas and storage model
- QA, adversarial tests, and acceptance checklist
- Live product demo script, seed questions, and contingency plan
- Dedicated 3-minute Remotion research-story package, timed narration, storyboard, captions, and starter composition
- Security, privacy, safety, and known limitations

## Critical caveat

This kit is a build specification, not proof that an implementation already exists or that it passes the track. In particular:
- Verify the exact Omega capabilities and developer interface available to participants.
- Demonstrate memory reuse in a genuinely new session.
- Never fabricate papers, findings, quotations, effect sizes, confidence intervals, or tool execution.
- Do not claim comprehensive literature coverage from a search of at most 10 papers.
- Use public literature only; no personal health data.
- Display the non-medical-advice disclaimer in the UI.

## Suggested first prompt for Antigravity

> Read `AGENTS.md`, `00_EXECUTION_PLAN/24_HOUR_PLAN.md`, `01_PRODUCT/PRODUCT_BRIEF.md`, `01_PRODUCT/REQUIREMENTS_TRACEABILITY.md`, and `02_OMEGA_INTEGRATION/OMEGA_INTEGRATION_GATE.md`. Inspect this repository and report the existing stack, run commands, and gaps. Do not write code yet. Identify the actual Omega SDK/API documentation available in this environment. Do not invent Omega endpoints or methods. Then propose the smallest implementation plan that meets every MUST requirement and can be tested end-to-end.

## Remotion demo package

See `12_REMOTION_DEMO/README.md`. It is a timed 180-second research-story video with voiceover and on-screen text. The motion layer is an explanatory wrapper around the actual product: never animate fake tool execution, invented citations, unsupported effect sizes, or pretend cross-session memory. Replace all sample UI panels with verified captures/events before final export.
