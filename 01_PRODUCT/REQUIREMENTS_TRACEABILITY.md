# Requirements Traceability Matrix

Source of requirements: user-provided Rejuve.bio / AI Omega Lisbon buildathon screenshots and text.

| ID | Requirement | Implementation evidence | Acceptance test |
|---|---|---|---|
| R1 | Focused biomedical question | Research brief form and scope summary | AT-01 |
| R2 | Search and explain intervention evidence | Live public literature search + synthesis | AT-02 |
| R3 | Source links for every substantive claim | Claim-to-source association and source drawer | AT-03 |
| R4 | Accurate scientific terminology | Controlled evidence-status labels and prompt rules | AT-04 |
| R5 | Distinguish measured findings from hypotheses | Mechanism Gap Auditor | AT-05 |
| R6 | Conflicting findings handled explicitly | Study comparison section; do not invent conflict | AT-06 |
| R7 | Missing information and uncertainty explicit | Unknown states, retrieval limits, confidence caveats | AT-07 |
| R8 | Explain what evidence would change conclusion | Gap report with targeted next evidence/search | AT-08 |
| R9 | Up to 10 papers; prioritize human studies | Explicit selection cap and study-type preference | AT-09 |
| R10 | Omega agent loop | Native plan/tool/observe/reason/continue behavior | AT-10 |
| R11 | Tool execution visible | Real execution trace with tool, status, result count | AT-11 |
| R12 | Persistent memory | Native Omega memory write/read | AT-12 |
| R13 | New-session follow-up and memory reuse | New session recovers prior investigation | AT-13 |
| R14 | Insufficient evidence demo | Weak/empty retrieval or unsupported mechanism test | AT-14 |
| R15 | Public/synthetic/authorized data only | Public scientific sources; no health-data upload | AT-15 |
| R16 | Not medical advice | Persistent visible disclaimer | AT-16 |
| R17 | Numerical effects and uncertainty (stretch) | Optional only if source explicitly reports values | AT-17 |
| R18 | Identify papers reporting same study (stretch) | Possible duplicate flag by identifiers/trial IDs | AT-18 |
| R19 | Export evidence trail (stretch) | JSON/CSV export | AT-19 |

## Hard acceptance gate
Do not call the build complete unless R1–R16 pass. R17–R19 are optional stretch items.

## Compliance note
A mock trace, hard-coded memory, fixture-only results, or static citations do not satisfy the corresponding runtime requirement. If fixtures are used for UI development, label them as sample data and separately demonstrate the real path.
