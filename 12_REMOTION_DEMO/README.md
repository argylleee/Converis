# Converis — Remotion Demo Package

**Deliverable:** exactly 180 seconds (3:00), 16:9, 1920×1080, 30 fps, research-story format, voiceover + concise on-screen text.

## What this is
A production-oriented motion package for explaining the research problem, showing Converis' evidence reasoning, and returning to the actual product. It includes the timed narration, scene plan, motion system, caption file, asset list, implementation steps, and a Remotion React starter composition.

## Before rendering
1. Read `SCRIPT_AND_TIMECODE.md`, `STORYBOARD.md`, and `SCIENTIFIC_INTEGRITY.md`.
2. Confirm the running app can demonstrate each capability you intend to show.
3. Replace `public/assets/` placeholders with screen captures and assets created from the real build. Do not stage a fake Omega trace or simulated persistent-memory retrieval as if it were real.
4. Edit `captions.srt` to match the final recorded narration exactly. SRT is a timing draft, not a substitute for final caption QC.
5. Install Remotion in the app repository according to the version used by the project's existing Remotion skill/workflow. Check that skill's current instructions before running commands or importing APIs; this kit deliberately does not assume a specific installed version.
6. Copy `ConverisDemo.tsx` into the Remotion project's composition source, wire it into the project's entry point, and update paths to your actual assets.
7. Render a low-resolution preview, check all text at presentation size, then render 1080p.

## Suggested directory layout in the app repo

```text
remotion/
  Root.tsx
  ConverisDemo.tsx
public/
  assets/
    logo-mark.svg
    pathway-illustration.svg
    product-research-screen.png
    source-detail-screen.png
    conflict-screen.png
    memory-new-session-screen.png
    evidence-gap-screen.png
    closing-screen.png
    voiceover.wav
    music-bed.wav
```

These asset names are a checklist, not claims that files already exist. Use actual screenshots from the implemented app. If a screen is not implemented, replace that beat with a clearly labelled concept illustration or remove the capability from narration.

## Timing and export
- Composition: `ConverisDemo`
- Duration: 5,400 frames at 30 fps = 180 seconds
- Canvas: 1920×1080
- Safe margins: 96 px left/right, 72 px top/bottom
- Keep key text visible for at least 2 seconds; avoid dense paragraphs.
- Narration is the primary timing spine. Transitions should not obscure citations or evidence-status labels.
- Sound design should be restrained: subtle paper/soft UI sounds only when a real action is shown; no dramatic confirmation sound for uncertain results.

## Required review
Run the checklist in `FINAL_QC.md`. Do not call the video “final” until the product behavior, citations, memory, and Omega tool events have been verified in the actual build.
