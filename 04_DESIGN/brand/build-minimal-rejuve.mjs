// Rigorous tasteskill v2 app screen prototype: True-black flat style (Inter, 0 gradients, 0 glow, 0 emoji, real logo)
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

const DATA = {
  id: 'inv_6d79a04e',
  question: 'In adults, what do human studies report about time-restricted eating and insulin sensitivity, and do the inspected studies directly test the proposed insulin-signaling mechanism?',
  lead: 'Modest insulin gains.',
  gap: 'Mechanism unmeasured.',
  summary: 'Across 6 inspected human clinical trials from Europe PMC, time-restricted eating produced measurable reductions in fasting insulin and HOMA-IR. None of the studies assayed intracellular signaling (IRS-1, PI3K, AKT, mTOR phosphorylation). The proposed causal mechanism remains unmeasured.',
  nodes: [
    { name: 'Time-restricted eating', role: 'Intervention', status: 'tested', label: 'Directly measured' },
    { name: 'Circadian and nutrient sensing', role: 'Signaling node', status: 'gap', label: 'Hypothesized gap' },
    { name: 'IRS-1 / AKT / mTOR cascade', role: 'Signaling node', status: 'gap', label: 'Hypothesized gap' },
    { name: 'Systemic insulin sensitivity', role: 'Clinical outcome', status: 'tested', label: 'Directly measured' }
  ],
  papers: [
    { id: 'PMID 41351878', title: 'Effects of Time-Restricted Eating on Glucose Metabolism in Adults: Meta-Analysis', design: 'Systematic review & meta-analysis (23 RCTs, n = 1,280)', finding: 'HOMA-IR SMD −0.16 (95% CI −0.29 to −0.02)', status: 'Human clinical' },
    { id: 'PMID 41941962', title: 'Cardiometabolic Effects of Early Time-Restricted Eating in Adults with Obesity', design: 'Secondary analysis of randomized controlled trial', finding: 'HOMA-IR −2.96 ± 1.46 (p = 0.04)', status: 'Human clinical' }
  ],
  assayNeed: 'Paired human skeletal muscle biopsies with Western blot analysis of phospho-IRS-1 (Tyr612) and phospho-AKT (Ser473) before and after feeding window.'
};

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Converis — Mechanism Gap Auditor</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<style>
:root {
  --ground: #000000;
  --surface: #111111;
  --raised: #1C1C1C;
  --border: #1F1F1F;
  --rule: #181818;
  --text: #FFFFFF;
  --muted: #B4B4B4;
  --faint: #949494;
  --accent: #48D7B0;
  --warning: #E5A93B;
  --pill-pos-bg: #11261F;
  --pill-pos-ink: #48D7B0;
  --pill-warn-bg: #2B2111;
  --pill-warn-ink: #E5A93B;
  --font-sans: 'Inter', system-ui, -apple-system, sans-serif;
}

* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  background-color: var(--ground);
  color: var(--text);
  font-family: var(--font-sans);
  font-size: 14px;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}

a { color: inherit; text-decoration: none; }
button { font-family: inherit; }

/* Top Header Bar */
header {
  border-bottom: 1px solid var(--border);
  background-color: var(--ground);
}

.header-inner {
  max-width: 1120px;
  margin: 0 auto;
  padding: 12px 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
}

.brand svg {
  display: block;
}

.brand-title {
  font-size: 15px;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--text);
}

.brand-partner {
  font-size: 12px;
  color: var(--faint);
  border-left: 1px solid var(--border);
  padding-left: 10px;
  margin-left: 4px;
}

.header-meta {
  display: flex;
  align-items: center;
  gap: 16px;
  font-size: 12px;
  color: var(--muted);
}

.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background-color: var(--accent);
  display: inline-block;
  margin-right: 6px;
  vertical-align: 1px;
}

/* Main Layout Column */
main {
  max-width: 1120px;
  margin: 0 auto;
  padding: 32px 20px 64px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

/* Page Intro & Question Bar */
.query-box {
  background-color: var(--surface);
  border-radius: 8px;
  padding: 20px;
}

.query-label {
  font-size: 12px;
  color: var(--muted);
  margin-bottom: 8px;
}

.query-row {
  display: flex;
  gap: 12px;
  align-items: center;
}

.query-input {
  flex: 1;
  background-color: var(--ground);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 10px 14px;
  color: var(--text);
  font-size: 14px;
  outline: none;
}

.query-input:focus {
  border-color: #383838;
}

.btn-primary {
  background-color: #FFFFFF;
  color: #000000;
  border: none;
  border-radius: 6px;
  padding: 10px 18px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.btn-primary:hover {
  background-color: #EEEEEE;
}

.preset-row {
  margin-top: 14px;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 12px;
}

.preset-title {
  color: var(--faint);
}

.preset-btn {
  background-color: var(--ground);
  border: 1px solid var(--border);
  color: var(--muted);
  padding: 4px 10px;
  border-radius: 4px;
  font-size: 12px;
  cursor: pointer;
}

.preset-btn:hover {
  color: var(--text);
  border-color: #383838;
}

/* Verdict & Mechanism Auditor Card */
.auditor-card {
  background-color: var(--surface);
  border-radius: 8px;
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.auditor-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  flex-wrap: wrap;
}

.auditor-meta {
  font-size: 12px;
  color: var(--faint);
  margin-bottom: 4px;
  font-variant-numeric: tabular-nums;
}

.auditor-h1 {
  font-size: 22px;
  font-weight: 600;
  letter-spacing: -0.015em;
  color: var(--text);
}

.auditor-h1 em {
  font-style: normal;
  color: var(--warning);
}

.pill-warning {
  background-color: var(--pill-warn-bg);
  color: var(--pill-warn-ink);
  font-size: 11px;
  font-weight: 500;
  padding: 4px 10px;
  border-radius: 4px;
}

.summary-text {
  font-size: 14px;
  color: var(--muted);
  line-height: 1.6;
  max-width: 820px;
}

/* 4-Step Mechanism Chain */
.chain-section {
  padding-top: 18px;
  border-top: 1px solid var(--rule);
}

.chain-title {
  font-size: 12px;
  color: var(--muted);
  margin-bottom: 14px;
}

.chain-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
}

.chain-node {
  background-color: var(--raised);
  border-radius: 6px;
  padding: 14px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 12px;
}

.chain-node.tested {
  border-top: 2px solid var(--accent);
}

.chain-node.gap {
  border-top: 2px solid var(--warning);
}

.node-step {
  font-size: 11px;
  color: var(--faint);
  font-variant-numeric: tabular-nums;
}

.node-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--text);
  margin-top: 2px;
}

.node-role {
  font-size: 12px;
  color: var(--muted);
  margin-top: 4px;
}

.node-tag {
  font-size: 11px;
  font-weight: 500;
}

.node-tag.tested { color: var(--accent); }
.node-tag.gap { color: var(--warning); }

/* Assay Box */
.assay-box {
  background-color: var(--raised);
  border-radius: 6px;
  padding: 14px 18px;
  font-size: 13px;
  color: var(--muted);
  line-height: 1.5;
}

.assay-box strong {
  color: var(--warning);
}

/* Navigation Tabs & Evidence Ledger */
.tabs-row {
  display: flex;
  gap: 18px;
  border-bottom: 1px solid var(--rule);
  padding-bottom: 10px;
}

.tab-link {
  font-size: 13px;
  color: var(--muted);
  cursor: pointer;
  background: none;
  border: none;
  padding: 0;
}

.tab-link.active {
  color: #FFFFFF;
  font-weight: 500;
}

.ledger-table {
  width: 100%;
  border-collapse: collapse;
  background-color: var(--surface);
  border-radius: 8px;
  overflow: hidden;
}

.ledger-table th {
  text-align: left;
  font-size: 12px;
  font-weight: 500;
  color: var(--faint);
  padding: 12px 18px;
  background-color: var(--raised);
  border-bottom: 1px solid var(--border);
}

.ledger-table td {
  padding: 14px 18px;
  border-bottom: 1px solid var(--border);
  font-size: 13px;
  vertical-align: middle;
}

.ledger-table tr:last-child td {
  border-bottom: none;
}

.paper-id {
  font-weight: 600;
  color: var(--text);
}

.paper-status {
  font-size: 11px;
  color: var(--accent);
  margin-top: 2px;
}

.paper-title {
  color: var(--text);
  font-weight: 500;
}

.paper-design {
  font-size: 12px;
  color: var(--muted);
  margin-top: 2px;
}

.paper-stat {
  font-variant-numeric: tabular-nums;
  color: var(--muted);
}

.inspect-link {
  font-size: 12px;
  color: var(--muted);
}

.inspect-link:hover {
  color: var(--text);
}

/* Footer */
footer {
  border-top: 1px solid var(--rule);
  padding: 24px 20px;
  font-size: 12px;
  color: var(--faint);
}

.footer-inner {
  max-width: 1120px;
  margin: 0 auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}

@media (max-width: 820px) {
  .chain-grid { grid-template-columns: 1fr; }
  .query-row { flex-direction: column; align-items: stretch; }
  .btn-primary { width: 100%; text-align: center; }
}
</style>
</head>
<body>

<header>
  <div class="header-inner">
    <div class="brand">
      <!-- Minimalist geometric logo: 3 precision lines representing hypothesis, evidence, and gap resolution -->
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
        <path d="M4 5L13 12L4 19" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        <line x1="14" y1="12" x2="17" y2="12" stroke="#48D7B0" stroke-width="2.2" stroke-linecap="round"/>
        <circle cx="20" cy="12" r="1.8" stroke="#E5A93B" stroke-width="1.8"/>
      </svg>
      <span class="brand-title">Converis</span>
      <span class="brand-partner">Rejuve.bio longevity track</span>
    </div>

    <div class="header-meta">
      <div>
        <span class="status-dot"></span>
        <span>Omega v0.1.20</span>
      </div>
      <div>Mechanism gap auditor</div>
    </div>
  </div>
</header>

<main>
  <!-- Question & Audit Form -->
  <section class="query-box">
    <div class="query-label">Biomedical research brief</div>
    <div class="query-row">
      <input type="text" class="query-input" value="${DATA.question}" />
      <button class="btn-primary">Audit mechanism</button>
    </div>
    <div class="preset-row">
      <span class="preset-title">Preset audits:</span>
      <button class="preset-btn">TRE &amp; insulin</button>
      <button class="preset-btn">Metformin &amp; muscle AMPK</button>
      <button class="preset-btn">NMN &amp; mitochondrial NAD+</button>
      <button class="preset-btn">Spermidine &amp; autophagy</button>
    </div>
  </section>

  <!-- Auditor Verdict Hero -->
  <section class="auditor-card">
    <div class="auditor-header">
      <div>
        <div class="auditor-meta">Investigation ${DATA.id} · 6 human studies · Europe PMC</div>
        <h1 class="auditor-h1">${DATA.lead} <em>${DATA.gap}</em></h1>
      </div>
      <span class="pill-warning">2 mechanism gaps detected</span>
    </div>

    <p class="summary-text">${DATA.summary}</p>

    <!-- 4-Node Pathway Chain -->
    <div class="chain-section">
      <div class="chain-title">Intracellular signaling pathway audit</div>
      <div class="chain-grid">
        ${DATA.nodes.map((node, i) => `
          <div class="chain-node ${node.status}">
            <div>
              <span class="node-step">0${i + 1} · ${node.role}</span>
              <div class="node-name">${node.name}</div>
            </div>
            <div class="node-tag ${node.status}">${node.label}</div>
          </div>
        `).join('')}
      </div>
    </div>

    <!-- Assay Box -->
    <div class="assay-box">
      <strong>Assay needed to resolve the gap:</strong> ${DATA.assayNeed}
    </div>
  </section>

  <!-- Evidence Tabs & Ledger Table -->
  <section style="display:flex; flex-direction:column; gap:14px;">
    <div class="tabs-row">
      <button class="tab-link active">Inspected human clinical studies (6)</button>
      <button class="tab-link">Omega NAL truth values (stv)</button>
      <button class="tab-link">Conflict analysis (0)</button>
      <button class="tab-link">MeTTa tool trace</button>
    </div>

    <table class="ledger-table">
      <thead>
        <tr>
          <th style="width:140px;">Source</th>
          <th>Study &amp; protocol</th>
          <th style="width:260px;">Reported finding</th>
          <th style="width:90px;">Action</th>
        </tr>
      </thead>
      <tbody>
        ${DATA.papers.map(p => `
          <tr>
            <td>
              <div class="paper-id">${p.id}</div>
              <div class="paper-status">${p.status}</div>
            </td>
            <td>
              <div class="paper-title">${p.title}</div>
              <div class="paper-design">${p.design}</div>
            </td>
            <td>
              <div class="paper-stat">${p.finding}</div>
            </td>
            <td>
              <a href="#" class="inspect-link">Inspect ↗</a>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  </section>
</main>

<footer>
  <div class="footer-inner">
    <div>Converis Biomedical Research Assistant · Rejuve.bio track · SingularityNET Omega</div>
    <div>Research exploration only · Not medical advice</div>
  </div>
</footer>

</body>
</html>`;

writeFileSync(join(here, 'converis-minimal-rejuve.html'), html);
console.log('wrote converis-minimal-rejuve.html');
