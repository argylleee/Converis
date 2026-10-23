# Remotion Implementation Guide

## 1. Inspect the repo first
Use the project's existing Remotion skill instructions and package versions. Ask the coding agent to inspect `package.json`, current Remotion entry point, and installed skill guidance before adding packages or changing configuration. Do not blindly replace the existing project setup.

## 2. Composition contract
- ID: `ConverisDemo`
- 1920×1080, 30 fps, 5,400 frames
- Total duration exactly 180 seconds
- One top-level composition with nine scenes matching `STORYBOARD.md`
- Narration audio is the timing master; animations are fitted to voiceover beats
- Captions derive from the final approved transcript, not from an early script draft

## 3. Integrate starter component
Copy `ConverisDemo.tsx` into the existing Remotion source directory. Register it from the project's existing root/entry pattern. The starter intentionally uses basic React and Remotion primitives; confirm import paths against the installed version and adapt to local conventions. Add actual assets under `public/assets/` and replace the placeholder scene panels with cropped screenshots or small UI reenactments grounded in the app.

## 4. Scene timing architecture
Use absolute scene frame ranges from `STORYBOARD.md`. Keep every scene within its assigned window; avoid chained relative durations that can accidentally push the export past 5,400 frames. The starter's scene list is a visual skeleton, not the finished video. Replace text placeholders and the source/memory/tool panels only after verification.

## 5. Audio and captions
- Record one clean voiceover track if possible; otherwise concatenate scene recordings in an audio editor and preserve the timeline.
- Use a separate music bed at low level. Duck music under narration and avoid dramatic “success” sounds when showing uncertainty.
- Use `captions.srt` as a rough initial timing map. Re-time to actual speech. Ensure speaker pauses and sentence breaks read naturally.
- For accessibility, include captions burned into the video and retain a separate SRT sidecar if the submission flow permits.

## 6. Rendering sequence
1. Render a 540-frame (18-second) preview for typography, source legibility, and transitions.
2. Render scenes 3, 4, 6, and 7 independently and fact-check all visible research content and runtime events.
3. Render a low-quality full-length draft to check total timing and audio sync.
4. Review at 100% size and on a laptop display; fix source text that is too small.
5. Export 1920×1080 at 30 fps using the project's documented render command.
6. Watch the final export end-to-end, with sound, before submission.

## 7. Motion system
- Easing: use calm ease-in-out; avoid overshoot/bounce on scientific content.
- Typical transition: 10–16 frames. Text entrance: 8–12 frames. Citation connection line: 12–20 frames.
- Avoid fast flashes, intense parallax, rapid zooms, and more than one animated focal point at a time.
- No unverified charts, invented percentages, fake loading progress, or decorative “AI thought” bubbles.
- Keep the final title/disclaimer card stable and readable.

## 8. Prompt for the coding agent

> Read `12_REMOTION_DEMO/README.md`, `SCRIPT_AND_TIMECODE.md`, `STORYBOARD.md`, `SCIENTIFIC_INTEGRITY.md`, and `FINAL_QC.md`. Inspect this repository and the currently installed Remotion skill/documentation before making changes. Implement the 180-second `ConverisDemo` composition using the existing stack and conventions. Keep the scene durations exactly 5,400 frames at 30 fps. Start with the supplied component skeleton, then replace placeholder panels with verified app screenshots and real trace data. Do not fabricate citations, paper results, Omega execution, or cross-session memory. If a capability is not implemented, label it as conceptual/planned or omit it. Return the exact files changed, render command, asset gaps, and any remaining integrity blockers.
