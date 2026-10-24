# Converis — 3-Minute Demonstration Script & Prompt Cases
**Track 01: Longevity & Mechanism Discovery (Rejuve.bio)**  
**Builder & Presenter:** Aldrei Santua (Team Clarteon)  
**Target Duration:** 2 minutes 50 seconds (leaves a 10-second buffer under the 3:00 ceiling)  
**Tone:** Natural, conversational, personal, authoritative — spoken like a researcher who built the tool to solve a real frustration, not a scripted AI promo.

---

## 1. Curated Demo Prompt Cases

Use these verified prompt cases during your rehearsal and live recording. They are specifically chosen because Europe PMC returns real human trials that trigger clear **Mechanism Gaps** and **Omega NAL Subjective Truth Values**.

### Case 1 · The Primary Demo Star (Time-Restricted Eating & Insulin Signaling)
> **Prompt:**  
> *"In adults, what do human studies report about time-restricted eating and insulin sensitivity, and do the inspected studies directly test the proposed insulin-signaling mechanism?"*
> 
> - **Settings:** `Max studies: 6` (using the new stepper/slider), `Human studies: ON`.
> - **Why it works:** Clinical trials consistently report improvements in fasting insulin and HOMA-IR (clinical outcomes). But almost none of them performed muscle biopsies to measure IRS-1 or Akt phosphorylation in vivo. Converis immediately detects this unmeasured link and flags it as a **Mechanism Gap**, assigning Omega truth value `(stv 0.50 0.12)`.

### Case 2 · Cross-Session Memory Recall (Follow-Up Thread)
> **Prompt:**  
> *"Following up on the time-restricted eating audit, which mechanism links remain unresolved, and what human biopsy protocols could test them?"*
> 
> - **Action:** Click **Continue thread** on the previous audit.
> - **Why it works:** Demonstrates the native **SingularityNET Omega** runtime recalling prior investigation state from ChromaDB (`!(query-memory ...)`). It preserves the unresolved gap IDs and forks a sub-thread in the sidebar navigation without starting from scratch.

### Case 3 · The Classic Longevity Candidate (Metformin & AMPK)
> **Prompt:**  
> *"In older adults with type 2 diabetes, do human skeletal muscle biopsy studies directly measure AMPK phosphorylation after metformin treatment alongside glycemic control?"*
> 
> - **Why it works:** Preclinical mouse models claim Metformin acts via AMPK activation, but human clinical RCTs rarely confirm tissue-level AMPK phosphorylation in muscle. Converis contrasts the measured biomarker against the hypothetical molecular mechanism.

### Case 4 · The Longevity Precursor (Oral NMN & Mitochondrial Respiration)
> **Prompt:**  
> *"In middle-aged and older adults, does oral nicotinamide mononucleotide (NMN) supplementation increase intracellular NAD+ and directly test mitochondrial respiratory function?"*
> 
> - **Why it works:** Clinical trials verify that blood/plasma NAD+ metabolites increase, but direct cellular mitochondrial respiration in human tissue remains an unverified hypothesis.

---

## 2. 3-Minute Narrative Video Script

### [0:00 – 0:35] Act 1: The Problem & The Question
**Screen Action:**
- Open browser on `http://localhost:3005`. Show clean light/dark workbench.
- Click **New audit**.
- Show the granular **1–10 studies slider** (set to 6).
- Either click the voice dictation microphone button or paste Case 1 into the question box:
  > *"In adults, what do human studies report about time-restricted eating and insulin sensitivity, and do the inspected studies directly test the proposed insulin-signaling mechanism?"*
- Click **Run mechanism audit**.

**Spoken Narration (Natural & Conversational):**
> "Hi, I'm Aldrei Santua, sole builder of Team Clarteon.
> 
> In longevity science today, we have a silent crisis: researchers see a clinical biomarker improve—like blood glucose or cholesterol—and assume the author’s favorite molecular theory was proven. But 9 times out of 10, that mechanism was only tested in mice, or never directly measured in humans at all.
> 
> That's why I built **Converis**. It's not a generic summarizer. It's an editorial **Mechanism Gap Auditor** powered by SingularityNET's native Omega agent."

---

### [0:35 – 1:20] Act 2: Omega Execution & The Evidence Map
**Screen Action:**
- As results load, scroll briefly over the **Search Scope Ledger** and the **Inspected Studies**.
- Point the cursor to the interactive SVG **Evidence Map**.
- Hover over the nodes and the connecting curves.
- Click on the second step in the mechanism chain (the unmeasured step).

**Spoken Narration:**
> "Here's what just happened. Omega planned the query, called the Europe PMC API, retrieved real peer-reviewed abstracts, and prioritized human clinical trials.
> 
> Notice this interactive Evidence Map. On the left are the actual human trials retrieved. On the right is the proposed molecular cascade: Time-Restricted Eating, to cellular signaling, to glycemic uptake.
> 
> Look at the middle node—it's amber. The trials proved that fasting insulin dropped. But did they test Akt or IRS-1 phosphorylation in human tissue? No. 
> 
> Converis audited the text verbatim, verified that no biopsy was taken, and Omega assigned an exact Subjective Truth Value under Non-Axiomatic Logic: frequency 0.50, confidence 0.12. In plain English: unmeasured."

---

### [1:20 – 2:05] Act 3: Verification Drawer & Conflicting Evidence
**Screen Action:**
- Click on the **Studies** tab.
- Click on one of the study rows to slide open the **Study Inspection Drawer**.
- Highlight the verbatim quoted passage with its green *Verified against abstract* badge.
- Switch to the **Gaps & Conflicts** tab. Show the side-by-side study comparison table (different populations / interventions).

**Spoken Narration:**
> "Every single claim has an auditable paper trail. When I open this study inspection drawer, Converis doesn't hallucinate quotes—it runs a deterministic substring check against the source text. If a quote can't be grounded, it's flagged as unverified.
> 
> And when two studies disagree on an outcome, Converis doesn't force a fake consensus. Under Gaps and Conflicts, it compares their study populations, dosages, and follow-up times side by side, and tells you exactly what human trial protocol would be needed to resolve the dispute."

---

### [2:05 – 2:45] Act 4: Omega Long-Term Memory & Thread Forking
**Screen Action:**
- Click **Continue thread** in the top action bar (or click the **Omega Memory** tab first to show the ChromaDB timeline and tool I/O).
- Notice how in the sidebar, a new child thread forks right under the parent audit with a timestamp.
- Show the Omega memory recall trace `!(query-memory ...)`.

**Spoken Narration:**
> "Now, here is where SingularityNET Omega truly shines.
> 
> This isn't just an API call that disappears when you reload. Omega is running inside an official Docker container with real ChromaDB vector memory.
> 
> When I click 'Continue thread', Omega doesn't start from zero. It queries its episodic memory, recalls the exact unresolved gaps from our previous run, and forks a continued thread right in our workspace. You can trace every tool input and output in real time."

---

### [2:45 – 3:00] Act 5: The Takeaway & Close
**Screen Action:**
- Scroll down to the footer to show the **Regulatory Colophon** (`Track 01: Longevity & Discovery`, `SingularityNET Omega`, `Europe PMC`, `Team Clarteon`).
- Click the delete button to briefly demonstrate the custom confirmation modal (or click Cancel).

**Spoken Narration:**
> "Converis brings radical rigor back to longevity research. It doesn't give medical advice—it audits whether the biology was actually proven. 
> 
> All 29 tests pass, zero mocked components, and built entirely for Rejuve.bio's Track 01.
> 
> Thank you."

---

## 3. Speaker Delivery Tips for Aldrei

1. **Pacing is King:** Speak at an unhurried, natural speed. Do not rush through the words. The script is only ~390 words, which naturally takes ~2 minutes and 45 seconds.
2. **Confidence in Tone:** Speak with pride as the creator. Phrases like *"Here's what just happened"* and *"Look at the middle node"* sound like a real researcher showing their actual lab bench.
3. **Keep the Cursor Smooth:** When hovering over the Evidence Map or clicking the drawer, move your mouse intentionally so the judges can follow what you are talking about.
4. **Don't Apologize:** If a tool call takes 2 seconds, let it breathe—judges love seeing live, real-time tool execution over pre-baked fakes.
