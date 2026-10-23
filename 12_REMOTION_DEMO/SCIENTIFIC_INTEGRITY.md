# Scientific Integrity & Claim-to-Visual Contract

This file is mandatory for editing, recording, and rendering.

## Evidence categories
- **Measured finding:** an endpoint or quantity the inspected study reports measuring.
- **Author interpretation:** the explanation proposed by the authors.
- **Indirect inference:** an interpretation supported by related evidence, not directly tested in the inspected study.
- **Hypothesis:** a proposed mechanism that remains unestablished in the inspected material.
- **Unresolved / insufficient evidence:** the inspected sources do not adequately support the claim.
- **Conflicting evidence:** relevant findings differ; the disagreement and scope must be shown.

Do not make these categories look like universal study-quality scores. A study can measure an endpoint accurately while leaving a proposed mechanism untested.

## Claim-to-source rules
1. Every substantive research claim on screen must be linked to a source in the product or accompanied by an immediately visible source reference.
2. Source cards must use real bibliographic metadata and identifiers. Do not create plausible-looking paper titles, journal names, DOI strings, quotations, or effect sizes.
3. Distinguish abstract-only review from full-text inspection.
4. Numerical results require the actual value, units, group/comparator, time point, and the source passage/table. Do not animate a number that is not in the source.
5. If a claim is an inference made by Converis, label it as synthesis/inference and cite the underlying sources; do not attribute it to a paper as a direct quote.
6. Conflicts must be based on actual inspected sources. Compare methods and endpoints before suggesting explanations. Label any explanation as a possibility unless directly tested.
7. “No evidence found in the inspected set” is not the same as “no evidence exists.”
8. The number of retrieved or inspected sources must match actual run output. A cached/demo dataset must be disclosed as such.
9. Tool-execution visuals must be driven by a real trace or verified event log. Never fake a spinner, tool call, retrieval count, or completion event to imply a live Omega operation.
10. Cross-session memory is shown as real only when the app starts a new session and Omega retrieves the saved investigation state. If not implemented, mark it as planned or remove the claim.

## Required visible disclosure
“Converis supports biomedical literature research and evidence exploration. It is not medical advice. Results depend on the sources retrieved and may omit relevant literature. Verify claims against the original publications.”

## Animation metaphor policy
A dotted arrow may represent a proposed link. A solid arrow may represent a directly tested relationship only if the inspected study actually tested it and the source supports that visual encoding. Never use animated pathway flow, glowing particles, or a continuous arrow to imply causation unsupported by evidence.
