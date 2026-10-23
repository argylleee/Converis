// Generates the three Converis brand-direction mockups (static HTML, sample data).
// Run: node 04_DESIGN/brand/build-mockups.mjs
// Content is SAMPLE DATA copied from stored investigation inv_6d79a04e (Europe PMC, abstract-only).
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

const DATA = {
  id: 'inv_6d79a04e',
  question:
    'In adults, what do human studies report about time-restricted eating and insulin sensitivity, and do the inspected studies directly test the proposed insulin-signaling mechanism?',
  answer:
    'Human studies of time-restricted eating report modest improvements in insulin sensitivity (lower HOMA-IR, higher QUICKI) — but none of the inspected abstracts measured the intracellular insulin-signaling steps proposed to explain it.',
  scope: '6 human studies inspected of 4,851 Europe PMC matches · abstract-only assessment',
  nodes: [
    { label: 'Time-restricted eating', sub: 'Intervention', measured: true },
    { label: 'Nutrient-sensing pathways', sub: 'Circadian clock, AMPK', measured: false },
    { label: 'Insulin-signaling nodes', sub: 'IRS-1, PI3K, AKT, mTOR', measured: false },
    { label: 'Insulin sensitivity', sub: 'HOMA-IR, QUICKI', measured: true },
  ],
  stv: '(stv 0.50 0.25)',
  papers: [
    {
      id: 'PMID 41351878',
      design: 'Systematic review & meta-analysis of RCTs',
      pop: 'Adults, 23 RCTs (n = 1,280)',
      arm: '16/8 TRE vs. control diet',
      result: 'HOMA-IR SMD −0.16 (95% CI −0.29 to −0.02)',
    },
    {
      id: 'PMID 41941962',
      design: 'Secondary analysis of an RCT',
      pop: 'Adults with obesity, BMI 30–60',
      arm: 'Early TRE (07:00–15:00, 14 wk) vs. ≥12 h window',
      result: 'HOMA-IR −2.96 ± 1.46, p = 0.04',
    },
  ],
  change: [
    'Muscle or adipose biopsies with Western blot of phospho-IRS-1, AKT and AMPK after TRE.',
    'Signaling-node activity and HOMA-IR measured in the same participants.',
  ],
  seeds: ['Metformin & muscle AMPK', 'NMN & NAD+ in mitochondria', 'Spermidine & autophagy'],
};

const DIRECTIONS = [
  {
    file: 'direction-a-ledger.html',
    name: 'A · Ledger',
    idea: 'The scientific journal. Converis reads like a peer-reviewed brief: serif headlines, ruled columns, footnoted evidence.',
    tagline: 'Evidence, audited.',
    voice: 'Measured, footnoted, never louder than the data.',
    fonts: 'family=Newsreader:opsz,wght@6..72,400;6..72,500;6..72,600&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500',
    display: "'Newsreader', Georgia, serif",
    text: "'IBM Plex Sans', system-ui, sans-serif",
    mono: "'IBM Plex Mono', ui-monospace, monospace",
    c: { bg: '#F3F1EC', surface: '#FBF9F4', ink: '#1C1B18', ink2: '#56524A', muted: '#6B665C', rule: '#D9D3C6', ok: '#2F5D3A', gap: '#9A3412', btn: '#1C1B18', btnInk: '#FBF9F4' },
    radius: '0px',
    layout: 'column',
    palette: [['Paper', '#F3F1EC'], ['Ink', '#1C1B18'], ['Measured · Moss', '#2F5D3A'], ['Gap · Oxblood', '#9A3412'], ['Rule', '#D9D3C6']],
  },
  {
    file: 'direction-b-instrument.html',
    name: 'B · Instrument',
    idea: 'The lab instrument. Converis is a calibrated reader: graphite chassis, one signal colour, numbers set like a readout.',
    tagline: 'Read the mechanism, not the headline.',
    voice: 'Terse and calibrated. States what was measured, flags what was not.',
    fonts: 'family=Hanken+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500',
    display: "'Hanken Grotesk', system-ui, sans-serif",
    text: "'Hanken Grotesk', system-ui, sans-serif",
    mono: "'JetBrains Mono', ui-monospace, monospace",
    c: { bg: '#0B0D0E', surface: '#121617', ink: '#F3F5F4', ink2: '#A8B2B0', muted: '#77827F', rule: '#232A2B', ok: '#48D7B0', gap: '#E7B45B', btn: '#48D7B0', btnInk: '#062019' },
    radius: '4px',
    layout: 'split',
    palette: [['Graphite', '#0B0D0E'], ['Panel', '#121617'], ['Signal · Measured', '#48D7B0'], ['Amber · Gap', '#E7B45B'], ['Text', '#F3F5F4']],
  },
  {
    file: 'direction-c-field-notes.html',
    name: 'C · Field Notes',
    idea: 'The research companion. Converis is a thoughtful colleague: warm paper, humane type, one clear call to look closer.',
    tagline: 'Find the missing link.',
    voice: 'Plain-spoken and curious. Explains the gap like a colleague would.',
    fonts: 'family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=Figtree:wght@400;500;600&family=DM+Mono:wght@400;500',
    display: "'Fraunces', Georgia, serif",
    text: "'Figtree', system-ui, sans-serif",
    mono: "'DM Mono', ui-monospace, monospace",
    c: { bg: '#F2F5F1', surface: '#FFFFFF', ink: '#1E2B24', ink2: '#4E5B54', muted: '#5F6B64', rule: '#DCE3DC', ok: '#2E6B4F', gap: '#B23A63', btn: '#1F3A2E', btnInk: '#F2F5F1' },
    radius: '14px',
    layout: 'cards',
    palette: [['Sage paper', '#F2F5F1'], ['Forest', '#1F3A2E'], ['Measured · Fern', '#2E6B4F'], ['Gap · Raspberry', '#B23A63'], ['Mist', '#DCE3DC']],
  },
];

// The Converis mark: two lines converge to a point; the next link is open (the gap).
const mark = (c, size = 28) => `
<svg width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true">
  <polyline points="5,6 16,16 5,26" fill="none" stroke="${c.ink}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
  <line x1="16" y1="16" x2="21" y2="16" stroke="${c.ink}" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="0.1 4.4"/>
  <circle cx="26" cy="16" r="3.6" fill="none" stroke="${c.gap}" stroke-width="2.4"/>
</svg>`;

const chain = (d) =>
  `<ol class="chain">` +
  DATA.nodes
    .map((n, i) => {
      const link =
        i < DATA.nodes.length - 1
          ? `<li class="link" aria-label="Link ${i + 1}: hypothesized, not measured"><span class="link-line"></span><span class="link-tag">Hypothesized · <span class="mono">${DATA.stv}</span></span></li>`
          : '';
      return `<li class="node ${n.measured ? 'is-measured' : 'is-gap'}">
        <span class="node-dot" aria-hidden="true"></span>
        <span class="node-label">${n.label}</span>
        <span class="node-sub">${n.sub}</span>
        <span class="node-state">${n.measured ? 'Measured' : 'Not measured'}</span>
      </li>${link}`;
    })
    .join('') +
  `</ol>`;

const page = (d) => {
  const c = d.c;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Converis — ${d.name} (brand mockup)</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?${d.fonts}&display=swap" rel="stylesheet">
<style>
:root{--bg:${c.bg};--surface:${c.surface};--ink:${c.ink};--ink2:${c.ink2};--muted:${c.muted};--rule:${c.rule};--ok:${c.ok};--gap:${c.gap};--btn:${c.btn};--btn-ink:${c.btnInk};--r:${d.radius};--display:${d.display};--text:${d.text};--mono:${d.mono}}
*{box-sizing:border-box;margin:0;padding:0}
body{background:var(--bg);color:var(--ink);font:15px/1.6 var(--text);-webkit-font-smoothing:antialiased}
.mono{font-family:var(--mono);font-variant-numeric:tabular-nums}
a{color:inherit}
.wrap{max-width:${d.layout === 'column' ? '960px' : '1160px'};margin:0 auto;padding:0 32px}
/* mockup banner */
.mock{background:var(--ink);color:var(--bg);font:12px/1.5 var(--mono);text-align:center;padding:6px 16px}
/* header */
header{border-bottom:1px solid var(--rule)}
header .wrap{display:flex;align-items:center;justify-content:space-between;gap:16px;height:64px}
.brand{display:flex;align-items:center;gap:10px}
.word{font:600 20px/1 var(--display);letter-spacing:${d.layout === 'split' ? '-0.01em' : '-0.015em'}}
.tag{font-size:13px;color:var(--muted);border-left:1px solid var(--rule);padding-left:12px;margin-left:4px}
.hdr-right{display:flex;gap:18px;align-items:center;font-size:13px;color:var(--ink2)}
.live::before{content:'';display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--ok);margin-right:7px;vertical-align:1px}
nav.tabs-top a{text-decoration:none;color:var(--ink2);font-size:14px}
nav.tabs-top a[aria-current]{color:var(--ink);font-weight:600}
nav.tabs-top{display:flex;gap:22px}
/* ask */
.ask{padding:${d.layout === 'split' ? '24px 0 20px' : '36px 0 28px'}}
.eyebrow{font:600 13px/1.2 var(--text);color:var(--ink2);margin-bottom:10px}
.q{font:400 17px/1.55 var(--text);color:var(--ink);max-width:78ch}

.ask-row{display:flex;align-items:center;gap:16px;flex-wrap:wrap;margin-top:20px}
.btn{background:var(--btn);color:var(--btn-ink);border:0;border-radius:var(--r);padding:11px 18px;font:600 14px var(--text);cursor:pointer}
.btn-ghost{background:transparent;color:var(--ink);border:1px solid var(--rule);border-radius:var(--r);padding:10px 16px;font:500 14px var(--text);cursor:pointer}
.scope{font-size:13px;color:var(--muted)}
.seeds{display:flex;gap:8px;flex-wrap:wrap;margin-top:18px;font-size:13px;color:var(--ink2)}
.seeds button{background:transparent;border:1px solid var(--rule);border-radius:${d.layout === 'cards' ? '999px' : 'var(--r)'};padding:5px 12px;color:var(--ink2);font:inherit;cursor:pointer}
/* verdict */
.verdict{background:var(--surface);border:1px solid var(--rule);border-radius:var(--r);padding:${d.layout === 'column' ? '36px 0 32px' : '32px'};${d.layout === 'column' ? 'background:transparent;border-width:1px 0;border-radius:0;' : ''}}
.verdict-grid{display:grid;grid-template-columns:${d.layout === 'split' ? '1fr 1.25fr' : '1fr'};gap:40px;align-items:start}
.answer{font:${d.layout === 'split' ? '600 26px/1.3' : '500 32px/1.25'} var(--display);letter-spacing:-0.015em;margin-top:6px;max-width:24ch}
.answer-body{font-size:15px;color:var(--ink2);margin-top:14px;max-width:62ch}
.answer em{font-style:normal;color:var(--gap);display:block}
.meta{display:flex;gap:8px 18px;flex-wrap:wrap;margin-top:18px;font-size:13px;color:var(--ink2)}
.meta .saved{color:var(--ok)}
/* chain — the signature */
.chain-wrap{margin-top:${d.layout === 'split' ? '0' : '32px'}}
.chain{list-style:none;display:grid;grid-template-columns:${d.layout === 'split' ? '1fr' : '132px minmax(0,1fr) 132px minmax(0,1fr) 132px minmax(0,1fr) 132px'};gap:0;align-items:start}
.node{display:flex;flex-direction:column;gap:2px;${d.layout === 'split' ? 'display:grid;grid-template-columns:22px 1fr auto;column-gap:12px;align-items:baseline' : ''}}
.node-dot{width:16px;height:16px;border-radius:50%;border:2.5px solid var(--ok);background:var(--ok);margin-bottom:10px}
.is-gap .node-dot{background:transparent;border:2.5px dashed var(--gap)}
.node-label{font:600 15px/1.3 var(--text)}
.node-sub{font-size:13px;color:var(--ink2)}
.node-state{font:500 12px/1.4 var(--mono);color:var(--ok);margin-top:6px}
.is-gap .node-state{color:var(--gap)}
${d.layout === 'split' ? '.node-dot{margin:0;grid-row:span 2;align-self:center}.node-sub{grid-column:2}.node-state{grid-column:3;grid-row:1;margin:0}' : ''}
.link{display:flex;flex-direction:column;gap:8px;padding:6px 10px 0}
.link-line{height:0;border-top:2px dashed var(--gap);margin-top:1px}
.link-tag{font-size:12px;line-height:1.4;color:var(--gap)}
${d.layout === 'split' ? '.link{flex-direction:row;align-items:center;padding:6px 0 6px 6px;min-height:44px}.link-line{width:0;height:36px;border-top:0;border-left:2px dashed var(--gap);margin:0 12px 0 0}' : ''}
.chain-cap{margin-top:22px;font-size:14px;color:var(--ink2);max-width:62ch}
.chain-cap strong{color:var(--ink)}
/* detail tabs */
.detail{padding:40px 0 56px}
.dtabs{display:flex;gap:28px;border-bottom:1px solid var(--rule);margin-bottom:28px;overflow-x:auto}
.dtabs button{background:none;border:0;border-bottom:2px solid transparent;padding:10px 0;margin-bottom:-1px;font:500 14px var(--text);color:var(--ink2);cursor:pointer;white-space:nowrap}
.dtabs button[aria-selected=true]{color:var(--ink);border-bottom-color:var(--ink)}
.cols{display:grid;grid-template-columns:${d.layout === 'column' ? '1fr' : '1.6fr 1fr'};gap:32px}
.paper{padding:18px 0;border-top:1px solid var(--rule)}
${d.layout === 'cards' ? '.paper{background:var(--surface);border:1px solid var(--rule);border-radius:var(--r);padding:18px 20px;margin-bottom:12px}' : ''}
.paper-top{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}
.pid{font:500 13px var(--mono);color:var(--ink);text-decoration:underline;text-underline-offset:3px;text-decoration-color:var(--rule)}
.human{font:500 12px var(--mono);color:var(--ok)}
.paper h3{font:600 15px/1.4 var(--text);margin-top:6px}
.paper dl{display:grid;grid-template-columns:110px 1fr;gap:4px 12px;margin-top:10px;font-size:14px}
.paper dt{color:var(--muted)}
.paper dd.mono{font-size:13px}
.more{margin-top:14px;font-size:14px}
.side h4{font:600 13px var(--text);margin-bottom:10px}
.side ul{padding-left:18px;font-size:14px;color:var(--ink2);display:grid;gap:8px}
.side section{padding:18px 0;border-top:1px solid var(--rule)}
${d.layout === 'cards' ? '.side section{background:var(--surface);border:1px solid var(--rule);border-radius:var(--r);padding:18px 20px;margin-bottom:12px}' : ''}
.memory{font-size:14px;color:var(--ink2)}
.memory .mono{font-size:13px;color:var(--ink)}
footer{border-top:1px solid var(--rule);padding:18px 0 28px;font-size:13px;color:var(--muted)}
footer .wrap{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap}
/* brand sheet */
.sheet{border-top:1px solid var(--rule);padding:48px 0 56px;background:var(--surface)}
.sheet h2{font:600 26px/1.2 var(--display);letter-spacing:-0.01em}
.sheet .idea{color:var(--ink2);margin-top:8px;max-width:64ch}
.sheet-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:32px;margin-top:32px}
.sheet h5{font:600 13px var(--text);color:var(--ink2);margin-bottom:12px}
.lockup{display:flex;align-items:center;gap:14px}
.lockup .word{font-size:32px}
.sw{display:grid;grid-template-columns:28px 1fr auto;gap:10px;align-items:center;font-size:13px;margin-bottom:8px}
.sw i{width:28px;height:28px;border-radius:${d.layout === 'cards' ? '50%' : '3px'};border:1px solid var(--rule)}
.type-d{font:500 30px/1.15 var(--display)}
.type-t{font-size:15px;color:var(--ink2);margin-top:6px}
@media (max-width:860px){
  .wrap{padding:0 20px}
  .tag,nav.tabs-top{display:none}
  .answer{font-size:24px}
  .q{font-size:16px}
  .verdict-grid,.cols,.sheet-grid{grid-template-columns:1fr}
  .chain{grid-template-columns:1fr}
  .node{max-width:none;display:grid;grid-template-columns:22px 1fr auto;column-gap:12px;align-items:baseline}
  .node-dot{margin:0;grid-row:span 2;align-self:center}.node-sub{grid-column:2}.node-state{grid-column:3;grid-row:1;margin:0}
  .link{flex-direction:row;align-items:center;padding:6px 0 6px 6px;min-height:44px}
  .link-line{width:0;height:36px;border-top:0;border-left:2px dashed var(--gap);margin:0 12px 0 0}
  .verdict{padding:24px 20px}
}
</style>
</head>
<body>
<div class="mock">Brand mockup ${d.name} · sample data from stored investigation ${DATA.id} (Europe PMC, abstract-only)</div>
<header><div class="wrap">
  <div class="brand">${mark(c)}<span class="word">Converis</span><span class="tag">${d.tagline}</span></div>
  <div class="hdr-right">
    <nav class="tabs-top" aria-label="Primary"><a href="#" aria-current="page">Investigate</a><a href="#">Library</a><a href="#">Memory</a></nav>
    <span class="live">Omega connected</span>
  </div>
</div></header>

<main>
  <section class="ask"><div class="wrap">
    <p class="eyebrow">Your question</p>
    <p class="q">&ldquo;${DATA.question}&rdquo;</p>
    <div class="ask-row">
      <button class="btn">Run audit</button>
      <button class="btn-ghost">Edit question</button>
      <span class="scope">Up to 10 papers · Human studies first · Coverage is not exhaustive</span>
    </div>
    ${d.layout === 'split' ? '' : `<div class="seeds"><span>Try:</span>${DATA.seeds.map((s) => `<button>${s}</button>`).join('')}</div>`}
  </div></section>

  <div class="wrap">
    <section class="verdict" aria-label="Short answer and mechanism chain">
      <div class="verdict-grid">
        <div>
          <p class="eyebrow">The short answer</p>
          <h1 class="answer">Modest insulin gains. <em>Mechanism untested.</em></h1>
          <p class="answer-body">${DATA.answer}</p>
          <div class="meta"><span>${DATA.scope}</span><span class="saved">Saved to Omega memory</span></div>
        </div>
        <div class="chain-wrap">
          ${d.layout === 'split' ? '<p class="eyebrow">Mechanism chain</p>' : ''}
          ${chain(d)}
          <p class="chain-cap"><strong>The gap:</strong> studies measured the intervention and the clinical outcome. The three links between them are hypothesized, not measured.</p>
        </div>
      </div>
    </section>
  </div>

  <section class="detail"><div class="wrap">
    <div class="dtabs" role="tablist">
      <button role="tab" aria-selected="true">Evidence · 6</button>
      <button role="tab" aria-selected="false">Mechanism · 3 links</button>
      <button role="tab" aria-selected="false">Conflicts &amp; gaps · 3</button>
      <button role="tab" aria-selected="false">Method &amp; trace</button>
    </div>
    <div class="cols">
      <div>
        ${DATA.papers
          .map(
            (p) => `<article class="paper">
          <div class="paper-top"><a class="pid" href="#">${p.id}</a><span class="human">Human · abstract only</span></div>
          <h3>${p.design}</h3>
          <dl><dt>Population</dt><dd>${p.pop}</dd><dt>Intervention</dt><dd>${p.arm}</dd><dt>Reported</dt><dd class="mono">${p.result}</dd></dl>
        </article>`,
          )
          .join('')}
        <p class="more"><a href="#">Show all 6 studies</a></p>
      </div>
      <aside class="side">
        <section><h4>What would change this conclusion</h4><ul>${DATA.change.map((x) => `<li>${x}</li>`).join('')}</ul></section>
        <section class="memory"><h4>Remembered by Omega</h4><p>This investigation is stored as <span class="mono">${DATA.id}</span>. A follow-up session will start from its open gaps.</p></section>
      </aside>
    </div>
  </div></section>
</main>

<section class="sheet" aria-label="Brand direction"><div class="wrap">
  <p class="eyebrow">Brand direction</p>
  <h2>${d.name}</h2>
  <p class="idea">${d.idea}</p>
  <div class="sheet-grid">
    <div><h5>Mark &amp; wordmark</h5><div class="lockup">${mark(c, 48)}<span class="word">Converis</span></div>
      <p class="type-t" style="margin-top:14px">Two lines of evidence converge; the next link stays open until it is measured.</p>
      <p class="type-t"><strong style="color:var(--ink)">Tagline:</strong> ${d.tagline}</p>
      <p class="type-t"><strong style="color:var(--ink)">Voice:</strong> ${d.voice}</p></div>
    <div><h5>Colour</h5>${d.palette.map(([n, h]) => `<div class="sw"><i style="background:${h}"></i><span>${n}</span><span class="mono">${h}</span></div>`).join('')}</div>
    <div><h5>Type</h5><p class="type-d">Mechanism, audited.</p><p class="type-t">${d.display.split(',')[0].replace(/'/g, '')} for headlines · ${d.text.split(',')[0].replace(/'/g, '')} for reading · ${d.mono.split(',')[0].replace(/'/g, '')} for identifiers and numbers.</p></div>
  </div>
</div></section>

<footer><div class="wrap"><span>Research support, not medical advice. Verify every claim against the primary publication.</span><span class="mono">Omega · Europe PMC</span></div></footer>
</body>
</html>`;
};

for (const d of DIRECTIONS) {
  writeFileSync(join(here, d.file), page(d));
  console.log('wrote', d.file);
}
