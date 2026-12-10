// Minimalist, modern Rejuve.bio-aligned flagship prototype for Converis
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

const DATA = {
  id: 'inv_6d79a04e',
  question: 'In adults, what do human studies report about time-restricted eating and insulin sensitivity, and do the inspected studies directly test the proposed insulin-signaling mechanism?',
  leadVerdict: 'Modest insulin gains.',
  gapVerdict: 'Mechanism unmeasured.',
  summary: 'Across 6 inspected human clinical trials, time-restricted eating consistently improved fasting insulin sensitivity. However, not a single human study measured the proposed intracellular signaling cascade (IRS-1, PI3K, AKT, mTOR phosphorylation) in tissue.',
  steps: [
    { num: '01', title: 'Time-Restricted Eating', detail: '16/8 and early TRE feeding protocols', status: 'tested', badge: 'Directly measured' },
    { num: '02', title: 'Nutrient Sensing', detail: 'AMPK phosphorylation and circadian synchrony', status: 'gap', badge: 'Hypothesized gap' },
    { num: '03', title: 'Insulin Cascade', detail: 'IRS-1, PI3K, AKT pathway activation in muscle', status: 'gap', badge: 'Hypothesized gap' },
    { num: '04', title: 'Systemic Sensitivity', detail: 'Clinical surrogate reduction in HOMA-IR', status: 'tested', badge: 'Directly measured' }
  ],
  papers: [
    { id: 'PMID 41351878', title: 'Effects of Time-Restricted Eating on Glucose Metabolism & Lipid Profile in Adults: Systematic Review & Meta-Analysis', type: 'Meta-Analysis · 23 RCTs (n=1,280)', finding: 'HOMA-IR SMD −0.16 (95% CI −0.29 to −0.02)', status: 'Human clinical' },
    { id: 'PMID 41941962', title: 'Cardiometabolic Effects of Early Time-Restricted Eating in Adults with Obesity: Secondary Trial Analysis', type: 'Secondary Analysis of RCT', finding: 'HOMA-IR −2.96 ± 1.46 (p = 0.04)', status: 'Human clinical' }
  ],
  assayNeed: 'Paired human skeletal muscle or subcutaneous adipose biopsies with Western blot or phospho-proteomics of IRS-1 (Ser/Tyr), AKT, and AMPK before and after TRE intervention.'
};

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Converis — Rejuve.bio Mechanism Auditor</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<style>
:root {
  --bg: #0A0D12;
  --surface: #10151E;
  --surface-raised: #161D2A;
  --border: #1E2638;
  --cyan: #00F0FF;
  --teal: #05D5A4;
  --amber: #FFB340;
  --text: #F1F5F9;
  --text-secondary: #94A3B8;
  --text-muted: #64748B;
  --font-sans: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
  --font-mono: 'JetBrains Mono', monospace;
}

* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  background-color: var(--bg);
  color: var(--text);
  font-family: var(--font-sans);
  min-height: 100vh;
  -webkit-font-smoothing: antialiased;
}

a { color: inherit; text-decoration: none; }

header {
  border-bottom: 1px solid var(--border);
  background-color: var(--bg);
}

.header-inner {
  max-width: 1140px;
  margin: 0 auto;
  padding: 16px 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.brand-lockup {
  display: flex;
  align-items: center;
  gap: 12px;
}

.brand-icon {
  width: 28px;
  height: 28px;
  border-radius: 6px;
  background-color: var(--surface-raised);
  border: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: center;
}

.brand-name {
  font-size: 18px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--text);
}

.brand-badge {
  font-size: 11px;
  font-weight: 600;
  color: var(--cyan);
  background-color: rgba(0, 240, 255, 0.08);
  border: 1px solid rgba(0, 240, 255, 0.2);
  padding: 2px 8px;
  border-radius: 4px;
  margin-left: 4px;
}

.header-status {
  display: flex;
  align-items: center;
  gap: 16px;
  font-size: 13px;
  color: var(--text-secondary);
}

.omega-status-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 4px 10px;
  border-radius: 4px;
  background-color: var(--surface);
  border: 1px solid var(--border);
  font-family: var(--font-mono);
  font-size: 11px;
}

.pulse-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background-color: var(--teal);
}

main {
  max-width: 1140px;
  margin: 0 auto;
  padding: 40px 24px 72px;
  display: flex;
  flex-direction: column;
  gap: 32px;
}

.hero-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.hero-tag {
  font-size: 12px;
  font-weight: 600;
  color: var(--cyan);
  font-family: var(--font-mono);
}

.hero-title {
  font-size: 28px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--text);
  line-height: 1.25;
}

.hero-title span {
  color: var(--cyan);
}

.hero-sub {
  font-size: 15px;
  line-height: 1.5;
  color: var(--text-secondary);
  max-width: 720px;
}

.prompt-card {
  background-color: var(--surface);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 20px 24px;
}

.prompt-input-row {
  display: flex;
  gap: 12px;
  align-items: center;
}

.prompt-input {
  flex: 1;
  background-color: transparent;
  border: none;
  outline: none;
  font-family: var(--font-sans);
  font-size: 15px;
  font-weight: 500;
  color: var(--text);
  line-height: 1.5;
}

.btn-audit {
  background-color: var(--cyan);
  color: #03141D;
  font-weight: 700;
  font-size: 13px;
  padding: 10px 20px;
  border-radius: 6px;
  border: none;
  cursor: pointer;
  white-space: nowrap;
}

.prompt-footer {
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
}

.sample-pills {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.sample-tag {
  font-size: 12px;
  color: var(--text-muted);
}

.pill-btn {
  background-color: var(--surface-raised);
  border: 1px solid var(--border);
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 500;
  padding: 4px 10px;
  border-radius: 4px;
  cursor: pointer;
}

.pill-btn:hover {
  border-color: var(--cyan);
  color: var(--text);
}

.verdict-hero {
  background-color: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 28px 32px;
}

.verdict-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}

.verdict-kpi-badge {
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  border-radius: 4px;
  background-color: rgba(255, 179, 64, 0.1);
  border: 1px solid rgba(255, 179, 64, 0.3);
  font-size: 11px;
  font-weight: 600;
  color: var(--amber);
  font-family: var(--font-mono);
}

.verdict-headline {
  font-size: 24px;
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.3;
  color: var(--text);
}

.verdict-headline em {
  font-style: normal;
  color: var(--amber);
}

.verdict-summary {
  font-size: 15px;
  line-height: 1.6;
  color: var(--text-secondary);
  max-width: 840px;
}

.pathway-section {
  margin-top: 28px;
  padding-top: 24px;
  border-top: 1px solid var(--border);
}

.section-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--cyan);
  margin-bottom: 14px;
}

.pathway-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
}

.step-card {
  background-color: var(--surface-raised);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 14px;
}

.step-card.tested {
  border-left: 3px solid var(--teal);
}

.step-card.gap {
  border-left: 3px solid var(--amber);
}

.step-num {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--text-muted);
}

.step-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--text);
  margin-top: 2px;
}

.step-detail {
  font-size: 12px;
  color: var(--text-secondary);
  line-height: 1.45;
}

.status-tag {
  font-size: 11px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
}

.status-tag.tested { color: var(--teal); }
.status-tag.gap { color: var(--amber); }

.assay-card {
  margin-top: 20px;
  background-color: var(--surface-raised);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 16px 20px;
  font-size: 13px;
  color: var(--text-secondary);
  line-height: 1.5;
}

.assay-card strong {
  color: var(--amber);
}

.deep-dive-section {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.nav-pills {
  display: flex;
  gap: 6px;
  border-bottom: 1px solid var(--border);
  padding-bottom: 10px;
}

.nav-pill {
  background-color: transparent;
  border: none;
  font-family: var(--font-sans);
  font-size: 13px;
  font-weight: 600;
  color: var(--text-secondary);
  padding: 6px 14px;
  border-radius: 4px;
  cursor: pointer;
}

.nav-pill.active {
  color: var(--text);
  background-color: var(--surface);
}

.evidence-table {
  width: 100%;
  border-collapse: collapse;
  background-color: var(--surface);
  border: 1px solid var(--border);
  border-radius: 8px;
  overflow: hidden;
}

.evidence-table th {
  text-align: left;
  font-size: 11px;
  font-family: var(--font-mono);
  color: var(--text-muted);
  padding: 12px 18px;
  border-bottom: 1px solid var(--border);
  background-color: var(--surface-raised);
}

.evidence-table td {
  padding: 14px 18px;
  border-bottom: 1px solid var(--border);
  font-size: 13px;
  vertical-align: middle;
}

.evidence-table tr:last-child td {
  border-bottom: none;
}

.paper-pmid {
  font-family: var(--font-mono);
  font-weight: 600;
  color: var(--cyan);
}

.paper-title {
  color: var(--text);
  font-weight: 600;
  margin-bottom: 2px;
}

.paper-sub {
  font-size: 12px;
  color: var(--text-muted);
}

.paper-stat {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--text-secondary);
}

footer {
  border-top: 1px solid var(--border);
  padding: 20px 0;
  margin-top: 32px;
  font-size: 12px;
  color: var(--text-muted);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

@media (max-width: 820px) {
  .pathway-grid { grid-template-columns: 1fr; }
  .prompt-input-row { flex-direction: column; align-items: stretch; }
  .btn-audit { width: 100%; text-align: center; }
}
</style>
</head>
<body>

<header>
  <div class="header-inner">
    <div class="brand-lockup">
      <div class="brand-icon">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
          <path d="M4 6L14 12L4 18" stroke="#00F0FF" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
          <line x1="14" y1="12" x2="18" y2="12" stroke="#00F0FF" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="2 3"/>
          <circle cx="21" cy="12" r="2" stroke="#FFB340" stroke-width="2"/>
        </svg>
      </div>
      <span class="brand-name">Converis</span>
      <span class="brand-badge">rejuve.bio</span>
    </div>

    <div class="header-status">
      <div class="omega-status-pill">
        <span class="pulse-dot"></span>
        <span>Omega v0.1.20 connected</span>
      </div>
      <span>Mechanism gap auditor</span>
    </div>
  </div>
</header>

<main>
  <section class="hero-section">
    <div class="hero-tag">Longevity &amp; pathway intelligence</div>
    <h1 class="hero-title">Audit biological mechanisms. <span>Find the unmeasured link.</span></h1>
    <p class="hero-sub">
      Verify whether clinical trials directly tested the intracellular mechanism or merely observed downstream surrogate biomarkers.
    </p>
  </section>

  <section class="prompt-card">
    <div class="prompt-input-row">
      <input type="text" class="prompt-input" value="${DATA.question}" />
      <button class="btn-audit">Run audit</button>
    </div>
    <div class="prompt-footer">
      <div class="sample-pills">
        <span class="sample-tag">Examples:</span>
        <button class="pill-btn">TRE &amp; insulin</button>
        <button class="pill-btn">Metformin &amp; AMPK</button>
        <button class="pill-btn">NMN &amp; NAD+</button>
        <button class="pill-btn">Spermidine &amp; autophagy</button>
      </div>
      <span style="font-size:12px; font-family:var(--font-mono); color:var(--text-muted);">
        Up to 10 clinical studies · Europe PMC
      </span>
    </div>
  </section>

  <section class="verdict-hero">
    <div class="verdict-header">
      <div>
        <div style="font-family:var(--font-mono); font-size:11px; color:var(--cyan); margin-bottom:4px;">
          Audited investigation · ${DATA.id}
        </div>
        <h2 class="verdict-headline">${DATA.leadVerdict} <em>${DATA.gapVerdict}</em></h2>
      </div>
      <div class="verdict-kpi-badge">
        <span>2 untested mechanism gaps</span>
      </div>
    </div>

    <p class="verdict-summary">${DATA.summary}</p>

    <div class="pathway-section">
      <div class="section-label">Signaling cascade audit</div>
      <div class="pathway-grid">
        ${DATA.steps.map((st) => `
          <div class="step-card ${st.status}">
            <div>
              <span class="step-num">Step ${st.num}</span>
              <h3 class="step-title">${st.title}</h3>
              <p class="step-detail" style="margin-top:6px;">${st.detail}</p>
            </div>
            <div>
              <span class="status-tag ${st.status}">
                ${st.badge}
              </span>
            </div>
          </div>
        `).join('')}
      </div>
    </div>

    <div class="assay-card">
      <strong>Missing assay to resolve the gap:</strong> ${DATA.assayNeed}
    </div>
  </section>

  <section class="deep-dive-section">
    <div class="nav-pills">
      <button class="nav-pill active">Inspected human studies (6)</button>
      <button class="nav-pill">Omega truth values (stv)</button>
      <button class="nav-pill">Study conflicts (0)</button>
      <button class="nav-pill">MeTTa trace</button>
    </div>

    <table class="evidence-table">
      <thead>
        <tr>
          <th style="width:140px;">Source</th>
          <th>Study design &amp; outcome</th>
          <th style="width:260px;">Reported measurement</th>
          <th style="width:100px;">Action</th>
        </tr>
      </thead>
      <tbody>
        ${DATA.papers.map(p => `
          <tr>
            <td>
              <div class="paper-pmid">${p.id}</div>
              <div style="font-size:11px; color:var(--teal); font-family:var(--font-mono); margin-top:2px;">${p.status}</div>
            </td>
            <td>
              <div class="paper-title">${p.title}</div>
              <div class="paper-sub">${p.type}</div>
            </td>
            <td>
              <div class="paper-stat">${p.finding}</div>
            </td>
            <td>
              <a href="#" style="font-size:12px; color:var(--cyan); font-weight:600;">Inspect</a>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  </section>

  <footer>
    <div>Converis · In collaboration with Rejuve.bio and SingularityNET Omega</div>
    <div style="font-family:var(--font-mono);">Research exploration only · Not medical advice</div>
  </footer>
</main>

</body>
</html>`;

writeFileSync(join(here, 'rejuve-bio-flagship.html'), html);
console.log('wrote rejuve-bio-flagship.html clean');
