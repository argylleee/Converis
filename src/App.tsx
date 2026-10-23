import React, { useState, useEffect } from 'react';
import {
  InvestigationResult,
  PaperEvidence,
} from './types';

const SEED_QUESTIONS = [
  {
    label: 'TRE & Insulin Signaling (Human RCTs)',
    question:
      'In adults, what do human studies report about time-restricted eating and insulin sensitivity, and do the inspected studies directly test the proposed insulin-signaling mechanism?',
  },
  {
    label: 'Metformin & Muscle AMPK Phosphorylation',
    question:
      'What clinical and molecular evidence evaluates metformin activation of AMPK in skeletal muscle in adults with type 2 diabetes?',
  },
  {
    label: 'NMN, NAD+ & Mitochondrial Function',
    question:
      'Does nicotinamide mononucleotide (NMN) increase NAD+ levels and improve mitochondrial function in healthy older adults, and what remains an unverified hypothesis?',
  },
  {
    label: 'Spermidine & Autophagy in Aging',
    question:
      'In older adults, does oral spermidine supplementation induce peripheral blood autophagy and improve cognitive or cardiometabolic outcomes?',
  },
];

type DesignMode = 'data-terminal' | 'true-black-flat' | 'editorial-clinical';
type ViewMode = 'overview' | 'mechanism' | 'synthesis' | 'ledger' | 'conflicts' | 'trace';
type LedgerFilter = 'all' | 'human' | 'trial' | 'verified';

interface RecentInvestigationSummary {
  investigation_id: string;
  session_id: string;
  question: string;
  papers_inspected: number;
  unresolved_gaps_count: number;
  saved_to_omega: boolean;
  created_at: string;
}

interface RecalledOmegaMemory {
  investigation_id: string;
  question: string;
  paper_ids: string[];
  unresolved_gaps: string[];
  last_updated: string;
}

export const App: React.FC = () => {
  const [designMode, setDesignMode] = useState<DesignMode>('data-terminal');
  const [activeView, setActiveView] = useState<ViewMode>('overview');
  const [ledgerFilter, setLedgerFilter] = useState<LedgerFilter>('all');

  const [question, setQuestion] = useState<string>(SEED_QUESTIONS[0].question);
  const [humanOnly, setHumanOnly] = useState<boolean>(true);
  const [maxPapers, setMaxPapers] = useState<number>(6);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [investigation, setInvestigation] = useState<InvestigationResult | null>(null);
  const [selectedPaper, setSelectedPaper] = useState<PaperEvidence | null>(null);
  const [recentList, setRecentList] = useState<RecentInvestigationSummary[]>([]);

  // Interactive Omega Memory Console State
  const [memoryQueryInput, setMemoryQueryInput] = useState<string>('insulin signaling mechanism gap');
  const [memoryQueryLoading, setMemoryQueryLoading] = useState<boolean>(false);
  const [recalledMemories, setRecalledMemories] = useState<RecalledOmegaMemory[]>([]);
  const [lastMemorySexpr, setLastMemorySexpr] = useState<string | null>(null);

  // Direct Europe PMC Tool Tester State
  const [directSearchInput, setDirectSearchInput] = useState<string>('time restricted eating HOMA-IR');
  const [directSearchCount, setDirectSearchCount] = useState<number | null>(null);
  const [directSearchLoading, setDirectSearchLoading] = useState<boolean>(false);

  const [omegaStatus, setOmegaStatus] = useState<{
    connected: boolean;
    container_running: boolean;
    version: string | null;
  }>({ connected: false, container_running: false, version: null });

  // Apply design mode attribute to document root
  useEffect(() => {
    document.documentElement.setAttribute('data-design', designMode);
  }, [designMode]);

  // Close drawer on Escape key
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedPaper(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Load status, latest verified investigation, and Omega ChromaDB memories on mount
  useEffect(() => {
    fetch('/api/status')
      .then((res) => res.json())
      .then((data) => {
        if (data.ok) {
          if (data.omega) {
            setOmegaStatus({
              connected: Boolean(data.omega.ws_connected || data.omega.container_running),
              container_running: Boolean(data.omega.container_running),
              version: data.omega.version || 'v0.1.20',
            });
          }
          if (Array.isArray(data.recent_investigations)) {
            setRecentList(data.recent_investigations);
          }
        }
      })
      .catch(() => {});

    fetch('/api/investigations/latest')
      .then((res) => res.json())
      .then((data) => {
        if (data.ok && data.investigation) {
          setInvestigation(data.investigation);
        }
      })
      .catch(() => {});

    fetch('/api/memory/query', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: 'insulin sensitivity mechanism gap' }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.ok && Array.isArray(data.matched_memories)) {
          setRecalledMemories(data.matched_memories);
          setLastMemorySexpr(data.sexpr || null);
        }
      })
      .catch(() => {});
  }, []);

  const refreshStatusAndHistory = () => {
    fetch('/api/status')
      .then((res) => res.json())
      .then((data) => {
        if (data.ok && Array.isArray(data.recent_investigations)) {
          setRecentList(data.recent_investigations);
        }
      })
      .catch(() => {});
  };

  const handleLoadInvestigationById = async (id: string) => {
    try {
      const res = await fetch(`/api/investigations/${id}`);
      const data = await res.json();
      if (data.ok && data.investigation) {
        setInvestigation(data.investigation);
        setQuestion(data.investigation.question);
        setError(null);
      }
    } catch {
      // ignore
    }
  };

  const handleRun = async (continuePrevious = false) => {
    if (!question.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/investigate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          human_studies_prioritized: humanOnly,
          max_papers: maxPapers,
          continue_previous_session: continuePrevious,
        }),
      });
      const data = await res.json();
      if (!data.ok) {
        throw new Error(data.error || 'Investigation failed');
      }
      setInvestigation(data.investigation);
      if (data.investigation.omega_runtime) {
        setOmegaStatus({
          connected: data.investigation.omega_runtime.connected,
          container_running: data.investigation.omega_runtime.container_status === 'running',
          version: data.investigation.omega_runtime.version,
        });
      }
      refreshStatusAndHistory();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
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
        body: JSON.stringify({ query: memoryQueryInput }),
      });
      const data = await res.json();
      if (data.ok) {
        setRecalledMemories(data.matched_memories || []);
        setLastMemorySexpr(data.sexpr || null);
      }
    } catch {
      // ignore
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
          query: directSearchInput,
          human_studies_priority: humanOnly,
          max_records: 5,
        }),
      });
      const data = await res.json();
      if (data.ok && data.result) {
        setDirectSearchCount(data.result.hit_count);
      }
    } catch {
      // ignore
    } finally {
      setDirectSearchLoading(false);
    }
  };

  const handleOpenSourceDrawer = (paperId: string) => {
    if (!investigation) return;
    const found = investigation.papers.find((p) => p.paper_id === paperId);
    if (found) {
      setSelectedPaper(found);
    }
  };

  const filteredPapers = (investigation?.papers || []).filter((p) => {
    if (ledgerFilter === 'human') return p.is_human_study !== false;
    if (ledgerFilter === 'trial') {
      const d = (p.study_design || '').toLowerCase();
      return d.includes('trial') || d.includes('rct');
    }
    if (ledgerFilter === 'verified') {
      return p.evidence_records.some(
        (r) => r.source_support_status === 'abstract_supported' || r.source_support_status === 'full_text_supported'
      );
    }
    return true;
  });

  const verifiedQuotesCount = (investigation?.papers || []).reduce(
    (acc, p) =>
      acc +
      p.evidence_records.filter(
        (r) => r.source_support_status === 'abstract_supported' || r.source_support_status === 'full_text_supported'
      ).length,
    0
  );

  const totalQuotesCount = (investigation?.papers || []).reduce(
    (acc, p) => acc + p.evidence_records.length,
    0
  );

  const humanPapersCount = (investigation?.papers || []).filter((p) => p.is_human_study !== false).length;

  const pipelineSteps = [
    { num: '01', name: 'PICOT Scope', done: Boolean(investigation) },
    { num: '02', name: 'Europe PMC Search', done: Boolean(investigation) },
    { num: '03', name: 'Human Priority', done: Boolean(investigation) },
    { num: '04', name: 'Claim Extraction', done: Boolean(investigation) },
    { num: '05', name: 'Quote Verification', done: Boolean(investigation) },
    { num: '06', name: 'Mechanism Audit', done: Boolean(investigation) },
    { num: '07', name: 'Omega NAL (stv)', done: Boolean(investigation) },
    { num: '08', name: 'ChromaDB Save', done: Boolean(investigation?.memory_status?.saved_to_omega) },
  ];

  return (
    <div className="app-shell">
      {/* Ruled T-Frame Labelled Navigation Sidebar */}
      <aside className="nav-sidebar" aria-label="Workbench Navigation">
        <div className="sidebar-brand">
          <div className="brand-mark" title="Converis — Mechanism Gap Auditor">
            CV
          </div>
          <div className="brand-text-wrap">
            <span className="brand-title">CONVERIS</span>
            <span className="brand-sub">Mechanism Gap Auditor</span>
          </div>
        </div>

        <div className="nav-group-label">WORKBENCH VIEWS</div>
        <button
          className={`nav-item ${activeView === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveView('overview')}
        >
          <span className="nav-item-left">
            <span>Full Workbench</span>
          </span>
          <span className="nav-count">ALL</span>
        </button>
        <button
          className={`nav-item ${activeView === 'mechanism' ? 'active' : ''}`}
          onClick={() => setActiveView('mechanism')}
        >
          <span className="nav-item-left">
            <span>Mechanism Gap Chain</span>
          </span>
          <span className="nav-count">{investigation?.mechanism_chain.length ?? 0}</span>
        </button>
        <button
          className={`nav-item ${activeView === 'synthesis' ? 'active' : ''}`}
          onClick={() => setActiveView('synthesis')}
        >
          <span className="nav-item-left">
            <span>Synthesized Claims</span>
          </span>
          <span className="nav-count">{investigation?.short_answer.length ?? 0}</span>
        </button>
        <button
          className={`nav-item ${activeView === 'ledger' ? 'active' : ''}`}
          onClick={() => setActiveView('ledger')}
        >
          <span className="nav-item-left">
            <span>Evidence Ledger</span>
          </span>
          <span className="nav-count">{investigation?.papers.length ?? 0}</span>
        </button>
        <button
          className={`nav-item ${activeView === 'conflicts' ? 'active' : ''}`}
          onClick={() => setActiveView('conflicts')}
        >
          <span className="nav-item-left">
            <span>Conflicts & Gaps</span>
          </span>
          <span className="nav-count">{investigation?.unresolved_gaps.length ?? 0}</span>
        </button>
        <button
          className={`nav-item ${activeView === 'trace' ? 'active' : ''}`}
          onClick={() => setActiveView('trace')}
        >
          <span className="nav-item-left">
            <span>Omega LTM & Trace</span>
          </span>
          <span className="nav-count">{investigation?.trace_events.length ?? 0}</span>
        </button>

        <div className="nav-divider" />

        <div className="nav-group-label">STORED INVESTIGATIONS ({recentList.length})</div>
        <div className="history-list">
          {recentList.length === 0 && (
            <div style={{ fontSize: '11px', color: 'var(--muted)', padding: '4px 8px' }}>
              No saved sessions yet.
            </div>
          )}
          {recentList.slice(0, 5).map((item) => (
            <button
              key={item.investigation_id}
              type="button"
              className={`history-item ${investigation?.investigation_id === item.investigation_id ? 'active' : ''}`}
              onClick={() => handleLoadInvestigationById(item.investigation_id)}
            >
              <div className="history-q">{item.question}</div>
              <div className="history-meta">
                {item.investigation_id} · {item.papers_inspected} papers · {item.saved_to_omega ? 'LTM SAVED' : 'local'}
              </div>
            </button>
          ))}
        </div>

        <div className="rail-spacer" />

        <div className="nav-divider" />
        <div style={{ padding: '4px 8px', fontSize: '11px', color: 'var(--muted)', fontFamily: 'var(--font-mono)' }}>
          <div>RUNTIME: SingularityNET Omega</div>
          <div>IMAGE: omega:v0.1.20</div>
          <div>SOURCE: Europe PMC REST</div>
        </div>
      </aside>

      {/* Main Workspace Column */}
      <div className="workspace-column">
        {/* Top Header */}
        <header className="top-header">
          <div className="header-left">
            <h1 className="wordmark">CONVERIS · MECHANISM GAP AUDITOR</h1>
            <span className="wordmark-sub">Rejuve.bio Biomedical Literature Track</span>
          </div>

          <div className="header-right">
            {/* Live Design Direction Switcher */}
            <div className="design-switcher" role="group" aria-label="UI Design Direction">
              <button
                type="button"
                className={`design-btn ${designMode === 'data-terminal' ? 'active' : ''}`}
                onClick={() => setDesignMode('data-terminal')}
                title="Data Terminal (Carbon #0B0D0E + 1px Teal Accent)"
              >
                Data Terminal
              </button>
              <button
                type="button"
                className={`design-btn ${designMode === 'true-black-flat' ? 'active' : ''}`}
                onClick={() => setDesignMode('true-black-flat')}
                title="True-Black Flat (Obsidian #000 + Lightness Elevation)"
              >
                True-Black
              </button>
              <button
                type="button"
                className={`design-btn ${designMode === 'editorial-clinical' ? 'active' : ''}`}
                onClick={() => setDesignMode('editorial-clinical')}
                title="Editorial Clinical (Daylight Paper #F4F6F5 + Journal Ink)"
              >
                Editorial Light
              </button>
            </div>

            <div className="status-badge">
              <span className={`status-dot ${omegaStatus.connected ? 'online' : 'offline'}`} />
              <span>
                OMEGA {omegaStatus.connected ? 'CONNECTED' : 'STANDBY'}{' '}
                {omegaStatus.version ? `(${omegaStatus.version.replace('Omega version=', '')})` : ''}
              </span>
            </div>

            <div className="disclaimer-pill">Research Support · Not Medical Advice</div>
          </div>
        </header>

        {/* Main Canvas */}
        <main className="main-canvas">
          {/* 1. Research Brief Form & Session Controls */}
          <section className="brief-card" aria-label="Research Brief Form">
            <div className="brief-header">
              <div>
                <h2 className="page-title">Investigate a Biological Claim & Audit Mechanism Gaps</h2>
                <p className="page-subtitle">
                  Trace what human studies directly measured, what authors proposed, and which intracellular links remain untested.
                </p>
              </div>
              <div className="session-controls">
                <button
                  type="button"
                  className="btn"
                  onClick={() => handleRun(true)}
                  disabled={loading}
                  title="Start a genuinely new session that queries native Omega ChromaDB memory for prior unresolved gaps"
                >
                  Follow-Up via Omega Memory (New Session)
                </button>
                {investigation && (
                  <>
                    <a
                      className="btn"
                      href={`/api/investigations/${investigation.investigation_id}/export?format=json`}
                      download
                      title="Export complete evidence trail as JSON"
                    >
                      Export JSON
                    </a>
                    <a
                      className="btn"
                      href={`/api/investigations/${investigation.investigation_id}/export?format=csv`}
                      download
                      title="Export evidence ledger as CSV"
                    >
                      Export CSV
                    </a>
                  </>
                )}
              </div>
            </div>

            <form
              className="question-form"
              onSubmit={(e) => {
                e.preventDefault();
                handleRun(false);
              }}
            >
              <div className="field-label">
                <label htmlFor="question-input">
                  Focused Biomedical Question (Intervention · Target Pathway · Clinical Outcome)
                </label>
                <span style={{ fontFamily: 'var(--font-mono)' }}>
                  Cap: ≤10 papers · Provider: Europe PMC · Memory: Omega ChromaDB
                </span>
              </div>
              <textarea
                id="question-input"
                className="question-textarea"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Enter an intervention, target pathway, and outcome..."
                disabled={loading}
              />

              <div className="form-controls-row">
                <div className="filter-group">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={humanOnly}
                      onChange={(e) => setHumanOnly(e.target.checked)}
                      disabled={loading}
                    />
                    <span>Prioritize Human Clinical Studies</span>
                  </label>

                  <span>
                    Max Inspected Papers:{' '}
                    <select
                      value={maxPapers}
                      onChange={(e) => setMaxPapers(Number(e.target.value))}
                      disabled={loading}
                      style={{
                        background: 'var(--bg)',
                        border: '1px solid var(--border)',
                        padding: '3px 8px',
                        fontFamily: 'var(--font-mono)',
                      }}
                    >
                      <option value={5}>5 Papers</option>
                      <option value={6}>6 Papers</option>
                      <option value={8}>8 Papers</option>
                      <option value={10}>10 Papers (Hard Cap)</option>
                    </select>
                  </span>
                </div>

                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={loading || !question.trim()}
                  >
                    {loading ? 'Auditing Literature & Omega AtomSpace...' : 'Run Mechanism Audit'}
                  </button>
                </div>
              </div>

              <div className="preset-strip">
                <span style={{ fontSize: '11px', color: 'var(--muted)', fontFamily: 'var(--font-mono)' }}>
                  SEED INVESTIGATIONS:
                </span>
                {SEED_QUESTIONS.map((sq, i) => (
                  <button
                    key={i}
                    type="button"
                    className={`preset-tag ${question === sq.question ? 'active' : ''}`}
                    onClick={() => setQuestion(sq.question)}
                    disabled={loading}
                  >
                    {sq.label}
                  </button>
                ))}
              </div>
            </form>
          </section>

          {/* 2. 8-Stage Real-Time Pipeline Status Strip */}
          <div className="pipeline-bar" role="region" aria-label="Investigation Pipeline Stages">
            {pipelineSteps.map((st) => (
              <div
                key={st.num}
                className={`pipeline-step ${loading ? 'running' : st.done ? 'done' : ''}`}
              >
                <span className="pipeline-step-num">{st.num}</span>
                <span style={{ fontWeight: 500 }}>{st.name}</span>
                <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono)' }}>
                  {loading ? 'RUNNING...' : st.done ? 'VERIFIED' : 'READY'}
                </span>
              </div>
            ))}
          </div>

          {error && (
            <div
              style={{
                padding: '12px 16px',
                background: 'var(--surface)',
                border: '1px solid var(--error)',
                color: 'var(--error)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <strong>Investigation Error:</strong> {error}
              </div>
              <button type="button" className="btn" onClick={() => handleRun(false)}>
                Retry Investigation
              </button>
            </div>
          )}

          {/* 3. Main Results Workbench */}
          {investigation && (
            <>
              {/* 5-Cell Data-Terminal KPI Strip */}
              <div className="kpi-strip" role="region" aria-label="Investigation Scope Metrics">
                <div className="kpi-cell">
                  <span className="kpi-label">Papers Inspected</span>
                  <span className="kpi-value">
                    {investigation.scope.papers_inspected}
                    <span className="kpi-unit">/ {investigation.scope.records_found ?? 0} Europe PMC hits</span>
                  </span>
                  <span className="kpi-sub">Hard cap ≤10 · Query-bounded</span>
                </div>
                <div className="kpi-cell">
                  <span className="kpi-label">Human Evidence Priority</span>
                  <span className="kpi-value">
                    {humanPapersCount}/{investigation.papers.length}
                    <span className="kpi-unit">human studies</span>
                  </span>
                  <span className="kpi-sub">
                    {investigation.scope.human_studies_prioritized
                      ? 'Human clinical prioritized first'
                      : 'All species included'}
                  </span>
                </div>
                <div className="kpi-cell">
                  <span className="kpi-label">Mechanism Gap Audit</span>
                  <span className="kpi-value" style={{ color: 'var(--amber)' }}>
                    {investigation.unresolved_gaps.length}
                    <span className="kpi-unit">
                      unverified / {investigation.mechanism_chain.length} links
                    </span>
                  </span>
                  <span className="kpi-sub">Audited via Omega NAL (stv f c)</span>
                </div>
                <div className="kpi-cell">
                  <span className="kpi-label">Quote Provenance</span>
                  <span className="kpi-value">
                    {verifiedQuotesCount}/{totalQuotesCount}
                    <span className="kpi-unit">passages verified</span>
                  </span>
                  <span className="kpi-sub">Abstract-only boundaries enforced</span>
                </div>
                <div className="kpi-cell">
                  <span className="kpi-label">Omega Long-Term Memory</span>
                  <span
                    className="kpi-value"
                    style={{
                      color: investigation.memory_status.saved_to_omega ? 'var(--teal)' : 'var(--amber)',
                    }}
                  >
                    {investigation.memory_status.saved_to_omega ? 'SAVED' : 'LOCAL'}
                    <span className="kpi-unit">ChromaDB</span>
                  </span>
                  <span className="kpi-sub">ID: {investigation.investigation_id}</span>
                </div>
              </div>

              {/* View Mode Underline Tabs */}
              <div className="section-tabs" role="tablist">
                <div className="tabs-left">
                  <button
                    className={`tab-btn ${activeView === 'overview' ? 'active' : ''}`}
                    onClick={() => setActiveView('overview')}
                    role="tab"
                    aria-selected={activeView === 'overview'}
                  >
                    Full Workbench (All 4 Pillars)
                  </button>
                  <button
                    className={`tab-btn ${activeView === 'mechanism' ? 'active' : ''}`}
                    onClick={() => setActiveView('mechanism')}
                    role="tab"
                    aria-selected={activeView === 'mechanism'}
                  >
                    1. Mechanism Gap Auditor ({investigation.mechanism_chain.length})
                  </button>
                  <button
                    className={`tab-btn ${activeView === 'synthesis' ? 'active' : ''}`}
                    onClick={() => setActiveView('synthesis')}
                    role="tab"
                    aria-selected={activeView === 'synthesis'}
                  >
                    2. Claim Synthesis ({investigation.short_answer.length})
                  </button>
                  <button
                    className={`tab-btn ${activeView === 'ledger' ? 'active' : ''}`}
                    onClick={() => setActiveView('ledger')}
                    role="tab"
                    aria-selected={activeView === 'ledger'}
                  >
                    3. Evidence Ledger ({investigation.papers.length})
                  </button>
                  <button
                    className={`tab-btn ${activeView === 'conflicts' ? 'active' : ''}`}
                    onClick={() => setActiveView('conflicts')}
                    role="tab"
                    aria-selected={activeView === 'conflicts'}
                  >
                    4. Conflicts & Insufficiency ({investigation.conflicts.length})
                  </button>
                  <button
                    className={`tab-btn ${activeView === 'trace' ? 'active' : ''}`}
                    onClick={() => setActiveView('trace')}
                    role="tab"
                    aria-selected={activeView === 'trace'}
                  >
                    5. Omega LTM & Tool Trace ({investigation.trace_events.length})
                  </button>
                </div>

                <div style={{ fontSize: '11px', color: 'var(--muted)', fontFamily: 'var(--font-mono)', padding: '6px 0' }}>
                  Click any [PMID/PMC] chip or row to open Source & Quote Inspector ↗
                </div>
              </div>

              {/* Two-Column Workbench Grid */}
              <div className={`workspace-grid ${activeView === 'ledger' ? 'full-width' : ''}`}>
                <div className="primary-column">
                  {/* PILLAR 1: MECHANISM GAP AUDITOR (Visible in 'overview' and 'mechanism') */}
                  {(activeView === 'overview' || activeView === 'mechanism') && (
                    <section className="panel" aria-label="Mechanism Gap Auditor">
                      <div className="panel-header">
                        <div>
                          <span className="panel-title">
                            Pillar 1 · Biological Mechanism Gap Auditor & Omega NAL Truth Chain
                          </span>
                          <div style={{ fontSize: '12px', color: 'var(--secondary)' }}>
                            Audits whether inspected human studies directly measured each intracellular signaling step or only measured downstream clinical surrogates.
                          </div>
                        </div>
                        <span className="panel-meta">
                          Pathway: {investigation.scope.pathway || 'Target Signaling Pathway'}
                        </span>
                      </div>

                      {/* Visual Pathway Flow Diagram */}
                      <div className="pathway-flow-banner">
                        {investigation.mechanism_chain.map((link, idx) => (
                          <div
                            key={link.link_id || idx}
                            className={`pathway-step-node ${
                              link.status === 'directly_tested' ? 'tested-node' : 'gap-node'
                            }`}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--muted)' }}>
                                STEP 0{idx + 1}
                              </span>
                              <span
                                className={`badge ${
                                  link.status === 'directly_tested'
                                    ? 'badge-tested'
                                    : link.status === 'indirectly_supported'
                                    ? 'badge-indirect'
                                    : 'badge-hypothesis'
                                }`}
                              >
                                {link.status.toUpperCase().replace('_', ' ')}
                              </span>
                            </div>
                            <div style={{ fontWeight: 600, fontSize: '13px', marginTop: '2px' }}>
                              {link.from_node} → {link.to_node}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--secondary)' }}>
                              {link.proposed_relationship}
                            </div>
                            {link.omega_stv && (
                              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--teal)', marginTop: '2px' }}>
                                (stv {link.omega_stv.frequency.toFixed(2)} {link.omega_stv.confidence.toFixed(2)}) · {link.omega_stv.action_tier}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>

                      {/* Detailed Mechanism Cards */}
                      <div className="mechanism-chain-list">
                        {investigation.mechanism_chain.map((link, idx) => (
                          <div
                            key={link.link_id || idx}
                            className="mechanism-card"
                            onClick={() =>
                              link.supporting_paper_ids[0] &&
                              handleOpenSourceDrawer(link.supporting_paper_ids[0])
                            }
                          >
                            <div className="mechanism-nodes">
                              <span className="node-box">{link.from_node}</span>
                              <span className="node-arrow">──[{link.proposed_relationship}]──▶</span>
                              <span className="node-box">{link.to_node}</span>
                              <span
                                className={`badge ${
                                  link.status === 'directly_tested'
                                    ? 'badge-tested'
                                    : link.status === 'indirectly_supported'
                                    ? 'badge-indirect'
                                    : link.status === 'hypothesized'
                                    ? 'badge-hypothesis'
                                    : link.status === 'contradicted'
                                    ? 'badge-contradicted'
                                    : 'badge-unresolved'
                                }`}
                              >
                                {link.status.toUpperCase().replace('_', ' ')}
                              </span>
                            </div>

                            <p style={{ fontSize: '13px', color: 'var(--text)', marginTop: '4px' }}>
                              {link.rationale}
                            </p>

                            <div className="mechanism-grid-details">
                              <div>
                                <div className="detail-block-label">MEASURED IN INSPECTED STUDIES:</div>
                                <div style={{ color: 'var(--secondary)' }}>{link.what_was_measured}</div>
                              </div>
                              <div>
                                <div className="detail-block-label">MISSING EVIDENCE / ASSAY TO UPGRADE LINK:</div>
                                <div style={{ color: 'var(--amber)' }}>{link.missing_evidence_to_upgrade}</div>
                              </div>
                            </div>

                            {link.omega_stv && (
                              <div className="stv-strip">
                                <span>
                                  OMEGA NAL TRUTH VALUE:{' '}
                                  <strong style={{ color: 'var(--text)' }}>
                                    (stv {link.omega_stv.frequency.toFixed(2)} {link.omega_stv.confidence.toFixed(2)})
                                  </strong>{' '}
                                  · exp: {link.omega_stv.expectation.toFixed(3)}
                                  <span className="stv-bar-track" title={`Expectation: ${link.omega_stv.expectation}`}>
                                    <span
                                      className="stv-bar-fill"
                                      style={{ width: `${Math.round(link.omega_stv.expectation * 100)}%` }}
                                    />
                                  </span>
                                </span>
                                <span>
                                  ACTION TIER:{' '}
                                  <strong
                                    style={{
                                      color:
                                        link.omega_stv.action_tier === 'ACT' ? 'var(--teal)' : 'var(--amber)',
                                    }}
                                  >
                                    {link.omega_stv.action_tier}
                                  </strong>
                                </span>
                                <span style={{ fontSize: '11px', color: 'var(--muted)' }}>
                                  {link.omega_stv.metta_expression}
                                </span>
                              </div>
                            )}

                            {link.supporting_paper_ids.length > 0 && (
                              <div
                                style={{
                                  marginTop: '8px',
                                  display: 'flex',
                                  gap: '6px',
                                  flexWrap: 'wrap',
                                  alignItems: 'center',
                                }}
                              >
                                <span style={{ fontSize: '11px', color: 'var(--muted)' }}>
                                  Linked Sources:
                                </span>
                                {link.supporting_paper_ids.map((pid) => (
                                  <button
                                    key={pid}
                                    type="button"
                                    className="citation-chip"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleOpenSourceDrawer(pid);
                                    }}
                                  >
                                    [{pid}]
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* PILLAR 2: EVIDENCE-GROUNDED SYNTHESIS (Visible in 'overview' and 'synthesis') */}
                  {(activeView === 'overview' || activeView === 'synthesis') && (
                    <section className="panel" aria-label="Evidence-Grounded Synthesis">
                      <div className="panel-header">
                        <div>
                          <span className="panel-title">
                            Pillar 2 · Claim-Level Synthesis & Epistemic Classification
                          </span>
                          <div style={{ fontSize: '12px', color: 'var(--secondary)' }}>
                            Distinguishes directly measured findings from author interpretations, indirect inferences, and untested hypotheses.
                          </div>
                        </div>
                        <span className="panel-meta">
                          {investigation.short_answer.length} Audited Statements
                        </span>
                      </div>
                      <div className="statement-list">
                        {investigation.short_answer.map((stmt) => (
                          <div key={stmt.statement_id} className="statement-row">
                            <p style={{ fontSize: '14px', color: 'var(--text)', fontWeight: 500 }}>
                              {stmt.text}
                            </p>
                            <div className="statement-meta">
                              <span
                                className={`badge ${
                                  stmt.claim_type === 'measured_finding'
                                    ? 'badge-tested'
                                    : stmt.claim_type === 'hypothesis'
                                    ? 'badge-hypothesis'
                                    : 'badge-unresolved'
                                }`}
                              >
                                TYPE: {stmt.claim_type.toUpperCase().replace('_', ' ')}
                              </span>
                              <span className="badge badge-unresolved">
                                MECHANISM: {stmt.mechanism_status.toUpperCase().replace('_', ' ')}
                              </span>
                              <span className="badge badge-tested">
                                PROVENANCE: {stmt.source_support_status.replace('_', ' ')}
                              </span>
                              {stmt.paper_ids.map((pid) => (
                                <button
                                  key={pid}
                                  type="button"
                                  className="citation-chip"
                                  onClick={() => handleOpenSourceDrawer(pid)}
                                >
                                  [{pid}]
                                </button>
                              ))}
                            </div>
                            {stmt.supporting_passage && (
                              <blockquote className="passage-quote">
                                <span
                                  style={{
                                    fontFamily: 'var(--font-mono)',
                                    fontSize: '11px',
                                    color: 'var(--teal)',
                                    display: 'block',
                                    marginBottom: '2px',
                                  }}
                                >
                                  VERIFIED SUPPORTING PASSAGE FROM ABSTRACT:
                                </span>
                                “{stmt.supporting_passage}”
                              </blockquote>
                            )}
                            {stmt.caveat && (
                              <div style={{ fontSize: '12px', color: 'var(--amber)' }}>
                                Provenance Caveat: {stmt.caveat}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* PILLAR 3: EVIDENCE LEDGER TABLE (Visible in 'overview' and 'ledger') */}
                  {(activeView === 'overview' || activeView === 'ledger') && (
                    <section className="panel" aria-label="Evidence Ledger">
                      <div className="panel-header">
                        <div>
                          <span className="panel-title">
                            Pillar 3 · Comparative Evidence Ledger (Europe PMC)
                          </span>
                          <div style={{ fontSize: '12px', color: 'var(--secondary)' }}>
                            Structured PICOT extraction across {investigation.papers.length} inspected papers. Unknown numerical values remain — (never guessed).
                          </div>
                        </div>

                        {/* Interactive Table Filter */}
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className={`preset-tag ${ledgerFilter === 'all' ? 'active' : ''}`}
                            onClick={() => setLedgerFilter('all')}
                          >
                            All ({investigation.papers.length})
                          </button>
                          <button
                            type="button"
                            className={`preset-tag ${ledgerFilter === 'human' ? 'active' : ''}`}
                            onClick={() => setLedgerFilter('human')}
                          >
                            Human Studies ({humanPapersCount})
                          </button>
                          <button
                            type="button"
                            className={`preset-tag ${ledgerFilter === 'trial' ? 'active' : ''}`}
                            onClick={() => setLedgerFilter('trial')}
                          >
                            RCT / Clinical Trials
                          </button>
                          <button
                            type="button"
                            className={`preset-tag ${ledgerFilter === 'verified' ? 'active' : ''}`}
                            onClick={() => setLedgerFilter('verified')}
                          >
                            Verified Quotes
                          </button>
                        </div>
                      </div>

                      <div className="ledger-table-wrap">
                        <table className="ledger-table">
                          <thead>
                            <tr>
                              <th>Source ID</th>
                              <th>Design & Species</th>
                              <th>Population</th>
                              <th>Intervention / Comparator</th>
                              <th>Outcomes & Findings</th>
                              <th>Effect / p-val</th>
                              <th>Provenance</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredPapers.map((paper) => (
                              <tr key={paper.paper_id}>
                                <td>
                                  <button
                                    type="button"
                                    className="mono-id"
                                    onClick={() => setSelectedPaper(paper)}
                                    title="Open full source inspector & quote audit"
                                  >
                                    {paper.paper_id}
                                  </button>
                                  {paper.pmcid && paper.pmcid !== paper.paper_id && (
                                    <div style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--muted)' }}>
                                      {paper.pmcid}
                                    </div>
                                  )}
                                  <div style={{ fontSize: '11px', marginTop: '4px' }}>
                                    <a href={paper.source_url} target="_blank" rel="noreferrer">
                                      Europe PMC / PubMed ↗
                                    </a>
                                  </div>
                                </td>
                                <td>
                                  <div style={{ fontWeight: 600 }}>{paper.study_design || 'Primary Study'}</div>
                                  <div style={{ fontSize: '11px', color: 'var(--secondary)', marginTop: '2px' }}>
                                    Year: {paper.year ?? '—'}
                                  </div>
                                  <span
                                    className={`badge ${
                                      paper.is_human_study ? 'badge-tested' : 'badge-hypothesis'
                                    }`}
                                    style={{ marginTop: '4px' }}
                                  >
                                    {paper.is_human_study ? 'HUMAN' : 'NON-HUMAN'}
                                  </span>
                                </td>
                                <td>{paper.population || <span className="null-dash">—</span>}</td>
                                <td>
                                  <div>
                                    <strong style={{ color: 'var(--secondary)' }}>I:</strong>{' '}
                                    {paper.intervention || <span className="null-dash">—</span>}
                                  </div>
                                  <div style={{ marginTop: '2px' }}>
                                    <strong style={{ color: 'var(--secondary)' }}>C:</strong>{' '}
                                    {paper.comparator || <span className="null-dash">—</span>}
                                  </div>
                                </td>
                                <td>
                                  <div style={{ fontWeight: 600, color: 'var(--text)' }}>{paper.title}</div>
                                  <div style={{ fontSize: '12px', color: 'var(--secondary)', marginTop: '4px' }}>
                                    {paper.results_summary ||
                                      (paper.abstract_text
                                        ? `${paper.abstract_text.slice(0, 160)}...`
                                        : 'No summary reported in abstract.')}
                                  </div>
                                  {paper.possible_duplicate_of && (
                                    <div style={{ fontSize: '11px', color: 'var(--amber)', marginTop: '4px' }}>
                                      Duplicate/Cohort Overlap: {paper.possible_duplicate_of}
                                    </div>
                                  )}
                                </td>
                                <td style={{ fontFamily: 'var(--font-mono)', fontSize: '12px' }}>
                                  <div>
                                    Est: {paper.effect_estimate_text || paper.effect_estimate || <span className="null-dash">—</span>}
                                  </div>
                                  <div>
                                    p: {paper.p_value || <span className="null-dash">—</span>}
                                  </div>
                                  <div>
                                    CI: {paper.confidence_interval || <span className="null-dash">—</span>}
                                  </div>
                                </td>
                                <td>
                                  <span className="badge badge-unresolved">
                                    {paper.access_level.replace('_', ' ')}
                                  </span>
                                  <div style={{ marginTop: '6px' }}>
                                    <button
                                      type="button"
                                      className="btn"
                                      style={{ height: '26px', padding: '0 8px', fontSize: '11px' }}
                                      onClick={() => setSelectedPaper(paper)}
                                    >
                                      Inspect ({paper.evidence_records.length})
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </section>
                  )}

                  {/* PILLAR 4: CONFLICTS & SCIENTIFIC INSUFFICIENCY (Visible in 'overview' and 'conflicts') */}
                  {(activeView === 'overview' || activeView === 'conflicts') && (
                    <section className="panel" aria-label="Conflicts and Scientific Insufficiency">
                      <div className="panel-header">
                        <div>
                          <span className="panel-title">
                            Pillar 4 · Conflicting Evidence Comparator & Scientific Insufficiency
                          </span>
                          <div style={{ fontSize: '12px', color: 'var(--secondary)' }}>
                            Side-by-side protocol comparison without forced reconciliation, plus concrete wet-lab/clinical assays needed to resolve gaps.
                          </div>
                        </div>
                        <span className="panel-meta">
                          Reason: {investigation.insufficient_evidence.reason_category}
                        </span>
                      </div>

                      {investigation.conflicts.length > 0 ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                          {investigation.conflicts.map((c) => (
                            <div
                              key={c.conflict_id}
                              style={{
                                padding: '14px',
                                background: 'var(--bg)',
                                border: '1px solid var(--border)',
                              }}
                            >
                              <div
                                style={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  marginBottom: '8px',
                                  flexWrap: 'wrap',
                                  gap: '8px',
                                }}
                              >
                                <strong style={{ color: 'var(--amber)' }}>{c.topic}</strong>
                                <span
                                  className={`badge ${
                                    c.is_direct_contradiction ? 'badge-contradicted' : 'badge-unresolved'
                                  }`}
                                >
                                  {c.is_direct_contradiction
                                    ? 'DIRECT CONTRADICTION'
                                    : 'PROTOCOL HETEROGENEITY'}
                                </span>
                              </div>
                              <p style={{ fontSize: '13px', color: 'var(--text)', marginBottom: '10px' }}>
                                {c.limitations_and_explanation}
                              </p>
                              <div
                                style={{
                                  display: 'grid',
                                  gridTemplateColumns: '1fr 1fr',
                                  gap: '10px',
                                  fontSize: '12px',
                                  paddingTop: '8px',
                                  borderTop: '1px solid var(--rule)',
                                }}
                              >
                                <div>
                                  <span style={{ color: 'var(--teal)', fontFamily: 'var(--font-mono)' }}>
                                    Study A [{c.paper_a_id}]:
                                  </span>
                                  <div>Population: {c.population_comparison}</div>
                                  <div>Dose/Protocol: {c.intervention_dose_comparison}</div>
                                  <div>Design: {c.design_and_followup_comparison}</div>
                                </div>
                                <div>
                                  <span style={{ color: 'var(--teal)', fontFamily: 'var(--font-mono)' }}>
                                    Study B [{c.paper_b_id}]:
                                  </span>
                                  <div>Comparator: {c.comparator_comparison}</div>
                                  <div>Outcome Def: {c.outcome_definition_comparison}</div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div
                          style={{
                            padding: '12px 14px',
                            background: 'var(--bg)',
                            border: '1px solid var(--border)',
                            fontSize: '13px',
                          }}
                        >
                          <span style={{ color: 'var(--teal)', fontWeight: 600 }}>
                            Concordance / Heterogeneity Status:
                          </span>{' '}
                          {investigation.no_conflict_statement}
                        </div>
                      )}

                      {/* Concrete Assays & Evidence Needed to Upgrade Conclusion */}
                      <div
                        style={{
                          marginTop: '16px',
                          paddingTop: '14px',
                          borderTop: '1px solid var(--rule)',
                          display: 'grid',
                          gridTemplateColumns: '1fr 1fr',
                          gap: '16px',
                        }}
                      >
                        <div>
                          <h3 style={{ fontSize: '13px', color: 'var(--amber)', marginBottom: '6px' }}>
                            Unresolved Mechanism Gaps ({investigation.unresolved_gaps.length})
                          </h3>
                          <ul
                            style={{
                              paddingLeft: '18px',
                              fontSize: '12px',
                              color: 'var(--secondary)',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '6px',
                            }}
                          >
                            {investigation.unresolved_gaps.map((g, i) => (
                              <li key={i}>{g}</li>
                            ))}
                          </ul>
                        </div>

                        <div>
                          <h3 style={{ fontSize: '13px', color: 'var(--teal)', marginBottom: '6px' }}>
                            Concrete Measurements That Would Change Conclusion
                          </h3>
                          <ul
                            style={{
                              paddingLeft: '18px',
                              fontSize: '12px',
                              color: 'var(--secondary)',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '6px',
                            }}
                          >
                            {(investigation.evidence_to_change_conclusion.length > 0
                              ? investigation.evidence_to_change_conclusion
                              : investigation.mechanism_chain.map((m) => m.missing_evidence_to_upgrade)
                            ).map((item, i) => (
                              <li key={i}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </section>
                  )}

                  {/* PILLAR 5: FULL AUDITABLE OMEGA TOOL TRACE (When 'trace' view selected) */}
                  {activeView === 'trace' && (
                    <section className="panel" aria-label="Auditable Tool Execution Trace">
                      <div className="panel-header">
                        <span className="panel-title">
                          Pillar 5 · Auditable SingularityNET Omega Execution Trace & MeTTa AtomSpace
                        </span>
                        <span className="panel-meta">
                          {investigation.trace_events.length} Verified Runtime Events
                        </span>
                      </div>
                      <div className="trace-list">
                        {investigation.trace_events.map((evt) => (
                          <div key={evt.event_id} className="trace-item">
                            <div className="trace-top">
                              <span style={{ color: 'var(--teal)', fontWeight: 600 }}>{evt.tool_name}</span>
                              <span
                                className={`badge ${
                                  evt.status === 'succeeded' ? 'badge-tested' : 'badge-unresolved'
                                }`}
                              >
                                {evt.status.toUpperCase()}
                              </span>
                            </div>
                            <div style={{ color: 'var(--text)', marginTop: '2px' }}>{evt.summary}</div>
                            {evt.metta_sexpr && (
                              <div className="trace-sexpr">MeTTa/PeTTa: {evt.metta_sexpr}</div>
                            )}
                            <div style={{ fontSize: '11px', color: 'var(--muted)', marginTop: '4px' }}>
                              stage: {evt.stage} · time: {evt.started_at.split('T')[1]?.slice(0, 8)} ·
                              runtime: {evt.omega_native ? 'OMEGA DOCKER NATIVE' : 'LOCAL VALIDATOR'}
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}
                </div>

                {/* Right Context Rail (Visible on Overview, Mechanism, Synthesis, Conflicts, Trace) */}
                {activeView !== 'ledger' && (
                  <div className="context-column">
                    {/* Cross-Session Memory Reuse Banner (when follow-up session triggered) */}
                    {investigation.reused_memory && investigation.reused_memory.retrieved && (
                      <div className="panel" style={{ borderLeft: '3px solid var(--teal)' }}>
                        <div className="panel-header">
                          <span className="panel-title" style={{ fontSize: '14px', color: 'var(--teal)' }}>
                            Cross-Session Omega Memory Reused
                          </span>
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--secondary)' }}>
                          <div>
                            <strong>Prior Session ID:</strong>{' '}
                            {investigation.reused_memory.prior_investigation_id}
                          </div>
                          <div style={{ marginTop: '4px' }}>
                            <strong>Reused Paper IDs:</strong>{' '}
                            {investigation.reused_memory.reused_paper_ids.join(', ')}
                          </div>
                          {investigation.reused_memory.scope_mismatch_warning && (
                            <div style={{ marginTop: '8px', color: 'var(--amber)' }}>
                              NOTE: {investigation.reused_memory.scope_mismatch_warning}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* 1. Interactive Omega Long-Term Memory (ChromaDB) Console */}
                    <div className="panel">
                      <div className="panel-header">
                        <span className="panel-title" style={{ fontSize: '14px' }}>
                          Omega ChromaDB Memory Console
                        </span>
                        <span className="badge badge-tested">LIVE LTM</span>
                      </div>
                      <form onSubmit={handleQueryOmegaMemory} className="console-input-row">
                        <input
                          type="text"
                          className="console-input"
                          value={memoryQueryInput}
                          onChange={(e) => setMemoryQueryInput(e.target.value)}
                          placeholder="Query Omega memory (e.g. insulin gap)..."
                        />
                        <button type="submit" className="btn" disabled={memoryQueryLoading}>
                          {memoryQueryLoading ? '...' : 'Query'}
                        </button>
                      </form>
                      {lastMemorySexpr && (
                        <div className="trace-sexpr" style={{ marginBottom: '8px' }}>
                          {lastMemorySexpr}
                        </div>
                      )}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        {recalledMemories.slice(0, 2).map((mem, idx) => (
                          <div
                            key={mem.investigation_id || idx}
                            style={{
                              padding: '8px',
                              background: 'var(--bg)',
                              border: '1px solid var(--border)',
                              fontSize: '11px',
                            }}
                          >
                            <div style={{ fontFamily: 'var(--font-mono)', color: 'var(--teal)' }}>
                              [{mem.investigation_id}] · {mem.paper_ids?.length || 0} papers
                            </div>
                            <div style={{ color: 'var(--text)', marginTop: '2px' }}>
                              {mem.question.slice(0, 90)}...
                            </div>
                            {mem.unresolved_gaps?.[0] && (
                              <div style={{ color: 'var(--amber)', marginTop: '3px' }}>
                                Gap: {mem.unresolved_gaps[0].slice(0, 85)}...
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* 2. Normalized PICOT Scope Matrix */}
                    <div className="panel">
                      <div className="panel-header">
                        <span className="panel-title" style={{ fontSize: '14px' }}>
                          Normalized PICOT Scope
                        </span>
                        <span className="panel-meta">AT-01</span>
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '6px',
                          fontSize: '12px',
                        }}
                      >
                        <div>
                          <strong style={{ color: 'var(--secondary)' }}>Population:</strong>{' '}
                          {investigation.scope.population || <span className="null-dash">null (unspecified)</span>}
                        </div>
                        <div>
                          <strong style={{ color: 'var(--secondary)' }}>Intervention:</strong>{' '}
                          {investigation.scope.intervention || <span className="null-dash">null</span>}
                        </div>
                        <div>
                          <strong style={{ color: 'var(--secondary)' }}>Comparator:</strong>{' '}
                          {investigation.scope.comparator || <span className="null-dash">null (unspecified)</span>}
                        </div>
                        <div>
                          <strong style={{ color: 'var(--secondary)' }}>Target Pathway:</strong>{' '}
                          {investigation.scope.pathway || <span className="null-dash">null</span>}
                        </div>
                        <div>
                          <strong style={{ color: 'var(--secondary)' }}>Outcome:</strong>{' '}
                          {investigation.scope.outcome || <span className="null-dash">null</span>}
                        </div>
                        <div style={{ paddingTop: '6px', borderTop: '1px solid var(--rule)', fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--muted)' }}>
                          Query: {investigation.scope.search_queries[0]}
                        </div>
                      </div>
                    </div>

                    {/* 3. Auditable Tool Execution Trace Feed */}
                    <div className="panel">
                      <div className="panel-header">
                        <span className="panel-title" style={{ fontSize: '14px' }}>
                          Omega Runtime Tool Trace
                        </span>
                        <span className="panel-meta">{investigation.trace_events.length} calls</span>
                      </div>
                      <div className="trace-list">
                        {investigation.trace_events.map((evt) => (
                          <div key={evt.event_id} className="trace-item">
                            <div className="trace-top">
                              <span style={{ color: 'var(--teal)', fontWeight: 600 }}>
                                {evt.tool_name}
                              </span>
                              <span className="badge badge-tested">{evt.status}</span>
                            </div>
                            <div style={{ color: 'var(--secondary)', fontSize: '11px' }}>
                              {evt.summary}
                            </div>
                            {evt.metta_sexpr && (
                              <div className="trace-sexpr">{evt.metta_sexpr.slice(0, 120)}...</div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* 4. Targeted Next-Step Searches & Direct Europe PMC Probe */}
                    <div className="panel">
                      <div className="panel-header">
                        <span className="panel-title" style={{ fontSize: '14px' }}>
                          Targeted Next Searches & Tool Probe
                        </span>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '12px' }}>
                        {investigation.insufficient_evidence.suggested_next_queries.map((qText, i) => (
                          <button
                            key={i}
                            type="button"
                            className="preset-tag"
                            onClick={() => setQuestion(qText)}
                            style={{ fontSize: '11px', textAlign: 'left' }}
                          >
                            Run Follow-up: {qText}
                          </button>
                        ))}
                      </div>

                      <form onSubmit={handleDirectLiteratureProbe} className="console-input-row">
                        <input
                          type="text"
                          className="console-input"
                          value={directSearchInput}
                          onChange={(e) => setDirectSearchInput(e.target.value)}
                          placeholder="Direct Europe PMC probe..."
                        />
                        <button type="submit" className="btn" disabled={directSearchLoading}>
                          {directSearchLoading ? '...' : 'Probe API'}
                        </button>
                      </form>
                      {directSearchCount !== null && (
                        <div style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--teal)' }}>
                          Europe PMC live response: {directSearchCount} matching publications found.
                        </div>
                      )}
                    </div>

                    {/* 5. Methodological Limitations */}
                    <div className="panel">
                      <div className="panel-header">
                        <span className="panel-title" style={{ fontSize: '14px' }}>
                          Scope & Methodological Limitations
                        </span>
                      </div>
                      <ul
                        style={{
                          paddingLeft: '18px',
                          fontSize: '12px',
                          color: 'var(--secondary)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '6px',
                        }}
                      >
                        {investigation.limitations.map((lim, i) => (
                          <li key={i}>{lim}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </main>

        {/* Source Detail & Quote Verification Drawer */}
        {selectedPaper && (
          <div className="drawer-backdrop" onClick={() => setSelectedPaper(null)}>
            <div className="source-drawer" onClick={(e) => e.stopPropagation()}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <span className="badge badge-tested">{selectedPaper.paper_id}</span>
                  {selectedPaper.pmcid && <span className="badge badge-unresolved">{selectedPaper.pmcid}</span>}
                  <span className="badge badge-unresolved">{selectedPaper.access_level.replace('_', ' ')}</span>
                </div>
                <button
                  type="button"
                  className="btn"
                  onClick={() => setSelectedPaper(null)}
                  style={{ height: '28px', padding: '0 10px' }}
                >
                  Close (ESC)
                </button>
              </div>

              <h2 style={{ fontSize: '17px', fontWeight: 600, color: 'var(--text)' }}>
                {selectedPaper.title}
              </h2>

              <div style={{ fontSize: '12px', color: 'var(--secondary)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div>
                  <strong>Authors:</strong> {selectedPaper.authors?.join(', ') || 'Not listed'}
                </div>
                <div>
                  <strong>Year:</strong> {selectedPaper.year ?? '—'} · <strong>Study Design:</strong>{' '}
                  {selectedPaper.study_design} · <strong>Species:</strong>{' '}
                  {selectedPaper.is_human_study ? 'Human Study' : 'Preclinical / Non-Human'}
                </div>
                <div>
                  <strong>Canonical Source URL:</strong>{' '}
                  <a href={selectedPaper.source_url} target="_blank" rel="noreferrer">
                    {selectedPaper.source_url} ↗
                  </a>
                </div>
              </div>

              <div>
                <h3 style={{ fontSize: '13px', fontWeight: 600, marginBottom: '8px', color: 'var(--teal)' }}>
                  Audited Claims & Passage Verification ({selectedPaper.evidence_records.length})
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {selectedPaper.evidence_records.map((er, idx) => (
                    <div
                      key={idx}
                      style={{
                        padding: '10px',
                        background: 'var(--bg)',
                        border: '1px solid var(--border)',
                        fontSize: '12px',
                      }}
                    >
                      <div style={{ display: 'flex', gap: '6px', marginBottom: '4px', flexWrap: 'wrap' }}>
                        <span className="badge badge-tested">{er.claim_type}</span>
                        <span className="badge badge-unresolved">{er.mechanism_status}</span>
                        <span className="badge badge-tested">{er.source_support_status}</span>
                      </div>
                      <div style={{ fontWeight: 600, color: 'var(--text)' }}>{er.claim}</div>
                      {er.supporting_passage && (
                        <blockquote className="passage-quote" style={{ marginTop: '6px' }}>
                          “{er.supporting_passage}”
                        </blockquote>
                      )}
                      {er.reasoning && (
                        <div style={{ fontSize: '11px', color: 'var(--secondary)', marginTop: '4px' }}>
                          <strong>Audit Reasoning:</strong> {er.reasoning}
                        </div>
                      )}
                      {er.caveat && (
                        <div style={{ fontSize: '11px', color: 'var(--amber)', marginTop: '4px' }}>
                          NOTE: {er.caveat}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div
                style={{
                  padding: '12px',
                  background: 'var(--bg)',
                  border: '1px solid var(--border)',
                }}
              >
                <div style={{ fontSize: '11px', color: 'var(--muted)', marginBottom: '4px', fontFamily: 'var(--font-mono)' }}>
                  FULL RETRIEVED ABSTRACT (EUROPE PMC PUBLIC RECORD):
                </div>
                <p style={{ fontSize: '12px', lineHeight: '1.6', color: 'var(--text)' }}>
                  {selectedPaper.abstract_text || 'No abstract text returned by Europe PMC.'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Persistent Visible Footer Disclaimer */}
        <footer className="footer-disclaimer">
          <div>
            <strong>Non-Medical-Advice Disclaimer:</strong> Converis supports biomedical literature research and evidence exploration. It is not medical advice, clinical guidance, or treatment recommendation. Verify all claims against primary publications.
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px' }}>
            SingularityNET Omega v0.1.20 · Europe PMC · Rejuve.bio Track
          </div>
        </footer>
      </div>
    </div>
  );
};
export default App;
