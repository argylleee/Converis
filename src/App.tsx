import React, { useState, useEffect } from 'react';
import {
  InvestigationResult,
  PaperEvidence,
  MechanismLink,
  TraceEvent,
} from './types';

const SEED_QUESTIONS = [
  'In adults, what do human studies report about time-restricted eating and insulin sensitivity, and do the inspected studies directly test the proposed insulin-signaling mechanism?',
  'What clinical and molecular evidence evaluates metformin activation of AMPK in skeletal muscle in adults with type 2 diabetes?',
  'Does nicotinamide mononucleotide (NMN) increase NAD+ levels and improve mitochondrial function in healthy older adults, and what remains an unverified hypothesis?',
];

export const App: React.FC = () => {
  const [question, setQuestion] = useState<string>(SEED_QUESTIONS[0]);
  const [humanOnly, setHumanOnly] = useState<boolean>(true);
  const [maxPapers, setMaxPapers] = useState<number>(8);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [investigation, setInvestigation] = useState<InvestigationResult | null>(null);
  const [selectedPaper, setSelectedPaper] = useState<PaperEvidence | null>(null);
  const [activeTab, setActiveTab] = useState<'synthesis' | 'mechanism' | 'ledger' | 'conflicts' | 'trace'>('mechanism');
  const [omegaStatus, setOmegaStatus] = useState<{
    connected: boolean;
    container_running: boolean;
    version: string | null;
  }>({ connected: false, container_running: false, version: null });

  // Fetch initial status
  useEffect(() => {
    fetch('/api/status')
      .then((res) => res.json())
      .then((data) => {
        if (data.ok && data.omega) {
          setOmegaStatus({
            connected: data.omega.ws_connected || data.omega.container_running,
            container_running: data.omega.container_running,
            version: data.omega.version,
          });
        }
      })
      .catch(() => {
        // server might still be booting
      });
  }, []);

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
      setActiveTab('mechanism');
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  const handleOpenSourceDrawer = (paperId: string) => {
    if (!investigation) return;
    const found = investigation.papers.find((p) => p.paper_id === paperId);
    if (found) {
      setSelectedPaper(found);
    }
  };

  return (
    <div className="app-shell">
      {/* Icon Rail (Data-terminal style) */}
      <aside className="icon-rail" aria-label="Navigation Rail">
        <div className="brand-mark" title="Converis — Mechanism Gap Auditor">
          CV
        </div>
        <button
          className={`rail-btn ${activeTab === 'mechanism' ? 'active' : ''}`}
          onClick={() => setActiveTab('mechanism')}
          title="Mechanism Gap Auditor"
          aria-label="Mechanism Gap Auditor"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="6" cy="6" r="3" />
            <circle cx="18" cy="18" r="3" />
            <path d="M8.5 8.5l7 7M6 9v6a3 3 0 0 0 3 3h6" />
          </svg>
        </button>
        <button
          className={`rail-btn ${activeTab === 'synthesis' ? 'active' : ''}`}
          onClick={() => setActiveTab('synthesis')}
          title="Synthesized Claims"
          aria-label="Synthesized Claims"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
          </svg>
        </button>
        <button
          className={`rail-btn ${activeTab === 'ledger' ? 'active' : ''}`}
          onClick={() => setActiveTab('ledger')}
          title="Evidence Ledger"
          aria-label="Evidence Ledger"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <path d="M3 9h18M9 21V9" />
          </svg>
        </button>
        <button
          className={`rail-btn ${activeTab === 'conflicts' ? 'active' : ''}`}
          onClick={() => setActiveTab('conflicts')}
          title="Conflicts & Gaps"
          aria-label="Conflicts and Gaps"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />
          </svg>
        </button>
        <button
          className={`rail-btn ${activeTab === 'trace' ? 'active' : ''}`}
          onClick={() => setActiveTab('trace')}
          title="Execution Trace"
          aria-label="Execution Trace"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="4 17 10 11 4 5" />
            <line x1="12" y1="19" x2="20" y2="19" />
          </svg>
        </button>
        <div className="rail-spacer" />
        <a
          href="https://github.com/singnet/Omega"
          target="_blank"
          rel="noreferrer"
          className="rail-btn"
          title="SingularityNET Omega Documentation"
          aria-label="Omega Documentation"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 16v-4M12 8h.01" />
          </svg>
        </a>
      </aside>

      {/* Main Workspace */}
      <div className="workspace-column">
        {/* Top Header */}
        <header className="top-header">
          <div className="header-left">
            <h1 className="wordmark">CONVERIS</h1>
            <span className="wordmark-sub">Mechanism Gap Auditor · Rejuve.bio Track</span>
          </div>
          <div className="header-right">
            <div className="status-badge">
              <span className={`status-dot ${omegaStatus.connected ? 'online' : 'offline'}`} />
              <span>
                OMEGA {omegaStatus.connected ? 'ACTIVE' : 'READY'} {omegaStatus.version ? `(${omegaStatus.version})` : ''}
              </span>
            </div>
            <div className="disclaimer-pill">Research Support · Not Medical Advice</div>
          </div>
        </header>

        {/* Main Canvas */}
        <main className="main-canvas">
          {/* Research Brief Form */}
          <section className="brief-card" aria-label="Research Brief Form">
            <div className="brief-header">
              <div>
                <h2 className="page-title">Investigate a Biological Claim</h2>
                <p className="page-subtitle">
                  Trace what public studies measured, what authors proposed, and where mechanistic gaps remain.
                </p>
              </div>
              <div className="session-controls">
                {investigation && (
                  <button
                    className="btn"
                    onClick={() => handleRun(true)}
                    disabled={loading}
                    title="Reuse prior investigation memory in a fresh Omega session"
                  >
                    Continue Session (Omega Memory)
                  </button>
                )}
                {investigation && (
                  <a
                    className="btn"
                    href={`/api/investigations/${investigation.investigation_id}/export?format=json`}
                    download
                    title="Export complete evidence trail as JSON"
                  >
                    Export JSON
                  </a>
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
                <label htmlFor="question-input">Focused Biomedical Question</label>
                <span>Scope: up to 10 papers · Public literature only</span>
              </div>
              <textarea
                id="question-input"
                className="question-textarea"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Enter an intervention, target pathway, and outcome (e.g. In adults, does time-restricted eating improve insulin sensitivity via insulin signaling?)"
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
                    <span>Prioritize Human Studies</span>
                  </label>
                  <span>
                    Paper Cap:{' '}
                    <select
                      value={maxPapers}
                      onChange={(e) => setMaxPapers(Number(e.target.value))}
                      disabled={loading}
                      style={{ background: 'var(--bg)', border: '1px solid var(--border)', padding: '2px 6px' }}
                    >
                      <option value={5}>5 Papers</option>
                      <option value={8}>8 Papers</option>
                      <option value={10}>10 Papers (Max)</option>
                    </select>
                  </span>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={loading || !question.trim()}
                >
                  {loading ? 'Auditing Evidence...' : 'Start Investigation'}
                </button>
              </div>

              <div className="preset-strip">
                <span style={{ fontSize: '12px', color: 'var(--muted)' }}>Presets:</span>
                {SEED_QUESTIONS.map((sq, i) => (
                  <button
                    key={i}
                    type="button"
                    className="preset-tag"
                    onClick={() => setQuestion(sq)}
                    disabled={loading}
                  >
                    {sq.slice(0, 48)}...
                  </button>
                ))}
              </div>
            </form>
          </section>

          {error && (
            <div style={{ padding: '12px 16px', background: '#2D1616', border: '1px solid var(--error)', color: 'var(--error)' }}>
              <strong>Error:</strong> {error}
            </div>
          )}

          {/* Investigation Results Workspace */}
          {investigation && (
            <>
              {/* KPI Strip (Data Terminal signature) */}
              <div className="kpi-strip" role="region" aria-label="Investigation Scope Metrics">
                <div className="kpi-cell">
                  <span className="kpi-label">Papers Inspected</span>
                  <span className="kpi-value">
                    {investigation.scope.papers_inspected}
                    <span className="kpi-unit">/ {investigation.scope.records_found ?? '0'} found</span>
                  </span>
                </div>
                <div className="kpi-cell">
                  <span className="kpi-label">Human Studies Prioritized</span>
                  <span className="kpi-value">
                    {investigation.scope.human_studies_prioritized ? 'YES' : 'NO'}
                    <span className="kpi-unit">Europe PMC</span>
                  </span>
                </div>
                <div className="kpi-cell">
                  <span className="kpi-label">Mechanism Gaps</span>
                  <span className="kpi-value">
                    {investigation.unresolved_gaps.length}
                    <span className="kpi-unit">unresolved</span>
                  </span>
                </div>
                <div className="kpi-cell">
                  <span className="kpi-label">Contradictions / Conflicts</span>
                  <span className="kpi-value">
                    {investigation.conflicts.length}
                    <span className="kpi-unit">noted</span>
                  </span>
                </div>
                <div className="kpi-cell">
                  <span className="kpi-label">Omega LTM State</span>
                  <span className="kpi-value" style={{ color: investigation.memory_status.saved_to_omega ? 'var(--teal)' : 'var(--amber)' }}>
                    {investigation.memory_status.saved_to_omega ? 'PERSISTED' : 'UNSAVED'}
                    <span className="kpi-unit">ChromaDB</span>
                  </span>
                </div>
              </div>

              {/* Navigation Tabs (1px accent line) */}
              <div className="section-tabs" role="tablist">
                <button
                  className={`tab-btn ${activeTab === 'mechanism' ? 'active' : ''}`}
                  onClick={() => setActiveTab('mechanism')}
                  role="tab"
                  aria-selected={activeTab === 'mechanism'}
                >
                  Mechanism Gap Auditor ({investigation.mechanism_chain.length})
                </button>
                <button
                  className={`tab-btn ${activeTab === 'synthesis' ? 'active' : ''}`}
                  onClick={() => setActiveTab('synthesis')}
                  role="tab"
                  aria-selected={activeTab === 'synthesis'}
                >
                  Synthesized Findings ({investigation.short_answer.length})
                </button>
                <button
                  className={`tab-btn ${activeTab === 'ledger' ? 'active' : ''}`}
                  onClick={() => setActiveTab('ledger')}
                  role="tab"
                  aria-selected={activeTab === 'ledger'}
                >
                  Evidence Ledger ({investigation.papers.length})
                </button>
                <button
                  className={`tab-btn ${activeTab === 'conflicts' ? 'active' : ''}`}
                  onClick={() => setActiveTab('conflicts')}
                  role="tab"
                  aria-selected={activeTab === 'conflicts'}
                >
                  Conflicts & Uncertainty ({investigation.conflicts.length})
                </button>
                <button
                  className={`tab-btn ${activeTab === 'trace' ? 'active' : ''}`}
                  onClick={() => setActiveTab('trace')}
                  role="tab"
                  aria-selected={activeTab === 'trace'}
                >
                  Omega Tool Trace ({investigation.trace_events.length})
                </button>
              </div>

              {/* Two-Column Grid */}
              <div className="workspace-grid">
                <div className="primary-column">
                  {/* TAB 1: Mechanism Gap Auditor */}
                  {activeTab === 'mechanism' && (
                    <div className="panel">
                      <div className="panel-header">
                        <span className="panel-title">Biological Mechanism Chain</span>
                        <span className="panel-meta">Intervention → Target Pathway → Clinical Outcome</span>
                      </div>
                      <div className="mechanism-chain-list">
                        {investigation.mechanism_chain.map((link, idx) => (
                          <div
                            key={link.link_id || idx}
                            className="mechanism-card"
                            onClick={() => link.supporting_paper_ids[0] && handleOpenSourceDrawer(link.supporting_paper_ids[0])}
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
                                <div className="detail-block-label">WHAT WAS MEASURED IN SOURCES:</div>
                                <div style={{ color: 'var(--secondary)' }}>{link.what_was_measured}</div>
                              </div>
                              <div>
                                <div className="detail-block-label">EVIDENCE NEEDED TO UPGRADE / PROVE:</div>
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
                                </span>
                                <span>
                                  ACTION TIER:{' '}
                                  <span style={{ color: link.omega_stv.action_tier === 'ACT' ? 'var(--teal)' : 'var(--amber)' }}>
                                    {link.omega_stv.action_tier}
                                  </span>
                                </span>
                                <span>{link.omega_stv.metta_expression}</span>
                              </div>
                            )}

                            {link.supporting_paper_ids.length > 0 && (
                              <div style={{ marginTop: '8px', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                <span style={{ fontSize: '11px', color: 'var(--muted)' }}>Sources:</span>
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
                    </div>
                  )}

                  {/* TAB 2: Synthesized Findings with Claim Citations */}
                  {activeTab === 'synthesis' && (
                    <div className="panel">
                      <div className="panel-header">
                        <span className="panel-title">Evidence-Grounded Synthesis</span>
                        <span className="panel-meta">Every substantive claim carries provenance</span>
                      </div>
                      <div className="statement-list">
                        {investigation.short_answer.map((stmt) => (
                          <div key={stmt.statement_id} className="statement-row">
                            <p style={{ fontSize: '14px', color: 'var(--text)' }}>{stmt.text}</p>
                            <div className="statement-meta">
                              <span className="badge badge-tested">
                                {stmt.claim_type.toUpperCase().replace('_', ' ')}
                              </span>
                              <span className="badge badge-unresolved">
                                {stmt.source_support_status.replace('_', ' ')}
                              </span>
                              {stmt.paper_ids.map((pid) => (
                                <button
                                  key={pid}
                                  className="citation-chip"
                                  onClick={() => handleOpenSourceDrawer(pid)}
                                >
                                  [{pid}]
                                </button>
                              ))}
                              {stmt.caveat && (
                                <span style={{ fontSize: '11px', color: 'var(--amber)' }}>
                                  ⚠️ {stmt.caveat}
                                </span>
                              )}
                            </div>
                            {stmt.supporting_passage && (
                              <blockquote className="passage-quote">
                                “{stmt.supporting_passage}”
                              </blockquote>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* TAB 3: Evidence Ledger */}
                  {activeTab === 'ledger' && (
                    <div className="panel">
                      <div className="panel-header">
                        <span className="panel-title">Evidence Ledger (Europe PMC)</span>
                        <span className="panel-meta">{investigation.papers.length} Studies Inspected</span>
                      </div>
                      <div className="ledger-table-wrap">
                        <table className="ledger-table">
                          <thead>
                            <tr>
                              <th>ID</th>
                              <th>Design / Year</th>
                              <th>Population</th>
                              <th>Intervention / Comparator</th>
                              <th>Outcome & Results</th>
                              <th>Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {investigation.papers.map((paper) => (
                              <tr key={paper.paper_id}>
                                <td>
                                  <button
                                    className="mono-id"
                                    onClick={() => setSelectedPaper(paper)}
                                  >
                                    {paper.paper_id}
                                  </button>
                                  <div style={{ fontSize: '11px', color: 'var(--muted)', marginTop: '4px' }}>
                                    <a href={paper.source_url} target="_blank" rel="noreferrer">
                                      view source ↗
                                    </a>
                                  </div>
                                </td>
                                <td>
                                  <div style={{ fontWeight: 500 }}>{paper.study_design || 'Primary Study'}</div>
                                  <div style={{ fontSize: '11px', color: 'var(--secondary)' }}>
                                    {paper.year ?? 'N/A'} · {paper.is_human_study ? 'Human' : 'Non-Human'}
                                  </div>
                                </td>
                                <td>{paper.population || <span className="null-dash">—</span>}</td>
                                <td>
                                  <div><strong>I:</strong> {paper.intervention || <span className="null-dash">—</span>}</div>
                                  <div><strong>C:</strong> {paper.comparator || <span className="null-dash">—</span>}</div>
                                </td>
                                <td>
                                  <div style={{ fontWeight: 500 }}>{paper.title}</div>
                                  <div style={{ fontSize: '12px', color: 'var(--secondary)', marginTop: '4px' }}>
                                    {paper.results_summary || (paper.abstract_text ? `${paper.abstract_text.slice(0, 160)}...` : 'No summary reported.')}
                                  </div>
                                  {paper.possible_duplicate_of && (
                                    <div style={{ fontSize: '11px', color: 'var(--amber)', marginTop: '4px' }}>
                                      ⚠️ {paper.possible_duplicate_of}
                                    </div>
                                  )}
                                </td>
                                <td>
                                  <span className="badge badge-unresolved">
                                    {paper.access_level.replace('_', ' ')}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* TAB 4: Conflicts & Uncertainty */}
                  {activeTab === 'conflicts' && (
                    <div className="panel">
                      <div className="panel-header">
                        <span className="panel-title">Conflicts & Heterogeneity Analysis</span>
                        <span className="panel-meta">No cherry-picking · Explicit differences</span>
                      </div>
                      {investigation.conflicts.length > 0 ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                          {investigation.conflicts.map((c) => (
                            <div key={c.conflict_id} style={{ padding: '14px', background: 'var(--bg)', border: '1px solid var(--border)' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                                <strong style={{ color: 'var(--amber)' }}>{c.topic}</strong>
                                <span className={`badge ${c.is_direct_contradiction ? 'badge-contradicted' : 'badge-unresolved'}`}>
                                  {c.is_direct_contradiction ? 'DIRECT CONTRADICTION' : 'HETEROGENEOUS FINDINGS'}
                                </span>
                              </div>
                              <p style={{ fontSize: '13px', color: 'var(--text)', marginBottom: '8px' }}>
                                {c.limitations_and_explanation}
                              </p>
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '12px' }}>
                                <div>
                                  <span style={{ color: 'var(--teal)' }}>Study A ({c.paper_a_id}):</span>
                                  <div>Population: {c.population_comparison}</div>
                                  <div>Dose/Protocol: {c.intervention_dose_comparison}</div>
                                </div>
                                <div>
                                  <span style={{ color: 'var(--teal)' }}>Study B ({c.paper_b_id}):</span>
                                  <div>Comparator: {c.comparator_comparison}</div>
                                  <div>Endpoints: {c.outcome_definition_comparison}</div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div style={{ padding: '14px', background: 'var(--bg)', border: '1px solid var(--border)', fontSize: '13px' }}>
                          <span style={{ color: 'var(--teal)', fontWeight: 600 }}>No Direct Contradictions Identified:</span>{' '}
                          {investigation.no_conflict_statement}
                        </div>
                      )}

                      {/* Insufficient Evidence Section */}
                      <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid var(--rule)' }}>
                        <h3 style={{ fontSize: '15px', color: 'var(--amber)', marginBottom: '8px' }}>
                          Scientific Insufficiency & Missing Evidence
                        </h3>
                        <p style={{ fontSize: '13px', color: 'var(--secondary)', marginBottom: '10px' }}>
                          {investigation.insufficient_evidence.plain_language_statement}
                        </p>
                        <div style={{ fontSize: '13px' }}>
                          <strong>Missing evidence to establish direct mechanism:</strong>
                          <ul style={{ paddingLeft: '20px', marginTop: '6px', color: 'var(--secondary)' }}>
                            {investigation.insufficient_evidence.missing_or_inaccessible_evidence.map((item, i) => (
                              <li key={i}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 5: Omega Execution Trace */}
                  {activeTab === 'trace' && (
                    <div className="panel">
                      <div className="panel-header">
                        <span className="panel-title">Auditable Tool Execution Trace</span>
                        <span className="panel-meta">{investigation.trace_events.length} Real Tool Calls</span>
                      </div>
                      <div className="trace-list">
                        {investigation.trace_events.map((evt) => (
                          <div key={evt.event_id} className="trace-item">
                            <div className="trace-top">
                              <span style={{ color: 'var(--teal)', fontWeight: 600 }}>{evt.tool_name}</span>
                              <span className={`badge ${evt.status === 'succeeded' ? 'badge-tested' : 'badge-unresolved'}`}>
                                {evt.status.toUpperCase()}
                              </span>
                            </div>
                            <div style={{ color: 'var(--text)', marginTop: '2px' }}>{evt.summary}</div>
                            {evt.metta_sexpr && (
                              <div className="trace-sexpr">
                                MeTTa/PeTTa: {evt.metta_sexpr}
                              </div>
                            )}
                            <div style={{ fontSize: '11px', color: 'var(--muted)', marginTop: '4px' }}>
                              stage: {evt.stage} · time: {evt.started_at.split('T')[1]?.slice(0, 8)} · omega runtime: {evt.omega_native ? 'DOCKER NATIVE' : 'LOCAL ADAPTER'}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Right Context Column */}
                <div className="context-column">
                  {/* Prior Memory Reused Badge if Follow-up */}
                  {investigation.reused_memory && investigation.reused_memory.retrieved && (
                    <div className="panel" style={{ borderLeft: '3px solid var(--teal)' }}>
                      <div className="panel-header">
                        <span className="panel-title" style={{ fontSize: '14px', color: 'var(--teal)' }}>
                          Prior Omega Memory Reused
                        </span>
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--secondary)' }}>
                        <div><strong>Prior ID:</strong> {investigation.reused_memory.prior_investigation_id}</div>
                        <div style={{ marginTop: '4px' }}><strong>Reused Sources:</strong> {investigation.reused_memory.reused_paper_ids.join(', ')}</div>
                        {investigation.reused_memory.scope_mismatch_warning && (
                          <div style={{ marginTop: '8px', color: 'var(--amber)' }}>
                            ⚠️ {investigation.reused_memory.scope_mismatch_warning}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Research Scope Card */}
                  <div className="panel">
                    <div className="panel-header">
                      <span className="panel-title" style={{ fontSize: '14px' }}>Normalized PICOT Scope</span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12px' }}>
                      <div><strong style={{ color: 'var(--secondary)' }}>Population:</strong> {investigation.scope.population || 'unspecified'}</div>
                      <div><strong style={{ color: 'var(--secondary)' }}>Intervention:</strong> {investigation.scope.intervention || 'unspecified'}</div>
                      <div><strong style={{ color: 'var(--secondary)' }}>Comparator:</strong> {investigation.scope.comparator || 'unspecified'}</div>
                      <div><strong style={{ color: 'var(--secondary)' }}>Pathway:</strong> {investigation.scope.pathway || 'unspecified'}</div>
                      <div><strong style={{ color: 'var(--secondary)' }}>Outcome:</strong> {investigation.scope.outcome || 'unspecified'}</div>
                    </div>
                  </div>

                  {/* Limitations Panel */}
                  <div className="panel">
                    <div className="panel-header">
                      <span className="panel-title" style={{ fontSize: '14px' }}>Methodological Limitations</span>
                    </div>
                    <ul style={{ paddingLeft: '18px', fontSize: '12px', color: 'var(--secondary)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      {investigation.limitations.map((lim, i) => (
                        <li key={i}>{lim}</li>
                      ))}
                    </ul>
                  </div>

                  {/* Targeted Next Evidence */}
                  <div className="panel">
                    <div className="panel-header">
                      <span className="panel-title" style={{ fontSize: '14px' }}>Targeted Next Searches</span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      {investigation.insufficient_evidence.suggested_next_queries.map((qText, i) => (
                        <button
                          key={i}
                          type="button"
                          className="preset-tag"
                          onClick={() => setQuestion(qText)}
                          style={{ fontSize: '11px', textAlign: 'left' }}
                        >
                          🔍 {qText}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </main>

        {/* Source Detail Drawer */}
        {selectedPaper && (
          <div className="drawer-backdrop" onClick={() => setSelectedPaper(null)}>
            <div className="source-drawer" onClick={(e) => e.stopPropagation()}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="badge badge-tested">{selectedPaper.paper_id}</span>
                <button
                  type="button"
                  className="btn"
                  onClick={() => setSelectedPaper(null)}
                  style={{ height: '28px', padding: '0 8px' }}
                >
                  ✕ Close
                </button>
              </div>

              <h2 style={{ fontSize: '18px', fontWeight: 600, color: 'var(--text)' }}>
                {selectedPaper.title}
              </h2>

              <div style={{ fontSize: '13px', color: 'var(--secondary)' }}>
                <div><strong>Authors:</strong> {selectedPaper.authors?.join(', ') || 'N/A'}</div>
                <div><strong>Year:</strong> {selectedPaper.year ?? 'N/A'} · <strong>Design:</strong> {selectedPaper.study_design}</div>
                <div>
                  <strong>Canonical Link:</strong>{' '}
                  <a href={selectedPaper.source_url} target="_blank" rel="noreferrer">
                    {selectedPaper.source_url} ↗
                  </a>
                </div>
                <div><strong>Access:</strong> {selectedPaper.access_level.replace('_', ' ')}</div>
              </div>

              <div style={{ padding: '12px', background: 'var(--bg)', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: '11px', color: 'var(--muted)', marginBottom: '4px' }}>
                  RETRIEVED ABSTRACT (PUBLIC RECORD):
                </div>
                <p style={{ fontSize: '13px', lineHeight: '1.6', color: 'var(--text)' }}>
                  {selectedPaper.abstract_text || 'No abstract text returned by Europe PMC.'}
                </p>
              </div>

              <div>
                <h3 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '8px' }}>
                  Audited Evidence Records ({selectedPaper.evidence_records.length})
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {selectedPaper.evidence_records.map((er, idx) => (
                    <div
                      key={idx}
                      style={{ padding: '10px', background: 'var(--bg)', border: '1px solid var(--border)', fontSize: '12px' }}
                    >
                      <div style={{ display: 'flex', gap: '6px', marginBottom: '4px', flexWrap: 'wrap' }}>
                        <span className="badge badge-tested">{er.claim_type}</span>
                        <span className="badge badge-unresolved">{er.source_support_status}</span>
                      </div>
                      <div style={{ fontWeight: 500, color: 'var(--text)' }}>{er.claim}</div>
                      {er.supporting_passage && (
                        <blockquote className="passage-quote" style={{ marginTop: '6px' }}>
                          “{er.supporting_passage}”
                        </blockquote>
                      )}
                      {er.caveat && (
                        <div style={{ fontSize: '11px', color: 'var(--amber)', marginTop: '4px' }}>
                          ⚠️ {er.caveat}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ marginTop: 'auto', paddingTop: '12px', borderTop: '1px solid var(--border)', fontSize: '11px', color: 'var(--muted)' }}>
                Verification Note: All claims are audited strictly against retrieved public metadata and abstracts.
              </div>
            </div>
          </div>
        )}

        {/* Persistent Visible Footer Disclaimer */}
        <footer className="footer-disclaimer">
          <div>
            <strong>Scientific Research Notice:</strong> Converis is an exploratory research assistant for biomedical literature and does not provide clinical diagnosis or medical recommendations.
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px' }}>
            Omega v0.1.20 · Rejuve.bio Track · Buildathon Lisbon
          </div>
        </footer>
      </div>
    </div>
  );
};
