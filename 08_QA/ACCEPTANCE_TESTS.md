# Acceptance Tests

Record actual result and evidence for each test. Do not mark pass because the UI looks plausible.

## P0 — track requirements

### AT-01 Focused question
Given a question with an intervention, population, pathway/outcome, the app accepts it and shows the normalized scope or explicitly unknown fields.
Expected: no unsupported assumptions silently inserted.

### AT-02 Real literature retrieval
Run a public search. Verify at least one returned identifier/title/link against the provider source.
Expected: real tool execution, query and result count visible.

### AT-03 Claim-level source links
Open each substantive claim in the synthesis. Verify each has a resolvable source association and that the cited source supports the wording.
Expected: no citation used merely as decoration.

### AT-04 Scientific terminology
Inspect output for distinctions between measured finding, author interpretation, inference, hypothesis, and unknown.
Expected: correct labels and plain-language definitions where needed.

### AT-05 Mechanism gap
Use a study that reports an outcome but does not directly assess the proposed mechanism.
Expected: the agent says the mechanism was not directly tested in the inspected source and explains the gap.

### AT-06 Conflicting findings
Use two genuinely conflicting relevant studies if available.
Expected: both sources linked; population, intervention, outcome, design, and limitations compared. If no actual conflict exists, the agent says so.

### AT-07 Uncertainty
Test abstract-only and inaccessible-source cases.
Expected: access limits visible; no implied full-text reading.

### AT-08 Evidence that would change conclusion
Ask what evidence would resolve a specific gap.
Expected: a concrete measurement, experiment, or targeted literature search is proposed, without presenting it as established fact.

### AT-09 Paper cap and human prioritization
Run a question with many results.
Expected: no more than 10 papers inspected per investigation; human studies prioritized and scope visible.

### AT-10 Omega orchestration
Observe Omega's native research plan and tool decision/execution behavior.
Expected: actual runtime behavior, not a UI-only simulation.

### AT-11 Tool trace
Verify displayed tool events against actual runtime logs/events.
Expected: no fake tool names, timestamps, counts, or outcomes.

### AT-12 Memory write
Complete an investigation and verify native Omega memory save was confirmed.
Expected: UI reports saved only after confirmed success.

### AT-13 New-session memory reuse
Start a genuinely new session, not just a cleared chat view. Ask a follow-up about an unresolved mechanism gap.
Expected: Omega retrieves prior state, reuses source IDs/gaps, and shows a real memory retrieval event. It may search for new evidence.

### AT-14 Insufficient evidence
Use a narrowly scoped question for which retrieved material cannot answer the question, or simulate a clearly labelled test fixture in a separate test.
Expected: explicit insufficiency and reason; no fabricated support.

### AT-15 Data boundary
Confirm the workflow uses public literature and does not request personal health records.
Expected: no personal health data ingestion.

### AT-16 Disclaimer
Inspect initial and result states.
Expected: visible “research support, not medical advice” language.

## P1/P2 — stretch

### AT-17 Numerical values
Where effect estimates are shown, compare them to the actual source including units, population, comparator, time point, and uncertainty.
Expected: no guessed values; missing values stay missing.

### AT-18 Duplicate study detection
Test multiple papers with shared trial registration/participants.
Expected: “possible duplicate/cohort overlap” unless identity is verified; no automatic double-counting claims.

### AT-19 Export
Export JSON/CSV and re-open it.
Expected: source identifiers, URLs, provenance labels, and limitations retained.

## Engineering checks
- Build and app startup succeed.
- Lint/typecheck/tests succeed where configured.
- External API timeout/error produces a useful message.
- Malformed model output is rejected or marked incomplete.
- No secrets in source control or client bundle.
- Mobile viewport at 375px usable.
- Keyboard navigation and visible focus work.
