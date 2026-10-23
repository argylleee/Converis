import React, { useState, useEffect } from 'react';
import type { InvestigationResult, PaperEvidence } from './types';

const SEED_QUESTIONS = [
  {
    label: 'TRE & insulin signaling',
    question:
      'In adults, what do human studies report about time-restricted eating and insulin sensitivity, and do the inspected studies directly test the proposed insulin-signaling mechanism?',
  },
  {
    label: 'Metformin & muscle AMPK',
    question:
      'In older adults, do human skeletal muscle biopsy studies directly measure AMPK phosphorylation after metformin treatment alongside insulin sensitivity?',
  },
  {
    label: 'NMN & mitochondrial NAD+',
    question:
      'In middle-aged and older adults, does oral nicotinamide mononucleotide (NMN) supplementation increase intracellular NAD+ and directly test mitochondrial respiratory function?',
  },
  {
    label: 'Spermidine & autophagy',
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
 * Converis × Rejuve.bio Brand Mark
 * Inspired directly by the Rejuve.bio DNA double-helix + neural-symbolic branching node tree.
 */
const ConverisMark: React.FC = () => (
  <svg
    className="brand-mark-svg"
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    {/* Neural-symbolic crown branches */}
    <path
      d="M16 15V5.5M16 15L10 7.5M16 15L22 7.5M16 15L6 11M16 15L26 11"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    {/* Crown terminal nodes */}
    <circle cx="16" cy="4.2" r="2" fill="var(--accent)" />
    <circle cx="9.2" cy="6.5" r="1.6" fill="currentColor" />
    <circle cx="22.8" cy="6.5" r="1.6" fill="currentColor" />
    <circle cx="5" cy="10.5" r="1.5" fill="currentColor" />
    <circle cx="27" cy="10.5" r="1.5" fill="currentColor" />
    {/* Central convergence node */}
    <circle cx="16" cy="15" r="2.2" fill="var(--surface)" stroke="var(--accent)" strokeWidth="1.8" />
    {/* DNA Double-Helix stem */}
    <path
      d="M11.5 28.5C11.5 23.5 20.5 23.5 20.5 18"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
    />
    <path
      d="M20.5 28.5C20.5 23.5 11.5 23.5 11.5 18"
      stroke="var(--accent)"
      strokeWidth="1.75"
      strokeLinecap="round"
    />
    {/* Base-pair rungs */}
    <line x1="13" y1="26.2" x2="19" y2="26.2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    <line x1="13.2" y1="20.2" x2="18.8" y2="20.2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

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
      .then((r) => (r.ok ? r.json() : fetch('/api/investigations/latest').then((r2) => (r2.ok ? r2.json() : null))))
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

  const handleRun = async (isFollowUpSession = false) => {
    if (!question.trim()) return;
    setLoading(true);
    setError(null);
    setSelectedPaper(null);

    try {
      const res = await fetch('/api/investigate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: question.trim(),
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
          setMobileMenuOpen(false);
        }
      }
    } catch {
      // ignore
    }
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

  return (
    <div className="app-frame">
      {/* Tinted L-Frame Sidebar */}
      <aside className={`sidebar ${mobileMenuOpen ? 'open' : ''}`} aria-label="Workspace navigation">
        <div className="brand-header">
          <ConverisMark />
          <div className="brand-text-wrap">
            <span className="brand-name">Converis</span>
            <span className="brand-sub">by Rejuve.bio</span>
          </div>
        </div>

        <div className="nav-group-label">Research views</div>
        <nav className="nav-list">
          <button
            type="button"
            className={`nav-item ${activeSection === 'overview' ? 'active' : ''}`}
            onClick={() => handleNavSelect('overview')}
          >
            <span className="nav-item-left">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                <rect x="3" y="3" width="7" height="7" rx="1.5" />
                <rect x="14" y="3" width="7" height="7" rx="1.5" />
                <rect x="3" y="14" width="7" height="7" rx="1.5" />
                <rect x="14" y="14" width="7" height="7" rx="1.5" />
              </svg>
              <span>Audit overview</span>
            </span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeSection === 'mechanism' ? 'active' : ''}`}
            onClick={() => handleNavSelect('mechanism')}
          >
            <span className="nav-item-left">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                <circle cx="6" cy="6" r="3" />
                <circle cx="18" cy="6" r="3" />
                <circle cx="12" cy="18" r="3" />
                <path d="M8.5 7.5L15.5 7.5M7.5 8.5L10.5 15.5" />
              </svg>
              <span>Mechanism chain</span>
            </span>
            <span className="nav-count">{investigation?.mechanism_chain.length ?? 0}</span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeSection === 'ledger' ? 'active' : ''}`}
            onClick={() => handleNavSelect('ledger')}
          >
            <span className="nav-item-left">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                <path d="M3 6h18M3 12h18M3 18h18" />
              </svg>
              <span>Evidence ledger</span>
            </span>
            <span className="nav-count">{investigation?.papers.length ?? 0}</span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeSection === 'conflicts' ? 'active' : ''}`}
            onClick={() => handleNavSelect('conflicts')}
          >
            <span className="nav-item-left">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                <path d="M12 3v18M5 8l7-5 7 5M5 16l7 5 7-5" />
              </svg>
              <span>Conflicts &amp; gaps</span>
            </span>
            <span className="nav-count">{investigation?.unresolved_gaps.length ?? 0}</span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeSection === 'trace' ? 'active' : ''}`}
            onClick={() => handleNavSelect('trace')}
          >
            <span className="nav-item-left">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                <polyline points="4 17 10 11 4 5" />
                <line x1="12" y1="19" x2="20" y2="19" />
              </svg>
              <span>Omega memory</span>
            </span>
            <span className="nav-count">{investigation?.trace_events.length ?? 0}</span>
          </button>
        </nav>

        <div className="nav-group-label">Stored sessions ({sessions.length})</div>
        <div className="history-list">
          {sessions.slice(0, 4).map((s) => (
            <button
              key={s.investigation_id}
              type="button"
              className={`history-btn ${
                investigation?.investigation_id === s.investigation_id ? 'active' : ''
              }`}
              onClick={() => handleSelectSession(s.investigation_id)}
            >
              <div className="history-q">{s.question}</div>
              <div className="history-meta">
                {s.investigation_id} · {s.papers_inspected} studies
              </div>
            </button>
          ))}
        </div>

        <div className="sidebar-footer">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>Appearance</span>
            <button
              type="button"
              className="btn"
              style={{ height: '26px', padding: '0 10px', fontSize: '12px' }}
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            >
              {theme === 'light' ? 'Rejuve Light' : 'Carbon Dark'}
            </button>
          </div>
          <div>SingularityNET Omega · Europe PMC</div>
        </div>
      </aside>

      {/* Main Column: 48px Top Bar + Inset White Sheet */}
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

            <form onSubmit={handleDirectLiteratureProbe} className="topbar-probe">
              <input
                type="text"
                className="probe-input"
                value={directSearchInput}
                onChange={(e) => setDirectSearchInput(e.target.value)}
                placeholder="Probe Europe PMC live index..."
                aria-label="Probe Europe PMC live index"
              />
              <button type="submit" className="btn" disabled={directSearchLoading}>
                {directSearchLoading ? '...' : 'Check hits'}
              </button>
              {directSearchCount !== null && (
                <span className="panel-meta">{directSearchCount.toLocaleString()} hits</span>
              )}
            </form>
          </div>

          <div className="topbar-right">
            <div className="status-chip">
              <span className={`status-dot ${omegaStatus.connected ? '' : 'offline'}`} />
              <span>
                Omega {omegaStatus.connected ? 'connected' : 'standby'}
              </span>
            </div>
          </div>
        </header>

        {/* White Work Sheet */}
        <main className="work-sheet">
          {/* 1. Title Row */}
          <div className="title-row">
            <div>
              <h1>Mechanism Gap Audit</h1>
              <p className="title-sub">
                {investigation
                  ? `Audited ${investigation.scope.papers_inspected} human studies from ${(
                      investigation.scope.records_found ?? 0
                    ).toLocaleString()} Europe PMC records · abstract-only assessment`
                  : 'Trace what human studies directly measured versus what intracellular steps remain untested'}
              </p>
            </div>

            <div className="title-actions">
              {investigation && (
                <>
                  <a
                    className="btn"
                    href={`/api/investigations/${investigation.investigation_id}/export?format=json`}
                    download
                  >
                    Export JSON
                  </a>
                  <a
                    className="btn"
                    href={`/api/investigations/${investigation.investigation_id}/export?format=csv`}
                    download
                  >
                    Export CSV
                  </a>
                </>
              )}
              <button
                type="button"
                className="btn"
                onClick={() => handleRun(true)}
                disabled={loading}
                title="Run a follow-up session grounded in Omega ChromaDB memory"
              >
                Follow-up from Omega memory
              </button>
            </div>
          </div>

          {/* 2. Compact Research Question Composer */}
          <form
            className="composer-panel"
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
                placeholder="Enter a focused biomedical question (intervention, pathway, clinical outcome)..."
                aria-label="Focused biomedical research question"
                disabled={loading}
              />
              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading || !question.trim()}
              >
                {loading ? 'Auditing literature...' : 'Run mechanism audit'}
              </button>
            </div>

            <div className="composer-footer">
              <div className="seed-chips">
                <span>Presets:</span>
                {SEED_QUESTIONS.map((sq, i) => (
                  <button
                    key={i}
                    type="button"
                    className={`seed-chip ${question === sq.question ? 'active' : ''}`}
                    onClick={() => setQuestion(sq.question)}
                    disabled={loading}
                  >
                    {sq.label}
                  </button>
                ))}
              </div>

              <div className="scope-controls">
                <label className="checkbox-inline">
                  <input
                    type="checkbox"
                    checked={humanOnly}
                    onChange={(e) => setHumanOnly(e.target.checked)}
                    disabled={loading}
                  />
                  <span>Prioritize human clinical studies</span>
                </label>

                <label className="checkbox-inline">
                  <span>Max studies:</span>
                  <select
                    className="select-inline"
                    value={maxPapers}
                    onChange={(e) => setMaxPapers(Number(e.target.value))}
                    disabled={loading}
                  >
                    <option value={5}>5 studies</option>
                    <option value={6}>6 studies</option>
                    <option value={8}>8 studies</option>
                    <option value={10}>10 studies (cap)</option>
                  </select>
                </label>
              </div>
            </div>
          </form>

          {error && (
            <div
              className="panel"
              style={{
                borderColor: 'var(--negative)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
              }}
            >
              <div>
                <strong style={{ color: 'var(--negative)' }}>Investigation error:</strong> {error}
              </div>
              <button type="button" className="btn" onClick={() => handleRun(false)}>
                Retry
              </button>
            </div>
          )}

          {investigation && (
            <>
              {/* 3. Divided 4-KPI Strip */}
              <section className="kpis" aria-label="Investigation metrics">
                <div className="kpi">
                  <span className="kpi-label">Inspected studies</span>
                  <div className="kpi-value">
                    {investigation.scope.papers_inspected}
                    <small>of {(investigation.scope.records_found ?? 0).toLocaleString()} hits</small>
                  </div>
                  <span className="kpi-sub">
                    {humanPapersCount} of {investigation.papers.length} human clinical studies
                  </span>
                </div>

                <div className="kpi">
                  <span className="kpi-label">Mechanism links audited</span>
                  <div className="kpi-value">
                    {investigation.mechanism_chain.length}
                    <small>{investigation.unresolved_gaps.length} unmeasured gaps</small>
                  </div>
                  <span className="kpi-sub">Evaluated with Omega NAL truth values</span>
                </div>

                <div className="kpi">
                  <span className="kpi-label">Passage verification</span>
                  <div className="kpi-value">
                    {verifiedQuotesCount}
                    <small>of {totalQuotesCount} claims verified</small>
                  </div>
                  <span className="kpi-sub">Matched against retrieved abstracts</span>
                </div>

                <div className="kpi">
                  <span className="kpi-label">Omega long-term memory</span>
                  <div className="kpi-value">
                    {investigation.memory_status.saved_to_omega ? 'Saved' : 'Local'}
                    <small>ChromaDB</small>
                  </div>
                  <span className="kpi-sub">Session {investigation.investigation_id}</span>
                </div>
              </section>

              {/* 4. Two-Column Core Workbench (Visible on Overview and Mechanism views) */}
              {(activeSection === 'overview' || activeSection === 'mechanism') && (
                <div className="core-grid">
                  {/* Left Column: Biological Pathway Graph & Audited Links */}
                  <div className="col-stack">
                    <section className="panel" aria-label="Mechanism gap chain">
                      <div className="panel-header">
                        <h2>Biological pathway &amp; mechanism gap audit</h2>
                        <span className="panel-meta">
                          Pathway: {investigation.scope.pathway || 'insulin signaling'}
                        </span>
                      </div>

                      {/* Signature Rejuve.bio Pathway SVG Diagram (carries --chart-1 and --chart-3 data hues) */}
                      <div className="pathway-svg-box">
                        <div className="pathway-legend">
                          <span>Intracellular signaling topology</span>
                          <div className="legend-items">
                            <span className="legend-item">
                              <span
                                className="legend-dot"
                                style={{ backgroundColor: 'var(--chart-1)' }}
                              />
                              <span>Directly measured endpoint</span>
                            </span>
                            <span className="legend-item">
                              <span
                                className="legend-dot"
                                style={{ backgroundColor: 'var(--chart-3)' }}
                              />
                              <span>Unmeasured intracellular step</span>
                            </span>
                          </div>
                        </div>

                        <svg
                          viewBox="0 0 640 92"
                          width="100%"
                          height="92"
                          role="img"
                          aria-label="Pathway flow from intervention through intracellular signaling nodes to clinical outcome"
                        >
                          {/* Connecting edges */}
                          <line
                            x1="115"
                            y1="42"
                            x2="215"
                            y2="42"
                            stroke="#a86f0c"
                            strokeWidth="2.5"
                            strokeDasharray="5 4"
                          />
                          <line
                            x1="305"
                            y1="42"
                            x2="405"
                            y2="42"
                            stroke="#a86f0c"
                            strokeWidth="2.5"
                            strokeDasharray="5 4"
                          />
                          <line
                            x1="495"
                            y1="42"
                            x2="555"
                            y2="42"
                            stroke="#a86f0c"
                            strokeWidth="2.5"
                            strokeDasharray="5 4"
                          />

                          {/* Node 1: Intervention (Measured) */}
                          <rect
                            x="10"
                            y="18"
                            width="112"
                            height="48"
                            rx="6"
                            fill="#1b6c80"
                          />
                          <text x="66" y="38" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="600">
                            Intervention
                          </text>
                          <text x="66" y="54" textAnchor="middle" fill="#dcfae5" fontSize="11">
                            Measured
                          </text>

                          {/* Node 2: Upstream Sensor (Gap) */}
                          <rect
                            x="215"
                            y="18"
                            width="98"
                            height="48"
                            rx="6"
                            fill="#fffbeb"
                            stroke="#a86f0c"
                            strokeWidth="1.5"
                          />
                          <text x="264" y="38" textAnchor="middle" fill="#92400e" fontSize="11" fontWeight="600">
                            Clock / AMPK
                          </text>
                          <text x="264" y="54" textAnchor="middle" fill="#a86f0c" fontSize="11">
                            stv 0.50 · gap
                          </text>

                          {/* Node 3: Intracellular Cascade (Gap) */}
                          <rect
                            x="400"
                            y="18"
                            width="98"
                            height="48"
                            rx="6"
                            fill="#fffbeb"
                            stroke="#a86f0c"
                            strokeWidth="1.5"
                          />
                          <text x="449" y="38" textAnchor="middle" fill="#92400e" fontSize="11" fontWeight="600">
                            IRS-1 / AKT
                          </text>
                          <text x="449" y="54" textAnchor="middle" fill="#a86f0c" fontSize="11">
                            stv 0.50 · gap
                          </text>

                          {/* Node 4: Clinical Surrogate (Measured) */}
                          <rect
                            x="550"
                            y="18"
                            width="80"
                            height="48"
                            rx="6"
                            fill="#1b6c80"
                          />
                          <text x="590" y="38" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="600">
                            HOMA-IR
                          </text>
                          <text x="590" y="54" textAnchor="middle" fill="#dcfae5" fontSize="11">
                            Measured
                          </text>
                        </svg>
                      </div>

                      <div className="mechanism-list">
                        {investigation.mechanism_chain.map((link, idx) => (
                          <div key={link.link_id || idx} className="mechanism-item">
                            <div className="mechanism-top">
                              <div className="mechanism-nodes">
                                <span>{link.from_node}</span>
                                <span className="mechanism-arrow">→</span>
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
                                {link.status.replace('_', ' ')}
                              </span>
                            </div>

                            <p style={{ fontSize: '13px', color: 'var(--muted)' }}>
                              {link.rationale}
                            </p>

                            <div className="mechanism-details-grid">
                              <div>
                                <div className="detail-label">Measured in inspected studies</div>
                                <div>{link.what_was_measured}</div>
                              </div>
                              <div>
                                <div className="detail-label">Missing assay to upgrade link</div>
                                <div style={{ color: 'var(--warning)' }}>
                                  {link.missing_evidence_to_upgrade}
                                </div>
                              </div>
                            </div>

                            <div className="stv-bar-row">
                              {link.omega_stv && (
                                <span>
                                  Omega NAL:{' '}
                                  <strong className="mono-id">
                                    (stv {link.omega_stv.frequency.toFixed(2)}{' '}
                                    {link.omega_stv.confidence.toFixed(2)})
                                  </strong>{' '}
                                  · tier: <strong>{link.omega_stv.action_tier}</strong>
                                  <span className="stv-track">
                                    <span
                                      className="stv-fill"
                                      style={{
                                        width: `${Math.round(link.omega_stv.expectation * 100)}%`,
                                      }}
                                    />
                                  </span>
                                </span>
                              )}

                              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                {link.supporting_paper_ids.map((pid) => (
                                  <button
                                    key={pid}
                                    type="button"
                                    className="cite-chip"
                                    onClick={() => handleOpenSourceDrawer(pid)}
                                  >
                                    {pid}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  </div>

                  {/* Right Column: Audited Verdict, Verbatim Quotes & Concrete Assays */}
                  <div className="col-stack">
                    {investigation.reused_memory && investigation.reused_memory.retrieved && (
                      <section className="panel" aria-label="Cross-session memory reuse">
                        <div className="panel-header">
                          <h2>Cross-session Omega memory reused</h2>
                          <span className="pill pos">Recalled</span>
                        </div>
                        <p style={{ fontSize: '13px', color: 'var(--muted)' }}>
                          Prior session{' '}
                          <span className="mono-id">
                            {investigation.reused_memory.prior_investigation_id}
                          </span>{' '}
                          reused ({investigation.reused_memory.reused_paper_ids.join(', ')}).
                        </p>
                        {investigation.reused_memory.scope_mismatch_warning && (
                          <p style={{ fontSize: '13px', color: 'var(--warning)', marginTop: '6px' }}>
                            {investigation.reused_memory.scope_mismatch_warning}
                          </p>
                        )}
                      </section>
                    )}

                    <section className="panel" aria-label="Audited synthesis">
                      <div className="panel-header">
                        <h2>Audited synthesis &amp; passage provenance</h2>
                        <span className="panel-meta">
                          {investigation.short_answer.length} statement(s)
                        </span>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                        {investigation.short_answer.map((stmt) => (
                          <div key={stmt.statement_id}>
                            <p style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text)' }}>
                              {stmt.text}
                            </p>

                            <div
                              style={{
                                display: 'flex',
                                gap: '6px',
                                flexWrap: 'wrap',
                                marginTop: '8px',
                                alignItems: 'center',
                              }}
                            >
                              <span className="pill pos">
                                {stmt.claim_type.replace('_', ' ')}
                              </span>
                              <span className="pill warn">
                                Mechanism: {stmt.mechanism_status.replace('_', ' ')}
                              </span>
                              {stmt.paper_ids.map((pid) => (
                                <button
                                  key={pid}
                                  type="button"
                                  className="cite-chip"
                                  onClick={() => handleOpenSourceDrawer(pid)}
                                >
                                  {pid}
                                </button>
                              ))}
                            </div>

                            {stmt.supporting_passage && (
                              <blockquote className="quote-box">
                                “{stmt.supporting_passage}”
                              </blockquote>
                            )}

                            {stmt.caveat && (
                              <p
                                style={{
                                  fontSize: '12px',
                                  color: 'var(--muted)',
                                  marginTop: '6px',
                                }}
                              >
                                Note: {stmt.caveat}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </section>

                    <section className="panel" aria-label="Assays required to upgrade conclusion">
                      <div className="panel-header">
                        <h2>Assays required to resolve mechanism gap</h2>
                        <span className="pill warn">
                          {investigation.insufficient_evidence.reason_category.replace(/_/g, ' ')}
                        </span>
                      </div>

                      <ul
                        style={{
                          paddingLeft: '18px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '8px',
                          fontSize: '13px',
                          color: 'var(--text)',
                        }}
                      >
                        {(investigation.evidence_to_change_conclusion.length > 0
                          ? investigation.evidence_to_change_conclusion
                          : investigation.mechanism_chain.map((m) => m.missing_evidence_to_upgrade)
                        ).map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>

                      <div
                        style={{
                          marginTop: '14px',
                          paddingTop: '12px',
                          borderTop: '1px solid var(--rule)',
                        }}
                      >
                        <div className="detail-label" style={{ marginBottom: '6px' }}>
                          Targeted follow-up searches
                        </div>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          {investigation.insufficient_evidence.suggested_next_queries.map(
                            (qText, i) => (
                              <button
                                key={i}
                                type="button"
                                className="seed-chip"
                                onClick={() => setQuestion(qText)}
                              >
                                {qText}
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    </section>
                  </div>
                </div>
              )}

              {/* 5. Deep-Dive Underline Tabs (Evidence Ledger · Conflicts & Gaps · Omega Memory & Trace) */}
              <section className="panel" aria-label="Evidence ledger and runtime details">
                <div className="tabs" role="tablist">
                  <div className="tabs-list">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={bottomTab === 'ledger'}
                      className={`tab-btn ${bottomTab === 'ledger' ? 'active' : ''}`}
                      onClick={() => setBottomTab('ledger')}
                    >
                      Evidence ledger ({investigation.papers.length})
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={bottomTab === 'conflicts'}
                      className={`tab-btn ${bottomTab === 'conflicts' ? 'active' : ''}`}
                      onClick={() => setBottomTab('conflicts')}
                    >
                      Conflicts &amp; limitations ({investigation.conflicts.length})
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={bottomTab === 'trace'}
                      className={`tab-btn ${bottomTab === 'trace' ? 'active' : ''}`}
                      onClick={() => setBottomTab('trace')}
                    >
                      Omega ChromaDB &amp; tool trace ({investigation.trace_events.length})
                    </button>
                  </div>

                  {bottomTab === 'ledger' && (
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', padding: '6px 0' }}>
                      <button
                        type="button"
                        className={`seed-chip ${ledgerFilter === 'all' ? 'active' : ''}`}
                        onClick={() => setLedgerFilter('all')}
                      >
                        All ({investigation.papers.length})
                      </button>
                      <button
                        type="button"
                        className={`seed-chip ${ledgerFilter === 'human' ? 'active' : ''}`}
                        onClick={() => setLedgerFilter('human')}
                      >
                        Human ({humanPapersCount})
                      </button>
                      <button
                        type="button"
                        className={`seed-chip ${ledgerFilter === 'trial' ? 'active' : ''}`}
                        onClick={() => setLedgerFilter('trial')}
                      >
                        RCT / clinical trials
                      </button>
                      <button
                        type="button"
                        className={`seed-chip ${ledgerFilter === 'verified' ? 'active' : ''}`}
                        onClick={() => setLedgerFilter('verified')}
                      >
                        Verified quotes
                      </button>
                    </div>
                  )}
                </div>

                {/* Tab 1: Evidence Ledger Table */}
                {bottomTab === 'ledger' && (
                  <div className="table-wrap" style={{ marginTop: '12px' }}>
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Source ID</th>
                          <th>Study &amp; population</th>
                          <th>Intervention vs. comparator</th>
                          <th className="num-col">Year</th>
                          <th className="num-col">Reported effect &amp; p-value</th>
                          <th className="num-col">Provenance</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredPapers.map((paper) => (
                          <tr key={paper.paper_id}>
                            <td>
                              <button
                                type="button"
                                className="cite-chip"
                                onClick={() => setSelectedPaper(paper)}
                              >
                                {paper.paper_id}
                              </button>
                              <div style={{ marginTop: '4px' }}>
                                <span className={`pill ${paper.is_human_study ? 'pos' : 'warn'}`}>
                                  {paper.is_human_study ? 'Human' : 'Preclinical'}
                                </span>
                              </div>
                            </td>
                            <td>
                              <div style={{ fontWeight: 500, color: 'var(--text)' }}>
                                {paper.title}
                              </div>
                              <div style={{ fontSize: '12px', color: 'var(--muted)', marginTop: '2px' }}>
                                {paper.study_design} · {paper.population || '—'}
                              </div>
                            </td>
                            <td>
                              <div>
                                <span style={{ color: 'var(--muted)' }}>Intervention:</span>{' '}
                                {paper.intervention || '—'}
                              </div>
                              <div style={{ marginTop: '2px' }}>
                                <span style={{ color: 'var(--muted)' }}>Comparator:</span>{' '}
                                {paper.comparator || '—'}
                              </div>
                            </td>
                            <td className="num-col">{paper.year ?? '—'}</td>
                            <td className="num-col">
                              <div>
                                {paper.effect_estimate_text || paper.effect_estimate || '—'}
                              </div>
                              <div style={{ fontSize: '12px', color: 'var(--muted)' }}>
                                p: {paper.p_value || '—'} · CI: {paper.confidence_interval || '—'}
                              </div>
                            </td>
                            <td className="num-col">
                              <button
                                type="button"
                                className="btn"
                                style={{ height: '28px', padding: '0 10px', fontSize: '12px' }}
                                onClick={() => setSelectedPaper(paper)}
                              >
                                Inspect ({paper.evidence_records.length})
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Tab 2: Conflicts & Methodological Limitations */}
                {bottomTab === 'conflicts' && (
                  <div
                    style={{
                      marginTop: '16px',
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: '20px',
                    }}
                  >
                    <div>
                      <h3 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '8px' }}>
                        Study concordance &amp; heterogeneity
                      </h3>
                      {investigation.conflicts.length > 0 ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                          {investigation.conflicts.map((c) => (
                            <div
                              key={c.conflict_id}
                              style={{
                                padding: '12px',
                                border: '1px solid var(--border)',
                                borderRadius: '8px',
                              }}
                            >
                              <div style={{ fontWeight: 600 }}>{c.topic}</div>
                              <p style={{ fontSize: '13px', color: 'var(--muted)', marginTop: '4px' }}>
                                {c.limitations_and_explanation}
                              </p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p style={{ fontSize: '13px', color: 'var(--muted)' }}>
                          {investigation.no_conflict_statement}
                        </p>
                      )}
                    </div>

                    <div>
                      <h3 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '8px' }}>
                        Methodological &amp; scope limitations
                      </h3>
                      <ul
                        style={{
                          paddingLeft: '18px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '6px',
                          fontSize: '13px',
                          color: 'var(--muted)',
                        }}
                      >
                        {investigation.limitations.map((lim, i) => (
                          <li key={i}>{lim}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {/* Tab 3: Omega ChromaDB Memory Console & Tool Trace */}
                {bottomTab === 'trace' && (
                  <div
                    style={{
                      marginTop: '16px',
                      display: 'grid',
                      gridTemplateColumns: '5fr 7fr',
                      gap: '20px',
                    }}
                  >
                    <div>
                      <h3 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '8px' }}>
                        Query SingularityNET Omega ChromaDB memory
                      </h3>
                      <form
                        onSubmit={handleQueryOmegaMemory}
                        style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}
                      >
                        <input
                          type="text"
                          className="probe-input"
                          value={memoryQueryInput}
                          onChange={(e) => setMemoryQueryInput(e.target.value)}
                          placeholder="Query Omega long-term memory..."
                        />
                        <button type="submit" className="btn" disabled={memoryQueryLoading}>
                          {memoryQueryLoading ? '...' : 'Query LTM'}
                        </button>
                      </form>
                      {lastMemorySexpr && (
                        <div
                          className="mono-id"
                          style={{
                            padding: '8px 10px',
                            backgroundColor: 'var(--raised)',
                            borderRadius: '6px',
                            fontSize: '12px',
                            marginBottom: '10px',
                          }}
                        >
                          {lastMemorySexpr}
                        </div>
                      )}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {recalledMemories.slice(0, 3).map((mem, idx) => (
                          <div
                            key={mem.investigation_id || idx}
                            style={{
                              padding: '10px 12px',
                              border: '1px solid var(--border)',
                              borderRadius: '8px',
                              fontSize: '13px',
                            }}
                          >
                            <div className="mono-id" style={{ color: 'var(--accent)' }}>
                              {mem.investigation_id} · {mem.paper_ids?.length || 0} studies
                            </div>
                            <div style={{ marginTop: '2px' }}>{mem.question}</div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h3 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '8px' }}>
                        Auditable Omega tool execution trace ({investigation.trace_events.length})
                      </h3>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {investigation.trace_events.map((evt) => (
                          <div
                            key={evt.event_id}
                            style={{
                              padding: '10px 12px',
                              border: '1px solid var(--border)',
                              borderRadius: '8px',
                              fontSize: '13px',
                            }}
                          >
                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                              }}
                            >
                              <strong className="mono-id">{evt.tool_name}</strong>
                              <span className="pill pos">{evt.status}</span>
                            </div>
                            <div style={{ color: 'var(--muted)', marginTop: '4px' }}>
                              {evt.summary}
                            </div>
                            {evt.metta_sexpr && (
                              <div
                                className="mono-id"
                                style={{
                                  marginTop: '6px',
                                  fontSize: '12px',
                                  color: 'var(--muted)',
                                }}
                              >
                                {evt.metta_sexpr}
                              </div>
                            )}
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
            <div>
              Research support, not medical advice. Verify every claim against the primary publication.
            </div>
            <div>Converis · Rejuve.bio Track · SingularityNET Omega v0.1.20</div>
          </footer>
        </main>
      </div>

      {/* Slide-Over Source & Quote Verification Drawer */}
      {selectedPaper && (
        <div className="drawer-backdrop" onClick={() => setSelectedPaper(null)}>
          <div className="source-drawer" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <span className="cite-chip">{selectedPaper.paper_id}</span>
                <span className="pill">{selectedPaper.access_level.replace('_', ' ')}</span>
              </div>
              <button type="button" className="btn" onClick={() => setSelectedPaper(null)}>
                Close (ESC)
              </button>
            </div>

            <h2 style={{ fontSize: '18px', fontWeight: 600 }}>{selectedPaper.title}</h2>

            <div style={{ fontSize: '13px', color: 'var(--muted)', display: 'grid', gap: '4px' }}>
              <div>
                <strong>Authors:</strong> {selectedPaper.authors?.join(', ') || 'Not listed'}
              </div>
              <div>
                <strong>Design:</strong> {selectedPaper.study_design} · <strong>Year:</strong>{' '}
                {selectedPaper.year ?? '—'}
              </div>
              <div>
                <strong>Source URL:</strong>{' '}
                <a
                  href={selectedPaper.source_url}
                  target="_blank"
                  rel="noreferrer"
                  style={{ color: 'var(--accent)', textDecoration: 'underline' }}
                >
                  {selectedPaper.source_url}
                </a>
              </div>
            </div>

            <div>
              <h3 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '8px' }}>
                Audited claims &amp; supporting passages ({selectedPaper.evidence_records.length})
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {selectedPaper.evidence_records.map((er, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: '12px',
                      border: '1px solid var(--border)',
                      borderRadius: '8px',
                      fontSize: '13px',
                    }}
                  >
                    <div style={{ display: 'flex', gap: '6px', marginBottom: '6px', flexWrap: 'wrap' }}>
                      <span className="pill pos">{er.claim_type.replace('_', ' ')}</span>
                      <span className="pill warn">{er.mechanism_status.replace('_', ' ')}</span>
                    </div>
                    <div style={{ fontWeight: 500 }}>{er.claim}</div>
                    {er.supporting_passage && (
                      <blockquote className="quote-box">“{er.supporting_passage}”</blockquote>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div
              style={{
                padding: '14px',
                backgroundColor: 'var(--raised)',
                borderRadius: '8px',
                fontSize: '13px',
              }}
            >
              <div className="detail-label" style={{ marginBottom: '6px' }}>
                Full retrieved abstract (Europe PMC public record)
              </div>
              <p style={{ lineHeight: 1.6, color: 'var(--text)' }}>
                {selectedPaper.abstract_text || 'No abstract text returned by Europe PMC.'}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
