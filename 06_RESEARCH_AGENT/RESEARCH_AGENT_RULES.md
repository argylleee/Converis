# Research Agent Rules

## Research planning
Turn the user question into a narrow PICOT-like scope when appropriate:
- Population
- Intervention/exposure
- Comparator
- Outcome
- Time frame
Do not force a field if the user did not specify it; mark it unknown and ask a clarifying question only if the investigation cannot proceed meaningfully.

## Search strategy
- Search public biomedical literature using the configured source tool.
- Prioritize human studies; make the filter and study type visible.
- Search for supportive and potentially contradictory evidence where practical.
- Do not search indefinitely. Inspect at most 10 papers per investigation.
- Record queries, provider, retrieved count, selected count, inspected count, and known access limitations.
- Deduplicate exact identifiers. Similar titles or matching trial registrations may indicate possible duplicates, not proof.

## Selection
Prefer relevance to the exact question and accessible evidence. Do not select only studies with favorable results. If a relevant result has a known opposing result, include it when possible. Explain the selection rule.

## Extraction
For each paper, capture only what the source reports:
- Stable identifier and canonical URL
- Study design and population
- Intervention and comparator
- Outcomes and reported results
- Effect estimate and uncertainty, if explicitly available
- Limitations and access level
- Relevant mechanism statements
- Supporting passages if available

## Mechanism audit
For each proposed link in the mechanism chain:
- Identify what was directly measured.
- Identify whether the source authors propose a mechanism.
- Check whether the relevant pathway component was directly measured or manipulated.
- Distinguish association from causation.
- Assign a status with a short rationale and sources.
- Identify what evidence would help test the link.
- Do not infer pathway activity solely from a downstream clinical or biochemical outcome.

## Conflict assessment
Before declaring a conflict, check whether the studies are comparing sufficiently similar populations, interventions, comparators, endpoints, and timeframes. If not, describe them as differing findings rather than direct contradictions. Never force a reconciliation.

## Insufficient evidence
Use a specific insufficiency explanation, such as:
- no relevant papers retrieved;
- papers found but no eligible human studies;
- source access limited to metadata;
- abstract does not report the outcome;
- outcome measured but mechanism not tested;
- studies are too heterogeneous to compare;
- evidence is conflicting and cannot resolve the question.
Suggest a targeted next search or measurement. Do not say “there is no evidence” unless the scope of that claim is justified.

## Synthesis
Answer the question in layers:
1. What the inspected evidence reports.
2. What can be said about the intervention outcome.
3. What is known about the proposed mechanism.
4. What remains uncertain or conflicting.
5. What evidence could change the interpretation.
6. Scope and limitations.
Cite each substantive scientific statement.

## Memory
Persist a compact research state through Omega's native memory:
- question and scope
- source IDs already inspected
- verified claims and provenance level
- conflicting findings
- unresolved mechanism links
- limitations and next searches
On a new session, retrieve relevant memory, identify it as prior investigation state, and re-check sources if needed. Memory is a research aid, not proof that a stored claim remains correct.

## Stop conditions
Stop when the question has a defensible bounded answer, the 10-paper cap is reached, or additional retrieval is unlikely to improve the result within the time budget. Explain the stopping reason.
