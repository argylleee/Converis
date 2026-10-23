# Screen Blueprints

## 1. Research workspace (default)
Header:
- Converis wordmark
- Small Omega runtime status (only if live connection verified)
- “Research support, not medical advice” badge/text

Main:
- Title: “Investigate a biological claim”
- Subtitle: “Trace what studies measured, what they proposed, and what remains unknown.”
- Question input, prefilled only with an example placeholder
- Optional filter: prioritize human studies
- Scope text: “Searches are limited to up to 10 inspected papers and are not exhaustive.”
- Primary action: “Start investigation”

Below/side:
- Recent investigation only if backed by actual stored records
- No fabricated example history

## 2. Running investigation
- Progress is stage-based, driven by actual events.
- Collapsible trace:
  1. Plan created
  2. Literature search called
  3. Records retrieved
  4. Papers selected/inspected
  5. Evidence extracted
  6. Claims checked against sources
  7. Conflicts/gaps assessed
  8. Memory saved
- If events are unavailable, show only real observable states and clearly explain trace limitations.

## 3. Results workspace
Top summary:
- Research question
- Search scope and date
- Source/provider
- Number of records found, selected, and actually inspected
- Coverage limitation

Sections:
- Summary answer (each substantive sentence cited)
- Mechanism gap report
- Evidence ledger
- Conflicting findings
- Limitations and next evidence needed

## 4. Source detail drawer
- Paper title, authors/year, stable identifiers
- Publication source link
- Study design/population when known
- Abstract/full-text access label
- Supporting passage and its location if actually retrieved
- “This source supports this claim because…” explanation
- Clear note when the support is inferred rather than directly stated

## 5. Fresh-session follow-up
- Empty/new session context, not the old transcript
- Prompt suggestion: “Continue the previous investigation and identify unresolved mechanism links.”
- Visible memory retrieval event
- List reused source IDs and unresolved gaps
- Re-search status if Omega decides new literature is needed

## 6. Failure and insufficient-evidence view
- Plain-language statement of what could not be established
- What was searched and inspected
- Which evidence was missing or inaccessible
- What additional evidence could change the conclusion
- Retry/refine query action
- Never substitute fabricated citations or unsupported conclusions
