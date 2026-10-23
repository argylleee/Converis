import React, { useState, useEffect } from 'react';
import type { InvestigationResult, PaperEvidence } from './types';

const SEED_QUESTIONS = [
  {
    label: 'TRE & insulin signaling',
    pathwayTag: 'Circadian clock → IRS-1 / AKT → HOMA-IR',
    question:
      'In adults, what do human studies report about time-restricted eating and insulin sensitivity, and do the inspected studies directly test the proposed insulin-signaling mechanism?',
  },
  {
    label: 'Metformin & muscle AMPK',
    pathwayTag: 'Metformin → Thr172 AMPKα → GLUT4 translocation',
    question:
      'In older adults, do human skeletal muscle biopsy studies directly measure AMPK phosphorylation after metformin treatment alongside insulin sensitivity?',
  },
  {
    label: 'NMN & mitochondrial NAD+',
    pathwayTag: 'Oral NMN → Intracellular NAD+ → OXPHOS respiration',
    question:
      'In middle-aged and older adults, does oral nicotinamide mononucleotide (NMN) supplementation increase intracellular NAD+ and directly test mitochondrial respiratory function?',
  },
  {
    label: 'Spermidine & autophagy',
    pathwayTag: 'Spermidine → eIF5A hypusination → Autophagic flux',
    question:
      'In human clinical studies, does dietary spermidine supplementation directly measure autophagic flux in peripheral tissues alongside cognitive or cardiometabolic outcomes?',
  },
];

type ActiveSection = 'overview' | 'mechanism' | 'ledger' | 'conflicts' | 'trace';
type BottomTab = 'ledger' | 'conflicts' | 'trace';

interface StoredSessionSummary {
  investigation_id: string;
  created_at: string;
  question: string;
  papers_inspected: number;
  unresolved_gaps_count: number;
  saved_to_omega: boolean;
}

interface OmegaRecalledMemory {
  investigation_id: string;
  timestamp: string;
  question: string;
  unresolved_gaps: string[];
  paper_ids: string[];
}

/**
 * Bespoke Sculptural Brand Emblem for Converis
 * Two interlocking architectural crescents (Obsidian Ink & Botanical Verdigris)
 * framing a luminous negative-space focal aperture and an Ochre diagnostic core.
 */
const ConverisEmblem: React.FC = () => (
  <svg
    className="brand-mark-svg"
    viewBox="0 0 36 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    {/* Outer sculpted ring base */}
    <rect x="2" y="2" width="32" height="32" rx="10" fill="var(--surface)" stroke="var(--border)" strokeWidth="1.2" />
    {/* Upper-left Obsidian crescent (Clinical Observation) */}
    <path
      d="M18 6.5C11.6487 6.5 6.5 11.6487 6.5 18C6.5 21.82 8.36 25.2 11.22 27.28C10.15 25.42 9.65 23.22 9.92 20.92C10.52 15.82 14.68 11.72 19.78 11.18C22.14 10.93 24.38 11.5 26.25 12.68C24.16 8.98 21.29 6.5 18 6.5Z"
      fill="var(--text)"
    />
    {/* Lower-right Botanical Verdigris crescent (Molecular Mechanism) */}
    <path
      d="M18 29.5C24.3513 29.5 29.5 24.3513 29.5 18C29.5 14.18 27.64 10.8 24.78 8.72C25.85 10.58 26.35 12.78 26.08 15.08C25.48 20.18 21.32 24.28 16.22 24.82C13.86 25.07 11.62 24.5 9.75 23.32C11.84 27.02 14.71 29.5 18 29.5Z"
      fill="var(--accent)"
    />
    {/* Central Warm Ochre Diagnostic Gap Core */}
    <circle cx="18" cy="18" r="3.1" fill="var(--warning)" />
  </svg>
);

/**
 * Compact SVG Radial Progress Ring for KPI Tiles
 */
const RadialRing: React.FC<{
  ratio: number;
  color: string;
  label: string;
}> = ({ ratio, color, label }) => {
  const clamped = Math.max(0.04, Math.min(1, ratio));
  const r = 18;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - clamped);
  return (
    <svg width="46" height="46" viewBox="0 0 46 46" role="img" aria-label={label}>
      <circle cx="23" cy="23" r={r} fill="none" stroke="var(--border)" strokeWidth="4" />
      <circle
        cx="23"
        cy="23"
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={c.toFixed(1)}
        strokeDashoffset={offset.toFixed(1)}
        transform="rotate(-90 23 23)"
      />
      <text
        x="23"
        y="27"
        textAnchor="middle"
        fontSize="11"
        fontWeight="600"
        fill="var(--text)"
      >
        {Math.round(clamped * 100)}%
      </text>
    </svg>
  );
};

export const App: React.FC = () => {
  const [question, setQuestion] = useState(SEED_QUESTIONS[0].question);
  const [humanOnly, setHumanOnly] = useState(true);
  const [maxPapers, setMaxPapers] = useState(6);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [investigation, setInvestigation] = useState<InvestigationResult | null>(null);
  const [selectedPaper, setSelectedPaper] = useState<PaperEvidence | null>(null);

  const [activeSection, setActiveSection] = useState<ActiveSection>('overview');
  const [bottomTab, setBottomTab] = useState<BottomTab>('ledger');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Interactive UX states for progressive disclosure & new session mode
  const [isNewSessionMode, setIsNewSessionMode] = useState(false);
  const [selectedStageIdx, setSelectedStageIdx] = useState(0);
  const [showAllStages, setShowAllStages] = useState(false);

  const [omegaStatus, setOmegaStatus] = useState<{
    connected: boolean;
    mode: string;
    version: string | null;
  }>({ connected: true, mode: 'singularitynet/omega:v0.1.20', version: 'v0.1.20' });

  const [sessions, setSessions] = useState<StoredSessionSummary[]>([]);
  const [memoryQueryInput, setMemoryQueryInput] = useState('insulin signaling mechanism gap');
  const [memoryQueryLoading, setMemoryQueryLoading] = useState(false);
  const [recalledMemories, setRecalledMemories] = useState<OmegaRecalledMemory[]>([]);
  const [lastMemorySexpr, setLastMemorySexpr] = useState<string | null>(null);

  const [directSearchInput, setDirectSearchInput] = useState('time restricted eating HOMA-IR');
  const [directSearchCount, setDirectSearchCount] = useState<number | null>(null);
  const [directSearchLoading, setDirectSearchLoading] = useState(false);

  const [ledgerFilter, setLedgerFilter] = useState<'all' | 'human' | 'trial' | 'verified'>('all');

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
  }, [theme]);

  const refreshSessionsAndStatus = async () => {
    try {
      const statusRes = await fetch('/api/status');
      if (statusRes.ok) {
        const d = await statusRes.json();
        if (d.omega) {
          setOmegaStatus({
            connected: Boolean(d.omega.container_running),
            mode: d.omega.image || 'omega_cli_docker',
            version: d.omega.version || null,
          });
        }
        if (Array.isArray(d.recent_investigations)) {
          setSessions(d.recent_investigations);
        }
      }
    } catch {
      // ignore initial status fetch errors
    }
  };

  useEffect(() => {
    refreshSessionsAndStatus();
    fetch('/api/investigations/inv_6d79a04e')
      .then((r) =>
        r.ok ? r.json() : fetch('/api/investigations/latest').then((r2) => (r2.ok ? r2.json() : null))
      )
      .then((data) => {
        const inv = data?.investigation || data;
        if (inv && inv.investigation_id) {
          setInvestigation(inv);
          setQuestion(inv.question);
        }
      })
      .catch(() => {});

    fetch('/api/memory/query', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: 'insulin signaling mechanism gap' }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.matched_memories)) {
          setRecalledMemories(data.matched_memories);
          setLastMemorySexpr(data.sexpr || null);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedPaper(null);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleRun = async (isFollowUpSession = false, customQuestion?: string) => {
    const qToRun = (customQuestion ?? question).trim();
    if (!qToRun) return;
    setLoading(true);
    setError(null);
    setSelectedPaper(null);
    setIsNewSessionMode(false);

    try {
      const res = await fetch('/api/investigate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: qToRun,
          human_studies_prioritized: humanOnly,
          max_papers: maxPapers,
          continue_previous_session: isFollowUpSession,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Server returned ${res.status}`);
      }
      const inv = data.investigation || data;
      setInvestigation(inv);
      setSelectedStageIdx(0);
      refreshSessionsAndStatus();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSelectSession = async (id: string) => {
    try {
      const res = await fetch(`/api/investigations/${id}`);
      if (res.ok) {
        const data = await res.json();
        const inv = data.investigation || data;
        if (inv && inv.investigation_id) {
          setInvestigation(inv);
          setQuestion(inv.question);
          setSelectedStageIdx(0);
          setIsNewSessionMode(false);
          setMobileMenuOpen(false);
        }
      }
    } catch {
      // ignore
    }
  };

  const handleStartNewSession = () => {
    setIsNewSessionMode(true);
    setActiveSection('overview');
    setMobileMenuOpen(false);
  };

  const handleQueryOmegaMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memoryQueryInput.trim()) return;
    setMemoryQueryLoading(true);
    try {
      const res = await fetch('/api/memory/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: memoryQueryInput.trim() }),
      });
      if (res.ok) {
        const data = await res.json();
        setRecalledMemories(data.matched_memories || []);
        setLastMemorySexpr(data.sexpr || null);
      }
    } finally {
      setMemoryQueryLoading(false);
    }
  };

  const handleDirectLiteratureProbe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!directSearchInput.trim()) return;
    setDirectSearchLoading(true);
    try {
      const res = await fetch('/api/tools/search-literature', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: directSearchInput.trim(),
          human_studies_priority: humanOnly,
          max_records: maxPapers,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setDirectSearchCount(data.result?.totalHitCount ?? 0);
      }
    } finally {
      setDirectSearchLoading(false);
    }
  };

  const handleOpenSourceDrawer = (paperId: string) => {
    if (!investigation) return;
    const found = investigation.papers.find(
      (p) => p.paper_id === paperId || p.pmid === paperId || p.pmcid === paperId
    );
    if (found) {
      setSelectedPaper(found);
    }
  };

  const handleNavSelect = (sec: ActiveSection) => {
    setIsNewSessionMode(false);
    setActiveSection(sec);
    if (sec === 'ledger' || sec === 'conflicts' || sec === 'trace') {
      setBottomTab(sec);
    }
    setMobileMenuOpen(false);
  };

  const filteredPapers = investigation
    ? investigation.papers.filter((p) => {
        if (ledgerFilter === 'human') return p.is_human_study;
        if (ledgerFilter === 'trial') return /trial|rct|randomized/i.test(p.study_design || '');
        if (ledgerFilter === 'verified')
          return p.evidence_records.some((r) => r.source_support_status === 'abstract_supported');
        return true;
      })
    : [];

  const humanPapersCount = investigation
    ? investigation.papers.filter((p) => p.is_human_study).length
    : 0;
  const verifiedQuotesCount = investigation
    ? investigation.papers.reduce(
        (acc, p) =>
          acc +
          p.evidence_records.filter((r) => r.source_support_status === 'abstract_supported').length,
        0
      )
    : 0;
  const totalQuotesCount = investigation
    ? investigation.papers.reduce((acc, p) => acc + p.evidence_records.length, 0)
    : 0;

  const activeStage =
    investigation && investigation.mechanism_chain.length > 0
      ? investigation.mechanism_chain[Math.min(selectedStageIdx, investigation.mechanism_chain.length - 1)]
      : null;

  const shortLabel = (raw: string, fallback: string) => {
    if (!raw) return fallback;
    const cleaned = raw.replace(/\(.*?\)/g, '').trim();
    return cleaned.length > 18 ? cleaned.slice(0, 17).trim() + '…' : cleaned;
  };

  return (
    <div className="app-frame">
      {/* Tinted L-Frame Sidebar */}
      <aside className={`sidebar ${mobileMenuOpen ? 'open' : ''}`} aria-label="Workspace navigation">
        <div className="brand-row">
          <div className="brand-identity">
            <ConverisEmblem />
            <div className="brand-titles">
              <span className="brand-name">Converis</span>
              <span className="brand-sub">Mechanism Auditor</span>
            </div>
          </div>
        </div>

        {/* Dedicated New Session / Thread Button */}
        <button
          type="button"
          className={`new-session-btn ${isNewSessionMode ? 'active-mode' : ''}`}
          onClick={handleStartNewSession}
        >
          <span>New audit session</span>
          <span className="new-session-plus" aria-hidden="true">
            +
          </span>
        </button>

        <div className="nav-group-label">Audit workspace</div>
        <nav className="nav-list">
          <button
            type="button"
            className={`nav-item ${!isNewSessionMode && activeSection === 'overview' ? 'active' : ''}`}
            onClick={() => handleNavSelect('overview')}
          >
            <span className="nav-item-left">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <rect x="2" y="2" width="5" height="5" rx="1" />
                <rect x="9" y="2" width="5" height="5" rx="1" />
                <rect x="2" y="9" width="5" height="5" rx="1" />
                <rect x="9" y="9" width="5" height="5" rx="1" />
              </svg>
              <span>Visual synthesis</span>
            </span>
          </button>

          <button
            type="button"
            className={`nav-item ${!isNewSessionMode && activeSection === 'mechanism' ? 'active' : ''}`}
            onClick={() => handleNavSelect('mechanism')}
          >
            <span className="nav-item-left">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <circle cx="3.5" cy="8" r="2" />
                <circle cx="12.5" cy="4" r="2" />
                <circle cx="12.5" cy="12" r="2" />
                <path d="M5.5 7.2L10.5 4.8M5.5 8.8L10.5 11.2" />
              </svg>
              <span>Pathway topology</span>
            </span>
            <span className="nav-count">{investigation?.mechanism_chain.length ?? 0}</span>
          </button>

          <button
            type="button"
            className={`nav-item ${!isNewSessionMode && activeSection === 'ledger' ? 'active' : ''}`}
            onClick={() => handleNavSelect('ledger')}
          >
            <span className="nav-item-left">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M2.5 4h11M2.5 8h11M2.5 12h7" strokeLinecap="round" />
              </svg>
              <span>Evidence matrix</span>
            </span>
            <span className="nav-count">{investigation?.papers.length ?? 0}</span>
          </button>

          <button
            type="button"
            className={`nav-item ${!isNewSessionMode && activeSection === 'conflicts' ? 'active' : ''}`}
            onClick={() => handleNavSelect('conflicts')}
          >
            <span className="nav-item-left">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M8 2.5v11M4.5 6L8 2.5 11.5 6M4.5 10L8 13.5 11.5 10" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>Missing assays</span>
            </span>
            <span className="nav-count">{investigation?.unresolved_gaps.length ?? 0}</span>
          </button>

          <button
            type="button"
            className={`nav-item ${!isNewSessionMode && activeSection === 'trace' ? 'active' : ''}`}
            onClick={() => handleNavSelect('trace')}
          >
            <span className="nav-item-left">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M3 5l3 3-3 3M7.5 11h5.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>Omega memory</span>
            </span>
            <span className="nav-count">{investigation?.trace_events.length ?? 0}</span>
          </button>
        </nav>

        <div className="nav-group-label">Research sessions ({sessions.length})</div>
        <div className="session-list">
          {sessions.slice(0, 5).map((s) => (
            <button
              key={s.investigation_id}
              type="button"
              className={`session-card ${
                !isNewSessionMode && investigation?.investigation_id === s.investigation_id ? 'active' : ''
              }`}
              onClick={() => handleSelectSession(s.investigation_id)}
            >
              <span className="session-q">{s.question}</span>
              <div className="session-meta-row">
                <span>
                  {s.papers_inspected} studies · {s.unresolved_gaps_count} gaps
                </span>
                <span className="session-dots" title="Measured vs. gap status">
                  <span className="session-dot" style={{ backgroundColor: 'var(--accent)' }} />
                  <span className="session-dot" style={{ backgroundColor: 'var(--warning)' }} />
                </span>
              </div>
            </button>
          ))}
        </div>

        <div className="sidebar-footer">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>Theme</span>
            <button
              type="button"
              className="btn"
              style={{ height: '28px', padding: '0 12px' }}
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            >
              {theme === 'light' ? 'Alabaster Light' : 'Obsidian Dark'}
            </button>
          </div>
          <span>Rejuve.bio · SingularityNET Omega</span>
        </div>
      </aside>

      {/* Main Column: 48px Top Bar + White Inset Sheet */}
      <div className="frame-main">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="btn mobile-menu-btn"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              Menu
            </button>

            <form className="topbar-probe" onSubmit={handleDirectLiteratureProbe}>
              <input
                type="text"
                className="probe-input"
                value={directSearchInput}
                onChange={(e) => setDirectSearchInput(e.target.value)}
                placeholder="Quick-probe Europe PMC hit count..."
                aria-label="Quick-probe Europe PMC hit count"
              />
              <button type="submit" className="btn" style={{ height: '32px' }} disabled={directSearchLoading}>
                {directSearchLoading ? '...' : 'Probe hits'}
              </button>
              {directSearchCount !== null && (
                <span className="panel-sub num">{directSearchCount.toLocaleString()} hits</span>
              )}
            </form>
          </div>

          <div className="topbar-right">
            <div className="status-chip">
              <span className={`status-dot ${omegaStatus.connected ? '' : 'offline'}`} />
              <span>Omega {omegaStatus.connected ? 'connected' : 'standby'}</span>
            </div>
          </div>
        </header>

        {/* White Work Sheet */}
        <main className="work-sheet">
          {/* 1. Editorial Serif Title Header */}
          <div className="editorial-header">
            <div>
              <h1>{isNewSessionMode ? 'New Mechanism Investigation' : 'Mechanism Gap Audit'}</h1>
              <p className="editorial-sub">
                {isNewSessionMode
                  ? 'Select a longevity pathway below or formulate a custom clinical-to-molecular hypothesis.'
                  : investigation
                  ? `Session ${investigation.investigation_id} · ${investigation.scope.papers_inspected} human studies audited from ${(
                      investigation.scope.records_found ?? 0
                    ).toLocaleString()} Europe PMC records · abstract-only assessment`
                  : 'Mapping measured clinical endpoints against untested intracellular steps'}
              </p>
            </div>

            <div className="header-actions">
              {investigation && !isNewSessionMode && (
                <>
                  <a
                    className="btn"
                    href={`/api/investigations/${investigation.investigation_id}/export?format=json`}
                    download
                  >
                    <span>Export JSON</span>
                  </a>
                  <a
                    className="btn"
                    href={`/api/investigations/${investigation.investigation_id}/export?format=csv`}
                    download
                  >
                    <span>Export CSV</span>
                  </a>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => handleRun(true)}
                    disabled={loading}
                    title="Continue this investigation thread using Omega ChromaDB memory recall"
                  >
                    <span>Continue thread</span>
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6">
                      <path d="M3 8h10M9 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* 2. Research Question Composer + New Session Topic Cards */}
          <form
            className="composer-bar"
            onSubmit={(e) => {
              e.preventDefault();
              handleRun(false);
            }}
          >
            <div className="composer-row">
              <input
                id="question-input"
                type="text"
                className="composer-input"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask a biomedical mechanism question (intervention, intracellular target, clinical outcome)..."
                aria-label="Focused biomedical research question"
                disabled={loading}
              />
              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading || !question.trim()}
              >
                <span>{loading ? 'Auditing literature...' : 'Run mechanism audit'}</span>
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M3.5 8h9M8.5 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>

            <div className="composer-meta-row">
              <div className="preset-pills">
                <span>Pathways:</span>
                {SEED_QUESTIONS.map((sq, i) => (
                  <button
                    key={i}
                    type="button"
                    className={`preset-pill ${question === sq.question ? 'active' : ''}`}
                    onClick={() => {
                      setQuestion(sq.question);
                      if (isNewSessionMode) {
                        handleRun(false, sq.question);
                      }
                    }}
                    disabled={loading}
                  >
                    {sq.label}
                  </button>
                ))}
              </div>

              <div className="scope-toggles">
                <label className="inline-toggle">
                  <input
                    type="checkbox"
                    checked={humanOnly}
                    onChange={(e) => setHumanOnly(e.target.checked)}
                    disabled={loading}
                  />
                  <span>Human studies priority</span>
                </label>

                <label className="inline-toggle">
                  <span>Cap:</span>
                  <select
                    className="select-pill"
                    value={maxPapers}
                    onChange={(e) => setMaxPapers(Number(e.target.value))}
                    disabled={loading}
                  >
                    <option value={5}>5 studies</option>
                    <option value={6}>6 studies</option>
                    <option value={8}>8 studies</option>
                    <option value={10}>10 studies</option>
                  </select>
                </label>
              </div>
            </div>

            {/* When in "+ New audit session" mode, show visual pathway starter cards */}
            {isNewSessionMode && (
              <div className="topic-cards-grid" style={{ marginTop: '6px' }}>
                {SEED_QUESTIONS.map((sq, i) => (
                  <button
                    key={i}
                    type="button"
                    className="topic-card"
                    onClick={() => {
                      setQuestion(sq.question);
                      handleRun(false, sq.question);
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
                      <strong style={{ fontSize: '14px', color: 'var(--text)' }}>{sq.label}</strong>
                      <span className="pill pos">Launch audit →</span>
                    </div>
                    <span style={{ fontSize: '13px', color: 'var(--accent)', fontWeight: 500 }}>
                      {sq.pathwayTag}
                    </span>
                    <span style={{ fontSize: '13px', color: 'var(--muted)' }}>{sq.question}</span>
                  </button>
                ))}
              </div>
            )}
          </form>

          {error && (
            <div
              className="tonal-panel"
              style={{
                borderColor: 'var(--negative)',
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <strong style={{ color: 'var(--negative)' }}>Audit error:</strong> {error}
              </div>
              <button type="button" className="btn" onClick={() => handleRun(false)}>
                Retry
              </button>
            </div>
          )}

          {investigation && !isNewSessionMode && (
            <>
              {/* 3. Visual KPI Tiles with SVG Radial Rings */}
              <section className="kpi-grid" aria-label="Investigation metrics">
                <div className="kpi-tile">
                  <div className="kpi-copy">
                    <span className="kpi-label">Human clinical evidence</span>
                    <div className="kpi-number">
                      {humanPapersCount}/{investigation.papers.length}
                    </div>
                    <span className="kpi-caption">
                      From {(investigation.scope.records_found ?? 0).toLocaleString()} Europe PMC hits
                    </span>
                  </div>
                  <RadialRing
                    ratio={
                      investigation.papers.length > 0
                        ? humanPapersCount / investigation.papers.length
                        : 1
                    }
                    color="var(--accent)"
                    label="Human study share"
                  />
                </div>

                <div className="kpi-tile">
                  <div className="kpi-copy">
                    <span className="kpi-label">Intracellular gaps</span>
                    <div className="kpi-number">
                      {investigation.unresolved_gaps.length} of {investigation.mechanism_chain.length}
                    </div>
                    <span className="kpi-caption">Pathway steps untested in tissue</span>
                  </div>
                  <RadialRing
                    ratio={
                      investigation.mechanism_chain.length > 0
                        ? investigation.unresolved_gaps.length /
                          Math.max(1, investigation.mechanism_chain.length)
                        : 0.66
                    }
                    color="var(--warning)"
                    label="Unresolved mechanism ratio"
                  />
                </div>

                <div className="kpi-tile">
                  <div className="kpi-copy">
                    <span className="kpi-label">Passage verification</span>
                    <div className="kpi-number">
                      {verifiedQuotesCount}/{totalQuotesCount}
                    </div>
                    <span className="kpi-caption">Grounded in retrieved abstracts</span>
                  </div>
                  <RadialRing
                    ratio={totalQuotesCount > 0 ? verifiedQuotesCount / totalQuotesCount : 0.83}
                    color="var(--accent)"
                    label="Verified passage share"
                  />
                </div>

                <div className="kpi-tile">
                  <div className="kpi-copy">
                    <span className="kpi-label">Omega NAL &amp; ChromaDB</span>
                    <div className="kpi-number">
                      {investigation.memory_status.saved_to_omega ? 'Synced' : 'Local'}
                    </div>
                    <span className="kpi-caption">
                      {investigation.trace_events.length} PeTTa atoms evaluated
                    </span>
                  </div>
                  <RadialRing
                    ratio={investigation.memory_status.saved_to_omega ? 1 : 0.5}
                    color="var(--accent)"
                    label="Omega memory sync status"
                  />
                </div>
              </section>

              {/* 4. Two-Column Visual Core Grid (7fr 5fr, align-items: start) */}
              {(activeSection === 'overview' || activeSection === 'mechanism') && (
                <div className="visual-grid">
                  {/* Left Column: Interactive Biological Signal-vs.-Gap Architecture Canvas */}
                  <div className="col-stack">
                    <section className="tonal-panel" aria-label="Biological pathway architecture">
                      <div className="panel-head">
                        <div>
                          <h2>Biological signal vs. intracellular gap architecture</h2>
                          <span className="panel-sub">
                            Click any pathway compartment node below to inspect its measured evidence and missing assay
                          </span>
                        </div>
                        <div className="legend-row">
                          <span className="legend-swatch">
                            <span className="swatch-dot" style={{ backgroundColor: 'var(--accent)' }} />
                            <span>Measured clinical endpoint</span>
                          </span>
                          <span className="legend-swatch">
                            <span className="swatch-dot" style={{ backgroundColor: 'var(--warning)' }} />
                            <span>Unmeasured intracellular gap</span>
                          </span>
                        </div>
                      </div>

                      {/* White Inner Chart Card (1 per view per editorial-greeting rule) */}
                      <div className="white-chart-card">
                        <svg
                          viewBox="0 0 660 128"
                          width="100%"
                          height="128"
                          role="img"
                          aria-label="Interactive 4-compartment biological pathway diagram showing measured endpoints and intracellular gaps"
                        >
                          {/* Compartment Header Bands */}
                          <text x="72" y="18" textAnchor="middle" fill="var(--muted)" fontSize="11" fontWeight="500">
                            1. Intervention
                          </text>
                          <text x="242" y="18" textAnchor="middle" fill="var(--muted)" fontSize="11" fontWeight="500">
                            2. Cellular sensor
                          </text>
                          <text x="418" y="18" textAnchor="middle" fill="var(--muted)" fontSize="11" fontWeight="500">
                            3. Signaling cascade
                          </text>
                          <text x="586" y="18" textAnchor="middle" fill="var(--muted)" fontSize="11" fontWeight="500">
                            4. Clinical phenotype
                          </text>

                          {/* Animated Signal Edges */}
                          <line
                            x1="134"
                            y1="66"
                            x2="178"
                            y2="66"
                            stroke="var(--warning)"
                            strokeWidth="2.5"
                            className="signal-edge-animated"
                          />
                          <line
                            x1="306"
                            y1="66"
                            x2="354"
                            y2="66"
                            stroke="var(--warning)"
                            strokeWidth="2.5"
                            className="signal-edge-animated"
                          />
                          <line
                            x1="482"
                            y1="66"
                            x2="526"
                            y2="66"
                            stroke="var(--accent)"
                            strokeWidth="2.5"
                          />

                          {/* Compartment 1: Intervention (Measured) */}
                          <g
                            className="pathway-node-group"
                            onClick={() => setSelectedStageIdx(0)}
                          >
                            <rect
                              x="12"
                              y="32"
                              width="122"
                              height="68"
                              rx="12"
                              fill="var(--pill-positive-bg)"
                              stroke="var(--accent)"
                              strokeWidth={selectedStageIdx === 0 ? '2.5' : '1.5'}
                            />
                            <text
                              x="73"
                              y="58"
                              textAnchor="middle"
                              fill="var(--pill-positive-ink)"
                              fontSize="12"
                              fontWeight="600"
                            >
                              {shortLabel(investigation.mechanism_chain[0]?.from_node || '', 'Intervention')}
                            </text>
                            <text x="73" y="78" textAnchor="middle" fill="var(--accent)" fontSize="11">
                              Directly administered
                            </text>
                          </g>

                          {/* Compartment 2: Upstream Sensor (Gap) */}
                          <g
                            className="pathway-node-group"
                            onClick={() => setSelectedStageIdx(0)}
                          >
                            <rect
                              x="178"
                              y="32"
                              width="128"
                              height="68"
                              rx="12"
                              fill="var(--pill-warning-bg)"
                              stroke="var(--warning)"
                              strokeWidth={selectedStageIdx === 0 ? '2.5' : '1.5'}
                            />
                            <text
                              x="242"
                              y="58"
                              textAnchor="middle"
                              fill="var(--pill-warning-ink)"
                              fontSize="12"
                              fontWeight="600"
                            >
                              {shortLabel(investigation.mechanism_chain[0]?.to_node || '', 'Clock / AMPK')}
                            </text>
                            <text x="242" y="78" textAnchor="middle" fill="var(--warning)" fontSize="11">
                              stv {(investigation.mechanism_chain[0]?.omega_stv?.frequency ?? 0.5).toFixed(2)} · untested
                            </text>
                          </g>

                          {/* Compartment 3: Intracellular Cascade (Gap) */}
                          <g
                            className="pathway-node-group"
                            onClick={() => setSelectedStageIdx(Math.min(1, investigation.mechanism_chain.length - 1))}
                          >
                            <rect
                              x="354"
                              y="32"
                              width="128"
                              height="68"
                              rx="12"
                              fill="var(--pill-warning-bg)"
                              stroke="var(--warning)"
                              strokeWidth={selectedStageIdx === 1 ? '2.5' : '1.5'}
                            />
                            <text
                              x="418"
                              y="58"
                              textAnchor="middle"
                              fill="var(--pill-warning-ink)"
                              fontSize="12"
                              fontWeight="600"
                            >
                              {shortLabel(investigation.mechanism_chain[1]?.to_node || '', 'IRS-1 / AKT')}
                            </text>
                            <text x="418" y="78" textAnchor="middle" fill="var(--warning)" fontSize="11">
                              stv {(investigation.mechanism_chain[1]?.omega_stv?.frequency ?? 0.5).toFixed(2)} · biopsy gap
                            </text>
                          </g>

                          {/* Compartment 4: Clinical Outcome (Measured) */}
                          <g
                            className="pathway-node-group"
                            onClick={() => setSelectedStageIdx(Math.min(2, investigation.mechanism_chain.length - 1))}
                          >
                            <rect
                              x="526"
                              y="32"
                              width="122"
                              height="68"
                              rx="12"
                              fill="var(--pill-positive-bg)"
                              stroke="var(--accent)"
                              strokeWidth={selectedStageIdx === 2 ? '2.5' : '1.5'}
                            />
                            <text
                              x="587"
                              y="58"
                              textAnchor="middle"
                              fill="var(--pill-positive-ink)"
                              fontSize="12"
                              fontWeight="600"
                            >
                              {shortLabel(investigation.mechanism_chain[2]?.to_node || '', 'HOMA-IR / QUICKI')}
                            </text>
                            <text x="587" y="78" textAnchor="middle" fill="var(--accent)" fontSize="11">
                              Measured in blood
                            </text>
                          </g>

                          {/* Bottom Summary Annotation Line */}
                          <text x="330" y="118" textAnchor="middle" fill="var(--muted)" fontSize="11">
                            Outer clinical endpoints (1 &amp; 4) are measured in human trials; intermediate intracellular steps (2 &amp; 3) remain unmeasured.
                          </text>
                        </svg>
                      </div>

                      {/* Interactive Stage Selector Bar (Progressive Disclosure instead of Wall of Text) */}
                      <div className="segmented-bar">
                        <div className="stage-tabs" role="tablist" aria-label="Select mechanism stage">
                          {investigation.mechanism_chain.map((link, idx) => (
                            <button
                              key={link.link_id || idx}
                              type="button"
                              role="tab"
                              aria-selected={!showAllStages && selectedStageIdx === idx}
                              className={`stage-tab ${!showAllStages && selectedStageIdx === idx ? 'active' : ''}`}
                              onClick={() => {
                                setShowAllStages(false);
                                setSelectedStageIdx(idx);
                              }}
                            >
                              <span>Stage {idx + 1}</span>
                              <span
                                className="swatch-dot"
                                style={{
                                  backgroundColor:
                                    link.status === 'directly_tested' ? 'var(--accent)' : 'var(--warning)',
                                }}
                              />
                            </button>
                          ))}
                        </div>

                        <button
                          type="button"
                          className="btn"
                          style={{ height: '30px', padding: '0 12px' }}
                          onClick={() => setShowAllStages(!showAllStages)}
                        >
                          {showAllStages ? 'Focus single stage' : `Expand all (${investigation.mechanism_chain.length})`}
                        </button>
                      </div>

                      {/* Focused Stage Card(s) */}
                      {(showAllStages ? investigation.mechanism_chain : activeStage ? [activeStage] : []).map(
                        (link, idx) => (
                          <div key={link.link_id || idx} className="focused-stage-card">
                            <div className="stage-title-row">
                              <div className="stage-route">
                                <span>{link.from_node}</span>
                                <span style={{ color: 'var(--muted)' }}>→</span>
                                <span>{link.to_node}</span>
                              </div>
                              <span
                                className={`pill ${
                                  link.status === 'directly_tested'
                                    ? 'pos'
                                    : link.status === 'contradicted'
                                    ? 'neg'
                                    : 'warn'
                                }`}
                              >
                                {link.status.replace(/_/g, ' ')}
                              </span>
                            </div>

                            <div className="compare-strip">
                              <div className="compare-cell">
                                <span className="compare-label">Measured in retrieved studies</span>
                                <span className="compare-val">
                                  {link.what_was_measured || 'Clinical surrogate endpoints only'}
                                </span>
                              </div>
                              <div className="compare-cell gap-tint">
                                <span className="compare-label">Assay needed to verify link</span>
                                <span className="compare-val">{link.missing_evidence_to_upgrade}</span>
                              </div>
                            </div>

                            <div className="stv-meter-row">
                              {link.omega_stv && (
                                <div className="stv-bar-group">
                                  <span className="num">
                                    Omega NAL: (stv {link.omega_stv.frequency.toFixed(2)}{' '}
                                    {link.omega_stv.confidence.toFixed(2)}) · {link.omega_stv.action_tier}
                                  </span>
                                  <div className="stv-track">
                                    <div
                                      className="stv-fill"
                                      style={{
                                        width: `${Math.max(
                                          12,
                                          Math.round(link.omega_stv.confidence * 100)
                                        )}%`,
                                        backgroundColor:
                                          link.status === 'directly_tested'
                                            ? 'var(--accent)'
                                            : 'var(--warning)',
                                      }}
                                    />
                                  </div>
                                </div>
                              )}

                              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                {link.supporting_paper_ids.map((pid) => (
                                  <button
                                    key={pid}
                                    type="button"
                                    className="pmid-btn"
                                    onClick={() => handleOpenSourceDrawer(pid)}
                                  >
                                    {pid}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>
                        )
                      )}
                    </section>
                  </div>

                  {/* Right Column: Editorial Synthesis + Study × Pathway Evidence Matrix */}
                  <div className="col-stack">
                    {/* Editorial Serif Synthesis Card */}
                    <section className="tonal-panel" aria-label="Audited synthesis">
                      <div className="panel-head">
                        <h2>Audited synthesis</h2>
                        <span className="pill pos">Abstract-verified</span>
                      </div>

                      {investigation.short_answer.slice(0, 1).map((stmt) => (
                        <div
                          key={stmt.statement_id}
                          style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
                        >
                          <p className="editorial-synthesis">{stmt.text}</p>

                          {stmt.supporting_passage && (
                            <blockquote className="verbatim-quote">
                              “{stmt.supporting_passage}”
                            </blockquote>
                          )}

                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '8px',
                              flexWrap: 'wrap',
                            }}
                          >
                            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                              <span className="pill pos">{stmt.claim_type.replace(/_/g, ' ')}</span>
                              <span className="pill warn">
                                Mechanism: {stmt.mechanism_status.replace(/_/g, ' ')}
                              </span>
                            </div>

                            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                              {stmt.paper_ids.map((pid) => (
                                <button
                                  key={pid}
                                  type="button"
                                  className="pmid-btn"
                                  onClick={() => handleOpenSourceDrawer(pid)}
                                >
                                  {pid}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      ))}
                    </section>

                    {/* Visualization 2: Study × Biological Layer Evidence Matrix */}
                    <section className="tonal-panel" aria-label="Study by pathway compartment matrix">
                      <div className="panel-head">
                        <div>
                          <h2>Study × compartment coverage matrix</h2>
                          <span className="panel-sub">
                            Visual proof of where empirical human evidence stops along the pathway
                          </span>
                        </div>
                      </div>

                      <table className="matrix-table">
                        <thead>
                          <tr>
                            <th>Study</th>
                            <th>Intervention</th>
                            <th>Sensor</th>
                            <th>Signaling</th>
                            <th>Outcome</th>
                          </tr>
                        </thead>
                        <tbody>
                          {investigation.papers.slice(0, 6).map((p) => {
                            const hasDirect = p.evidence_records.some(
                              (r) => r.mechanism_status === 'directly_tested'
                            );
                            return (
                              <tr key={p.paper_id}>
                                <td>
                                  <button
                                    type="button"
                                    className="matrix-row-btn num"
                                    onClick={() => setSelectedPaper(p)}
                                  >
                                    {p.paper_id} ({p.year || 'n.d.'})
                                  </button>
                                </td>
                                <td>
                                  <span
                                    className="matrix-dot measured"
                                    title="Intervention administered"
                                  />
                                </td>
                                <td>
                                  <span
                                    className={`matrix-dot ${hasDirect ? 'measured' : 'gap'}`}
                                    title={
                                      hasDirect
                                        ? 'Directly assayed'
                                        : 'Not measured in this study'
                                    }
                                  />
                                </td>
                                <td>
                                  <span
                                    className={`matrix-dot ${hasDirect ? 'measured' : 'gap'}`}
                                    title={
                                      hasDirect
                                        ? 'Directly assayed'
                                        : 'Intracellular cascade not biopsied'
                                    }
                                  />
                                </td>
                                <td>
                                  <span
                                    className="matrix-dot measured"
                                    title="Clinical surrogate outcome measured"
                                  />
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </section>
                  </div>
                </div>
              )}

              {/* 5. Segmented Deep-Dive Drawer / Panel (Evidence Ledger, Missing Assays, Omega Memory) */}
              <section className="tonal-panel" aria-label="Detailed audit records">
                <div className="segmented-bar">
                  <div className="segmented-tabs" role="tablist" aria-label="Audit detail tabs">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={bottomTab === 'ledger'}
                      className={`seg-tab ${bottomTab === 'ledger' ? 'active' : ''}`}
                      onClick={() => setBottomTab('ledger')}
                    >
                      Studies ({investigation.papers.length})
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={bottomTab === 'conflicts'}
                      className={`seg-tab ${bottomTab === 'conflicts' ? 'active' : ''}`}
                      onClick={() => setBottomTab('conflicts')}
                    >
                      Missing assays &amp; conflicts ({investigation.unresolved_gaps.length})
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={bottomTab === 'trace'}
                      className={`seg-tab ${bottomTab === 'trace' ? 'active' : ''}`}
                      onClick={() => setBottomTab('trace')}
                    >
                      Omega ChromaDB &amp; trace ({investigation.trace_events.length})
                    </button>
                  </div>

                  {bottomTab === 'ledger' && (
                    <div className="preset-pills">
                      <button
                        type="button"
                        className={`preset-pill ${ledgerFilter === 'all' ? 'active' : ''}`}
                        onClick={() => setLedgerFilter('all')}
                      >
                        All ({investigation.papers.length})
                      </button>
                      <button
                        type="button"
                        className={`preset-pill ${ledgerFilter === 'human' ? 'active' : ''}`}
                        onClick={() => setLedgerFilter('human')}
                      >
                        Human ({humanPapersCount})
                      </button>
                      <button
                        type="button"
                        className={`preset-pill ${ledgerFilter === 'trial' ? 'active' : ''}`}
                        onClick={() => setLedgerFilter('trial')}
                      >
                        Clinical trials
                      </button>
                      <button
                        type="button"
                        className={`preset-pill ${ledgerFilter === 'verified' ? 'active' : ''}`}
                        onClick={() => setLedgerFilter('verified')}
                      >
                        Verified quotes
                      </button>
                    </div>
                  )}
                </div>

                {/* Tab 1: Scannable Study Row Cards */}
                {bottomTab === 'ledger' && (
                  <div className="study-rows">
                    {filteredPapers.map((paper) => (
                      <div key={paper.paper_id} className="study-row-card">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          <button
                            type="button"
                            className="pmid-btn"
                            onClick={() => setSelectedPaper(paper)}
                          >
                            {paper.paper_id}
                          </button>
                          <span className="panel-sub num">{paper.year || 'n.d.'}</span>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: 0 }}>
                          <strong style={{ fontSize: '14px', color: 'var(--text)' }}>
                            {paper.title}
                          </strong>
                          <span className="panel-sub">
                            {paper.study_design || 'Clinical study'} · {paper.population || 'Human cohort'}
                          </span>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                          <span className="panel-sub num">
                            Effect: {paper.effect_estimate_text || 'Reported in text'}
                          </span>
                          <span className="panel-sub num">
                            p: {paper.p_value ?? 'n/a'} · CI: {paper.confidence_interval ?? 'n/a'}
                          </span>
                        </div>

                        <button
                          type="button"
                          className="btn"
                          onClick={() => setSelectedPaper(paper)}
                        >
                          <span>Inspect quote</span>
                          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6">
                            <path d="M6 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Tab 2: Missing Assays, Follow-up Searches & Conflicts */}
                {bottomTab === 'conflicts' && (
                  <div className="visual-grid">
                    <div className="focused-stage-card">
                      <div className="panel-head">
                        <h2>Assays required to close mechanism gap</h2>
                        <span className="pill warn">
                          {investigation.insufficient_evidence.reason_category.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <ul style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {(investigation.insufficient_evidence.evidence_that_would_change_conclusion.length > 0
                          ? investigation.insufficient_evidence.evidence_that_would_change_conclusion
                          : investigation.evidence_to_change_conclusion
                        ).map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>

                      {investigation.insufficient_evidence.suggested_next_queries.length > 0 && (
                        <div className="preset-pills" style={{ paddingTop: '8px' }}>
                          <span>Run follow-up:</span>
                          {investigation.insufficient_evidence.suggested_next_queries.map((qText, i) => (
                            <button
                              key={i}
                              type="button"
                              className="preset-pill"
                              onClick={() => {
                                setQuestion(qText);
                                handleRun(true, qText);
                              }}
                            >
                              {qText} →
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="focused-stage-card">
                      <div className="panel-head">
                        <h2>Study concordance &amp; scope caveats</h2>
                      </div>
                      <p className="panel-sub">
                        {investigation.no_conflict_statement ||
                          'Inspected studies report concordant clinical direction while leaving intracellular signaling untested.'}
                      </p>
                      <ul style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '13px', color: 'var(--muted)' }}>
                        {investigation.limitations.slice(0, 4).map((lim, i) => (
                          <li key={i}>{lim}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {/* Tab 3: Omega ChromaDB Memory & PeTTa Execution Trace */}
                {bottomTab === 'trace' && (
                  <div className="visual-grid">
                    <div className="focused-stage-card">
                      <div className="panel-head">
                        <h2>Omega ChromaDB semantic recall</h2>
                        <span className="pill pos">Persistent volume</span>
                      </div>

                      <form className="composer-row" onSubmit={handleQueryOmegaMemory}>
                        <input
                          type="text"
                          className="probe-input"
                          value={memoryQueryInput}
                          onChange={(e) => setMemoryQueryInput(e.target.value)}
                          placeholder="Query Omega ChromaDB memory..."
                          aria-label="Query Omega ChromaDB memory"
                        />
                        <button type="submit" className="btn" disabled={memoryQueryLoading}>
                          {memoryQueryLoading ? 'Querying...' : 'Recall'}
                        </button>
                      </form>

                      {lastMemorySexpr && (
                        <div className="panel-sub num">Evaluated atom: {lastMemorySexpr}</div>
                      )}

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {recalledMemories.slice(0, 3).map((mem, idx) => (
                          <div key={mem.investigation_id || idx} className="compare-cell">
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                              <strong className="num">{mem.investigation_id}</strong>
                              <span className="panel-sub">{mem.paper_ids.length} PMIDs</span>
                            </div>
                            <span className="compare-val">{mem.question}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="focused-stage-card">
                      <div className="panel-head">
                        <h2>Omega tool &amp; PeTTa trace</h2>
                        <span className="panel-sub num">{investigation.trace_events.length} steps</span>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {investigation.trace_events.map((evt) => (
                          <div key={evt.event_id} className="compare-cell">
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                              <strong>{evt.tool_name}</strong>
                              <span className="pill pos">{evt.status}</span>
                            </div>
                            <span className="compare-val">{evt.summary}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </section>
            </>
          )}

          <footer className="sheet-footer">
            <span>{investigation?.disclaimer || 'Research support only; not medical advice.'}</span>
            <span>Converis · Rejuve.bio Track · SingularityNET Omega</span>
          </footer>
        </main>
      </div>

      {/* Slide-over Source & Quote Verification Drawer */}
      {selectedPaper && (
        <div
          className="drawer-backdrop"
          onClick={() => setSelectedPaper(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Publication source and passage verification"
        >
          <div className="source-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="panel-head">
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <span className="pmid-btn">{selectedPaper.paper_id}</span>
                <span className="pill neu">{selectedPaper.access_level.replace(/_/g, ' ')}</span>
              </div>
              <button type="button" className="btn" onClick={() => setSelectedPaper(null)}>
                Close
              </button>
            </div>

            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '24px', fontWeight: 400, lineHeight: 1.25 }}>
              {selectedPaper.title}
            </h2>

            <div className="panel-sub">
              {selectedPaper.authors?.join(', ') || 'Authors listed in Europe PMC'} ·{' '}
              {selectedPaper.year || 'n.d.'}
            </div>

            <div>
              <a
                href={selectedPaper.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
              >
                <span>Open canonical record on Europe PMC</span>
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <path d="M5 11L11 5M6 5h5v5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </a>
            </div>

            <div className="compare-strip">
              <div className="compare-cell">
                <span className="compare-label">Population</span>
                <span className="compare-val">{selectedPaper.population || 'Not specified'}</span>
              </div>
              <div className="compare-cell">
                <span className="compare-label">Study design</span>
                <span className="compare-val">{selectedPaper.study_design || 'Not specified'}</span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <strong style={{ fontSize: '14px' }}>
                Extracted claims &amp; verbatim abstract verification ({selectedPaper.evidence_records.length})
              </strong>
              {selectedPaper.evidence_records.map((er, idx) => (
                <div key={idx} className="focused-stage-card">
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    <span className="pill pos">{er.claim_type.replace(/_/g, ' ')}</span>
                    <span className="pill warn">Mechanism: {er.mechanism_status.replace(/_/g, ' ')}</span>
                  </div>
                  <p style={{ fontSize: '14px', fontWeight: 500 }}>{er.claim}</p>
                  {er.supporting_passage && (
                    <blockquote className="verbatim-quote">“{er.supporting_passage}”</blockquote>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
