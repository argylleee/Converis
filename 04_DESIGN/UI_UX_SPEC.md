# UI/UX Specification

## Design intent
A calm, high-trust scientific workbench: precise, editorial, restrained, and evidence-first. The UI should feel like a serious research instrument rather than a generic AI chat dashboard.

## Core principles
1. Evidence before prose: findings, source, study type, and limitations are scannable.
2. Provenance is always one action away.
3. Uncertainty is visible and specific, not hidden in a generic disclaimer.
4. Keep one dominant task: ask a question and inspect the evidence.
5. Use progressive disclosure for long abstracts and technical detail.
6. Do not use fake charts, confidence meters, or numeric “evidence scores” without a validated method.
7. Avoid decorative gradients, glowing orbs, excessive icons, and excessive motion.
8. Use clear status labels; never rely on color alone.
9. Every control must work and have a visible state.
10. Responsive design must preserve source access and study context.

## Information architecture
One primary workspace with four sections:
- **Research brief:** question, scope, search controls, run button, investigation status.
- **Evidence ledger:** paper rows/cards with design, population, intervention, outcome, result, source status.
- **Mechanism gap report:** linear chain of intervention → proposed mechanism → measured outcome, with evidence status per link.
- **Conflict & uncertainty:** comparison of relevant studies, limitations, missing evidence, and next-step searches.

Persistent elements:
- Header with product name and compact “Omega connected” status only when actually verified.
- Search scope / papers inspected count.
- Tool activity trace (collapsible).
- Visible “Research support, not medical advice” notice.

## Desktop layout
- Target canvas: 1440×900.
- Main content max width: 1280px.
- Header height around 64px.
- Left rail/sidebar around 220–240px only if it improves navigation; otherwise use top tabs to maximize research content.
- Main research content: 8-column evidence area + 4-column context/trace area, or a single wide column if table legibility suffers.
- Evidence ledger should not become a cramped dashboard grid. Use a readable table with expandable detail.
- Source detail should open in a side drawer on desktop, not navigate away from the investigation.

## Mobile layout
- Single-column flow.
- Collapse the tool trace and secondary metadata by default.
- Evidence rows become stacked cards.
- Source links remain visible and touch-friendly.
- Avoid horizontal scrolling for the primary evidence content.

## Visual system
Use CSS variables or the existing design token system. Suggested baseline tokens:
- Background: `#0B0D0E` (near-black)
- Surface: `#121617`
- Raised surface: `#191E1F`
- Border: `#2B3333`
- Primary text: `#F3F5F4`
- Secondary text: `#A8B2B0`
- Muted text: `#77827F`
- Accent teal: `#48D7B0`
- Accent amber: `#E7B45B`
- Error: `#F07878`
- Focus: high-contrast visible outline

Do not use color as the sole signal. Pair colors with text labels and/or icons.

Typography:
- Use the existing project fonts if good; otherwise use a clean sans-serif such as Inter or system UI.
- Body text 14–16px, line-height 1.45–1.65.
- Main title 28–36px desktop, 24–28px mobile.
- Metadata 12–13px but never below comfortable readability.
- Avoid all-caps labels for long text.

Spacing:
- 4px base rhythm; common gaps 8, 12, 16, 24, 32.
- Cards use consistent 12–16px padding.
- Keep lines short enough for scientific reading.
- Use subtle borders and minimal shadows.

## Components
1. **ResearchQuestionForm**
   - Question input (required)
   - Optional human-study preference toggle/filter
   - Search scope note: “Up to 10 papers; coverage is not exhaustive”
   - Submit disabled until valid
2. **InvestigationStatus**
   - Current stage: planning, searching, retrieving, extracting, comparing, synthesizing, saving memory, complete, partial, failed
   - Only reflect real state from the runtime
3. **ToolExecutionTrace**
   - Tool name, purpose, timestamp if available, status, concise output summary, count of records
   - No fake steps or fabricated tool results
4. **EvidenceSummary**
   - Short answer with explicit scope and caveat
   - Claim-level citations adjacent to claims
5. **EvidenceLedger**
   - Title, year, source ID, study design, population, intervention/comparator, outcome, result, limitation, access level
   - Sort/filter only when implemented
6. **ClaimCitation**
   - Source title and stable ID
   - Canonical link
   - Supporting passage/section if available
   - Provenance label: full-text-supported, abstract-supported, metadata-only, unverified
7. **MechanismChain**
   - Simple horizontal chain on wide screens, vertical on narrow screens
   - Each edge has one status label: directly tested, indirectly supported, hypothesized, unresolved, contradicted, not assessed
   - Click opens explanation and sources
8. **ConflictComparison**
   - Side-by-side study details and differences
   - Explicitly say “No clear conflict identified in inspected papers” when applicable
9. **EvidenceGapPanel**
   - What is unknown
   - Why the inspected sources do not resolve it
   - What study measurement or search would help
10. **MemoryStatus**
   - Show “Saved to Omega memory” only after a confirmed success response
   - In new session, show retrieved memory summary and source IDs
11. **Disclaimer**
   - Persistent, readable copy in footer and near the synthesized result

## Interaction details
- Clicking a citation opens a source drawer or external source in a new tab.
- “Show supporting passage” expands only if a passage was actually retrieved.
- “New investigation” resets local UI state but does not delete persistent memory.
- “Continue previous investigation” must query native Omega memory.
- “Export evidence” only appears if export works.
- Search errors offer retry and preserve the question.
- Partial results explain what failed and what is still trustworthy.
- Confirm before destructive clearing of local investigation state.

## Accessibility
- Semantic headings and landmarks.
- Keyboard-operable form, tabs, drawers, links, and buttons.
- Visible focus rings.
- Adequate contrast.
- Labels for form fields; no placeholder-only labels.
- Status changes announced accessibly where feasible.
- Reduced-motion support.
- Text labels accompany status colors.

## Required states
- Initial empty state with sample research-question suggestion.
- Validating question.
- Live tool execution.
- Results with evidence.
- Partial results / abstract-only.
- No relevant results.
- Tool/API failure.
- Source inaccessible.
- Memory save failure.
- Memory retrieved in new session.
- Insufficient evidence.
- Conflicting findings.
- No clear conflict.
- Export success/failure if implemented.

## Visual QA checklist
- [ ] A reviewer can identify the research question and scope within 3 seconds.
- [ ] Claim-to-source links are obvious.
- [ ] Evidence status labels are readable and not color-only.
- [ ] The mechanism chain does not imply causal proof where none exists.
- [ ] No fabricated numerical chart or confidence score.
- [ ] Empty, error, and partial states are designed.
- [ ] At 375px mobile width, source access and primary actions remain usable.
- [ ] Keyboard focus is visible.
- [ ] Disclaimer is visible without hunting through settings.
