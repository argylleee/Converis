# Product Brief — Converis

## One-line description
An Omega-powered biomedical research assistant that audits the evidence connecting an intervention to its proposed biological mechanism, with claim-level sources and explicit uncertainty.

## Product identity
- **Product name:** Converis
- **Signature capability:** Mechanism Gap Auditor
- **Track:** Rejuve.bio biomedical research assistance
- **Audience:** Researchers, trainees, and evidence-oriented builders exploring public biomedical literature
- **Positioning:** Research support, not medical advice

## Problem
Biomedical papers often report outcomes and separately discuss possible mechanisms. Readers can mistake a plausible author interpretation for a mechanism that the study directly tested. Evidence can also disagree because studies use different populations, interventions, comparators, outcomes, or follow-up periods.

## Promise
For a narrowly scoped question, show:
1. What relevant studies report.
2. What was actually measured.
3. Which mechanistic links are directly tested, indirectly supported, hypothesized, unresolved, or contradicted.
4. Where studies conflict and what may explain the differences.
5. What evidence is missing and what a useful next search or experiment might examine.
6. The exact sources and scope behind the answer.

## Differentiation
Do not claim to invent biomedical evidence retrieval or citation auditing. Differentiate through a focused, auditable mechanism-level gap report: each proposed link in a small intervention → mechanism → outcome chain has an evidence status, source, justification, and missing-evidence note.

## Primary user journey
1. User asks a focused question about one intervention, pathway, and outcome.
2. Omega explains the planned scope and executes literature search/retrieval tools.
3. Agent selects and inspects up to 10 relevant papers, prioritizing human studies.
4. Agent produces structured evidence records and a concise synthesis.
5. User opens a claim to inspect its source and supporting passage.
6. User inspects mechanism chain, conflicting findings, limitations, and unknowns.
7. Omega saves investigation memory.
8. User starts a new session and asks a follow-up; Omega retrieves memory and continues, searching again where appropriate.

## Non-goals
- Medical diagnosis or treatment recommendations
- Exhaustive systematic review or meta-analysis
- Automated clinical guideline generation
- Reconstructing all molecular pathways
- Proving causal effects from observational associations
- Guaranteed full-text access
- User health-data ingestion
- Claiming complete coverage of all literature

## Scientific interaction model
Each result must distinguish:
- **Measured finding:** a value or endpoint the study reports measuring.
- **Author interpretation:** explanation stated by the study authors.
- **Indirect inference:** an interpretation supported by related but non-direct evidence.
- **Hypothesis:** a proposed mechanism not directly established in the inspected study.
- **Unknown / unresolved:** insufficient support in inspected material.
- **Contradicted:** relevant source evidence conflicts with the claim; explain scope.

These labels describe evidence relationships, not universal study quality scores.

## Safety copy
“Converis supports biomedical literature research and evidence exploration. It is not medical advice and does not establish treatment recommendations. Results depend on the sources retrieved and may omit relevant literature. Verify claims against the original publications.”

## Success criteria
- All substantive claims have source associations.
- Search scope and inspected-paper count are visible.
- No fabricated papers or numeric results.
- Measured outcomes are not conflated with mechanisms or causality.
- Conflict and insufficient-evidence behavior are demonstrated.
- Cross-session memory reuse is real and visible.
- Omega performs native orchestration, tool execution, and memory operations.
