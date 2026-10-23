# Storyboard — 180 seconds / 9 scenes

## Art direction
Editorial scientific documentary meets a calm research interface. Dark ink/navy canvas, warm off-white type, restrained teal for navigational focus, amber for uncertainty, and muted coral only for disagreement. Avoid neon DNA stock art, glowing brains, decorative dashboards, and generic AI sparkles. Visuals should explain evidence relationships rather than imply biological certainty.

| Scene | Time / frames @30fps | Visual progression | Transition | Real-product requirement |
|---|---|---|---|---|
| 1. The gap | 00:00–00:12 / 0–359 | One outcome card appears; a dotted arrow reaches a proposed mechanism card. The arrow pauses before connecting. Labels “measured” and “proposed” separate the two. | Slow reveal; cut on “not the same claim.” | Conceptual illustration only; clearly explanatory, not a real biological pathway. |
| 2. Focus the question | 00:12–00:28 / 360–839 | Research question types into a clean prompt panel. Key phrase highlights: “what was measured?” and “what mechanism was tested?” | Mask reveal into UI. | Use the actual question submitted to the app, or mark it “illustrative question.” |
| 3. Search and decision loop | 00:28–00:46 / 840–1379 | Query → search tool → records → inspect sources. A restrained timeline lists real events. | Sequential step reveal. | Use a real Omega trace/log and actual literature tool results. If unavailable, show a neutral “workflow concept” without claiming execution. |
| 4. Source-backed finding | 00:46–01:08 / 1380–2039 | Source card and claim card sit side by side; source ID, title, date, study type, and abstract/full-text access label are legible. Evidence status appears after source. | Card slide with citation line connecting claim to source. | Every displayed claim must match the source and be clickable in product if possible. Never invent source metadata. |
| 5. Mechanism audit | 01:08–01:30 / 2040–2699 | Three-node chain: intervention → mechanism → outcome. Each edge receives a distinct status; unresolved edge remains dotted. | Camera/pan along chain; statuses fade in one by one. | Use the real product’s status labels and actual investigated question. If chain is conceptual, label “illustrative mechanism map.” |
| 6. Conflicting findings | 01:30–01:52 / 2700–3359 | Two study cards align in a comparison grid: population, intervention, endpoint, timing, design. The differing fields are outlined; a hypothesis chip reads “possible explanation — not established.” | Split-screen, then comparison fields highlight. | Use genuinely conflicting findings from inspected sources. If none were found, say “no clear conflict identified” and do not fabricate one. |
| 7. Memory across sessions | 01:52–02:10 / 3360–3899 | Session A closes. Session B opens with a follow-up question and a compact “prior investigation retrieved” panel showing source IDs and open gaps. | Clean page turn / crossfade. | Only show actual new-session retrieval event and memory fields. Otherwise replace with a labelled planned-flow card or omit this scene’s claim. |
| 8. Evidence gap | 02:10–02:32 / 3900–4559 | Empty space is intentional: one unresolved link, a list of missing evidence types, and a next-search suggestion. No invented numeric confidence gauge. | Quiet pause; reveal missing-evidence items. | Base gap on the inspected sources. Do not manufacture missingness from a fake source set. |
| 9. Evidence trail / close | 02:32–03:00 / 4560–5399 | Zoom out to claim/source/context/status/gap; close on Converis wordmark and disclaimer. | Slow settle; hold final card for at least 3 seconds. | Scope count, source list, and disclaimer must reflect actual app. Do not imply exhaustive coverage. |

## Screen composition rules
- Keep one primary idea per shot. Use a 12-column grid, 96 px horizontal safe margin, and 72 px vertical safe margin at 1920×1080.
- Main title: 64–76 px; section title: 44–52 px; body: 28–34 px; source metadata: no smaller than 20–22 px in the final render.
- Source titles may wrap to 2 lines; never crop author, year, DOI/PMID, or access-type labels.
- Status must be written as text, not conveyed by color alone.
- Use a reduced-motion fallback: dissolve/cut instead of pans or scaling.
