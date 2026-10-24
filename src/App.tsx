import React, { useState, useEffect, useMemo } from 'react';
import type { InvestigationResult, PaperEvidence } from './types';
import { ConverisEmblem } from './Emblem';
import { EvidenceMap, MapLegend, ClaimUnits, PaperUnits, TraceTimeline, Glossary, toneVar } from './viz';
import {
  CLAIM_DEFINITIONS,
  LINK_DEFINITIONS,
  SUPPORT_LABEL,
  claimBreakdown,
  claimLabel,
  findPaper,
  formatDate,
  formatShortDate,
  groupSessions,
  isVerified,
  layoutEvidenceMap,
  linkStatus,
  plainText,
  type SessionSummaryItem,
} from './evidence';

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

type View = 'overview' | 'studies' | 'gaps' | 'omega';
type LedgerFilter = 'all' | 'human' | 'trial' | 'verified';

type StoredSessionSummary = SessionSummaryItem;

interface OmegaRecalledMemory {
  investigation_id: string;
  timestamp: string;
  question: string;
  unresolved_gaps: string[];
  paper_ids: string[];
}

const NAV: { id: View; label: string; icon: React.ReactNode }[] = [
  {
    id: 'overview',
    label: 'Overview',
    icon: <path d="M2.5 3.5h11v9h-11zM2.5 7h11M7 7v5.5" />,
  },
  {
    id: 'studies',
    label: 'Studies',
    icon: <path d="M3 3.5h10M3 8h10M3 12.5h6" strokeLinecap="round" />,
  },
  {
    id: 'gaps',
    label: 'Gaps & conflicts',
    icon: (
      <>
        <circle cx="3.5" cy="8" r="2" />
        <circle cx="12.5" cy="8" r="2" strokeDasharray="1.6 1.6" />
        <path d="M5.5 8h2M9 8h1.5" strokeLinecap="round" />
      </>
    ),
  },
  {
    id: 'omega',
    label: 'Omega memory',
    icon: <path d="M3 5l3 3-3 3M7.5 11h5.5" strokeLinecap="round" strokeLinejoin="round" />,
  },
];

const Icon: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg className="icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    {children}
  </svg>
);

const Arrow = () => (
  <Icon>
    <path d="M3.5 8h9M8.5 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
  </Icon>
);

const TrashIcon: React.FC<{ className?: string }> = ({ className = 'icon' }) => (
  <svg
    className={className}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.35"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M2.5 4.2h11" />
    <path d="M6.2 4.2V2.8a1 1 0 0 1 1-1h1.6a1 1 0 0 1 1 1v1.4" />
    <path d="M3.9 4.2l.75 9a1.5 1.5 0 0 0 1.5 1.35h3.7a1.5 1.5 0 0 0 1.5-1.35l.75-9" />
    <path d="M6.6 7.2v4.6" />
    <path d="M9.4 7.2v4.6" />
  </svg>
);

const StatusPill: React.FC<{ status: string }> = ({ status }) => {
  const m = linkStatus(status);
  return <span className={`pill ${m.tone}`}>{m.label}</span>;
};

export const App: React.FC = () => {
  const [question, setQuestion] = useState('');
  const [humanOnly, setHumanOnly] = useState(true);
  const [maxPapers, setMaxPapers] = useState(6);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [investigation, setInvestigation] = useState<InvestigationResult | null>(null);
  const [initialLoadDone, setInitialLoadDone] = useState(false);
  const [selectedPaper, setSelectedPaper] = useState<PaperEvidence | null>(null);

  const [isListening, setIsListening] = useState(false);
  const recognitionRef = React.useRef<any>(null);

  const [view, setView] = useState<View>('overview');
  const [composing, setComposing] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedLink, setSelectedLink] = useState(0);
  const [ledgerFilter, setLedgerFilter] = useState<LedgerFilter>('all');

  const [omegaStatus, setOmegaStatus] = useState<{ checked: boolean; connected: boolean; version: string | null }>({
    checked: false,
    connected: false,
    version: null,
  });

  const [sessions, setSessions] = useState<StoredSessionSummary[]>([]);
  const [memoryQueryInput, setMemoryQueryInput] = useState('insulin signaling mechanism gap');
  const [memoryQueryLoading, setMemoryQueryLoading] = useState(false);
  const [recalledMemories, setRecalledMemories] = useState<OmegaRecalledMemory[] | null>(null);
  const [lastMemorySexpr, setLastMemorySexpr] = useState<string | null>(null);
  const [memoryError, setMemoryError] = useState<string | null>(null);

  const [probeInput, setProbeInput] = useState('time restricted eating HOMA-IR');
  const [probeCount, setProbeCount] = useState<number | null>(null);
  const [probeLoading, setProbeLoading] = useState(false);
  const [probeError, setProbeError] = useState<string | null>(null);

  useEffect(() => {
    if (theme === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
    else document.documentElement.removeAttribute('data-theme');
  }, [theme]);

  const refreshSessionsAndStatus = async () => {
    try {
      const statusRes = await fetch('/api/status');
      if (statusRes.ok) {
        const d = await statusRes.json();
        setOmegaStatus({
          checked: true,
          connected: Boolean(d.omega?.container_running),
          version: String(d.omega?.version ?? '').match(/v[\d.]+/)?.[0] ?? null,
        });
        if (Array.isArray(d.recent_investigations)) setSessions(d.recent_investigations);
      } else setOmegaStatus((s) => ({ ...s, checked: true, connected: false }));
    } catch {
      setOmegaStatus((s) => ({ ...s, checked: true, connected: false }));
    }
  };

  const showInvestigation = (inv: InvestigationResult) => {
    setInvestigation(inv);
    setQuestion(inv.question);
    const firstGap = inv.mechanism_chain.findIndex((l) => l.status !== 'directly_tested');
    setSelectedLink(Math.max(0, firstGap));
    setComposing(false);
  };

  useEffect(() => {
    refreshSessionsAndStatus();
    fetch('/api/investigations/inv_6d79a04e')
      .then((r) => (r.ok ? r.json() : fetch('/api/investigations/latest').then((r2) => (r2.ok ? r2.json() : null))))
      .then((data) => {
        const inv = data?.investigation || data;
        if (inv && inv.investigation_id) showInvestigation(inv);
      })
      .catch(() => {})
      .finally(() => setInitialLoadDone(true));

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
    const parentId =
      isFollowUpSession && investigation
        ? investigation.reused_memory?.prior_investigation_id || investigation.investigation_id
        : undefined;
    setLoading(true);
    setError(null);
    setSelectedPaper(null);
    try {
      const res = await fetch('/api/investigate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: qToRun,
          human_studies_prioritized: humanOnly,
          max_papers: maxPapers,
          continue_previous_session: isFollowUpSession,
          parent_investigation_id: parentId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Server returned ${res.status}`);
      showInvestigation(data.investigation || data);
      setView('overview');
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
      if (!res.ok) return;
      const data = await res.json();
      const inv = data.investigation || data;
      if (inv && inv.investigation_id) {
        showInvestigation(inv);
        setMobileMenuOpen(false);
      }
    } catch {
      // ignore
    }
  };

  const toggleListening = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Voice recognition is not supported in this browser. Please use Chrome, Edge, or Safari.');
      return;
    }
    if (isListening) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
      setIsListening(false);
      return;
    }
    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';
      recognition.onresult = (event: any) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            transcript += event.results[i][0].transcript;
          }
        }
        if (transcript.trim()) {
          setQuestion((prev) => (prev ? `${prev.trim()} ${transcript.trim()}` : transcript.trim()));
        }
      };
      recognition.onerror = () => setIsListening(false);
      recognition.onend = () => setIsListening(false);
      recognition.start();
      recognitionRef.current = recognition;
      setIsListening(true);
    } catch {
      setIsListening(false);
    }
  };

  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    title: string;
    isFork?: boolean;
    forkCount?: number;
    childIds?: string[];
  } | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && deleteTarget && !deleteBusy) {
        setDeleteTarget(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [deleteTarget, deleteBusy]);

  const requestDeleteSession = (id: string, title?: string, isFork?: boolean, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    document.querySelectorAll('.session-popover[open]').forEach((d) => d.removeAttribute('open'));
    const matched = sessions.find((s) => s.investigation_id === id);

    // Compute whether this is a root session with child forks
    const groups = groupSessions(sessions);
    const group = groups.find((g) => g.root.investigation_id === id);
    const forkCount = !isFork && group ? group.forks.length : 0;
    const childIds = !isFork && group ? group.forks.map((f) => f.investigation_id) : [];

    setDeleteTarget({
      id,
      title: title || matched?.question || id,
      isFork: Boolean(isFork),
      forkCount,
      childIds,
    });
  };

  const executeDeleteSession = async () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    const allTargetIds = new Set<string>([id, ...(deleteTarget.childIds || [])]);
    setDeleteBusy(true);
    try {
      const res = await fetch(`/api/investigations/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(`Server returned ${res.status}`);
      const data = await res.json().catch(() => ({}));
      if (Array.isArray(data?.deleted_ids)) {
        data.deleted_ids.forEach((did: string) => allTargetIds.add(did));
      }

      setSessions((prev) => prev.filter((s) => !allTargetIds.has(s.investigation_id)));

      if (investigation && allTargetIds.has(investigation.investigation_id)) {
        const remaining = sessions.filter((s) => !allTargetIds.has(s.investigation_id));
        if (remaining.length > 0) {
          handleSelectSession(remaining[0].investigation_id);
        } else {
          setInvestigation(null);
          startCompose();
        }
      }
      refreshSessionsAndStatus();
      setDeleteTarget(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setDeleteBusy(false);
    }
  };

  const startCompose = () => {
    setQuestion('');
    setComposing(true);
    setError(null);
    setMobileMenuOpen(false);
  };

  const reviseQuestion = () => {
    if (investigation) setQuestion(investigation.question);
    setComposing(true);
    setError(null);
    setMobileMenuOpen(false);
  };

  const handleQueryOmegaMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memoryQueryInput.trim()) return;
    setMemoryQueryLoading(true);
    setMemoryError(null);
    try {
      const res = await fetch('/api/memory/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: memoryQueryInput.trim() }),
      });
      if (!res.ok) throw new Error(`Omega memory query failed (${res.status}). Nothing was changed in memory.`);
      const data = await res.json();
      setRecalledMemories(data.matched_memories || []);
      setLastMemorySexpr(data.sexpr || null);
    } catch (err) {
      setMemoryError(err instanceof Error ? err.message : String(err));
    } finally {
      setMemoryQueryLoading(false);
    }
  };

  const handleProbe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!probeInput.trim()) return;
    setProbeLoading(true);
    setProbeError(null);
    try {
      const res = await fetch('/api/tools/search-literature', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: probeInput.trim(), human_studies_priority: humanOnly, max_records: maxPapers }),
      });
      if (!res.ok) throw new Error(`Europe PMC probe failed (${res.status})`);
      const data = await res.json();
      setProbeCount(data.result?.totalHitCount ?? 0);
    } catch (err) {
      setProbeError(err instanceof Error ? err.message : String(err));
    } finally {
      setProbeLoading(false);
    }
  };

  const cite = (id: string) => {
    const p = investigation && findPaper(investigation.papers, id);
    return p ? (
      <button key={id} type="button" className="cite" onClick={() => setSelectedPaper(p)} title={plainText(p.title)}>
        {id}
      </button>
    ) : (
      <span key={id} className="cite missing" title="Cited ID is not among the inspected studies; support unverified">
        {id} · not inspected
      </span>
    );
  };

  const goTo = (v: View) => {
    setComposing(false);
    setView(v);
    setMobileMenuOpen(false);
  };

  const mapLayout = useMemo(() => (investigation ? layoutEvidenceMap(investigation) : null), [investigation]);
  const claims = useMemo(() => (investigation ? claimBreakdown(investigation.papers) : null), [investigation]);
  const sessionGroups = useMemo(() => groupSessions(sessions), [sessions]);

  const filteredPapers = investigation
    ? investigation.papers.filter((p) => {
        if (ledgerFilter === 'human') return p.is_human_study;
        if (ledgerFilter === 'trial') return /trial|rct|randomi[sz]ed/i.test(p.study_design || '');
        if (ledgerFilter === 'verified') return p.evidence_records.some((r) => isVerified(r.source_support_status));
        return true;
      })
    : [];

  const humanCount = investigation?.papers.filter((p) => p.is_human_study).length ?? 0;
  const trialCount = investigation?.papers.filter((p) => /trial|rct|randomi[sz]ed/i.test(p.study_design || '')).length ?? 0;
  const verifiedPaperCount =
    investigation?.papers.filter((p) => p.evidence_records.some((r) => isVerified(r.source_support_status))).length ?? 0;
  const directLinks = investigation?.mechanism_chain.filter((l) => l.status === 'directly_tested').length ?? 0;
  const abstractOnly = investigation?.papers.every((p) => p.access_level !== 'full_text') ?? false;
  const link = investigation?.mechanism_chain[selectedLink] ?? null;
  const showCompose = composing || (initialLoadDone && !investigation);

  const navCount: Record<View, number | null> = {
    overview: null,
    studies: investigation?.papers.length ?? null,
    gaps: investigation ? investigation.unresolved_gaps.length + investigation.conflicts.length : null,
    omega: investigation?.trace_events.length ?? null,
  };

  return (
    <div className="app-frame">
      <header className="mobile-bar">
        <div className="brand">
          <ConverisEmblem size={26} />
          <div className="brand-title-row">
            <span className="brand-name">Converis</span>
            <span className="brand-by">by Clarteon</span>
          </div>
        </div>
        <button
          type="button"
          className="btn ghost"
          aria-expanded={mobileMenuOpen}
          aria-controls="sidebar"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          {mobileMenuOpen ? 'Close' : 'Menu'}
        </button>
      </header>

      <aside id="sidebar" className={`sidebar ${mobileMenuOpen ? 'open' : ''}`} aria-label="Workspace navigation">
        <div className="side-head">
        <div className="brand">
          <ConverisEmblem />
          <div className="brand-titles">
            <div className="brand-title-row">
              <span className="brand-name">Converis</span>
              <span className="brand-by">by Clarteon</span>
            </div>
            <span className="brand-sub">Mechanism gap auditor</span>
          </div>
        </div>

        <button
          type="button"
          className={`new-audit ${showCompose ? 'current' : ''}`}
          aria-current={showCompose ? 'page' : undefined}
          onClick={startCompose}
        >
          <span className="new-audit-icon" aria-hidden="true">
            <Icon>
              <path d="M8 3.5v9M3.5 8h9" strokeLinecap="round" />
            </Icon>
          </span>
          <span className="new-audit-text">New audit</span>
        </button>

        {investigation && (
          <nav className="nav" aria-label="Investigation views">
            {NAV.map((n) => (
              <button
                key={n.id}
                type="button"
                className={`nav-item ${!showCompose && view === n.id ? 'active' : ''}`}
                aria-current={!showCompose && view === n.id ? 'page' : undefined}
                onClick={() => goTo(n.id)}
              >
                <Icon>{n.icon}</Icon>
                <span className="nav-label">{n.label}</span>
                {navCount[n.id] != null && <span className="nav-count num">{navCount[n.id]}</span>}
              </button>
            ))}
          </nav>
        )}
        </div>

        <div className="side-section">
          <h2 className="side-label">Recent audits</h2>
          {sessionGroups.length === 0 ? (
            <p className="side-empty">Saved audits appear here after your first run.</p>
          ) : (
            <ul className="session-list">
              {sessionGroups.slice(0, 6).map(({ root: s, forks }) => {
                const active = !showCompose && investigation?.investigation_id === s.investigation_id;
                const stamp = formatShortDate(s.created_at);
                return (
                  <li key={s.investigation_id} className="session-group">
                    <div className="session-card-row">
                      <button
                        type="button"
                        className={`session ${active ? 'active' : ''}`}
                        aria-current={active ? 'true' : undefined}
                        onClick={() => handleSelectSession(s.investigation_id)}
                      >
                        <span className="session-q">{s.question}</span>
                        <span className="session-quick num">
                          <span className="session-stats">
                            {s.saved_to_omega && <span className="saved-dot" title="Saved to Omega memory" />}
                            <span>
                              {s.papers_inspected} {s.papers_inspected === 1 ? 'study' : 'studies'} · {s.unresolved_gaps_count}{' '}
                              {s.unresolved_gaps_count === 1 ? 'gap' : 'gaps'}
                            </span>
                          </span>
                          {stamp && <span className="session-time">{stamp}</span>}
                        </span>
                      </button>
                      <details className="session-popover">
                        <summary className="session-dots" aria-label="Audit options" title="Audit options">
                          <svg viewBox="0 0 16 16" fill="currentColor" className="icon dots-icon" aria-hidden="true">
                            <circle cx="8" cy="3.5" r="1.3" />
                            <circle cx="8" cy="8" r="1.3" />
                            <circle cx="8" cy="12.5" r="1.3" />
                          </svg>
                        </summary>
                        <div className="session-menu">
                          <button
                            type="button"
                            className="session-action delete"
                            onClick={(e) => {
                              e.currentTarget.closest('details')?.removeAttribute('open');
                              requestDeleteSession(s.investigation_id, s.question, false, e);
                            }}
                          >
                            <TrashIcon className="icon action-icon" />
                            <span>Delete audit</span>
                          </button>
                        </div>
                      </details>
                    </div>
                    {forks.length > 0 && (
                      <ul className="session-forks" aria-label="Continued threads">
                        {forks.map((f, idx) => {
                          const forkActive = !showCompose && investigation?.investigation_id === f.investigation_id;
                          const forkStamp = formatShortDate(f.created_at);
                          const sameQ = f.question.trim() === s.question.trim();
                          return (
                            <li key={f.investigation_id}>
                              <div className="session-card-row">
                                <button
                                  type="button"
                                  className={`session-fork ${forkActive ? 'active' : ''}`}
                                  aria-current={forkActive ? 'true' : undefined}
                                  onClick={() => handleSelectSession(f.investigation_id)}
                                >
                                  <span className="fork-title">
                                    {sameQ ? `Continued thread #${idx + 1}` : f.question}
                                  </span>
                                  <span className="fork-quick num">
                                    <span className="session-stats">
                                      {f.saved_to_omega && <span className="saved-dot" title="Saved to Omega memory" />}
                                      <span>
                                        {f.papers_inspected} {f.papers_inspected === 1 ? 'study' : 'studies'} ·{' '}
                                        {f.unresolved_gaps_count} {f.unresolved_gaps_count === 1 ? 'gap' : 'gaps'}
                                      </span>
                                    </span>
                                    {forkStamp && <span className="session-time">{forkStamp}</span>}
                                  </span>
                                </button>
                                <details className="session-popover fork-popover">
                                  <summary className="session-dots" aria-label="Thread options" title="Thread options">
                                    <svg viewBox="0 0 16 16" fill="currentColor" className="icon dots-icon" aria-hidden="true">
                                      <circle cx="8" cy="3.5" r="1.3" />
                                      <circle cx="8" cy="8" r="1.3" />
                                      <circle cx="8" cy="12.5" r="1.3" />
                                    </svg>
                                  </summary>
                                  <div className="session-menu">
                                    <button
                                      type="button"
                                      className="session-action delete"
                                      onClick={(e) => {
                                        e.currentTarget.closest('details')?.removeAttribute('open');
                                        requestDeleteSession(f.investigation_id, f.question, true, e);
                                      }}
                                    >
                                      <TrashIcon className="icon action-icon" />
                                      <span>Delete thread</span>
                                    </button>
                                  </div>
                                </details>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="side-foot">
          <div className="side-foot-row">
          <div className="omega-status" role="status">
            <span className={`dot ${!omegaStatus.checked ? 'pending' : omegaStatus.connected ? 'ok' : 'off'}`} />
            <span className="omega-text">
              <span>{!omegaStatus.checked ? 'Checking Omega…' : omegaStatus.connected ? 'Omega online' : 'Omega offline'}</span>
              {omegaStatus.connected && omegaStatus.version && (
                <span className="omega-version num">{omegaStatus.version}</span>
              )}
            </span>
          </div>
          <div className="theme-toggle" role="group" aria-label="Theme">
            {(
              [
                [
                  'light',
                  <>
                    <circle cx="8" cy="8" r="2.8" />
                    <path
                      d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M3.4 12.6l1.1-1.1M11.5 4.5l1.1-1.1"
                      strokeLinecap="round"
                    />
                  </>,
                ],
                ['dark', <path d="M13 9.6A5.5 5.5 0 0 1 6.4 3a5.5 5.5 0 1 0 6.6 6.6Z" strokeLinejoin="round" />],
              ] as const
            ).map(([t, icon]) => (
              <button
                key={t}
                type="button"
                aria-label={`${t === 'light' ? 'Light' : 'Dark'} theme`}
                aria-pressed={theme === t}
                title={`${t === 'light' ? 'Light' : 'Dark'} theme`}
                className={theme === t ? 'on' : ''}
                onClick={() => setTheme(t)}
              >
                <Icon>{icon}</Icon>
              </button>
            ))}
          </div>
          </div>
          <div className="side-foot-tagline" title="Converis: The mechanism gap auditor for human longevity research">
            Auditing whether longevity mechanisms were actually tested in humans.
          </div>
        </div>
      </aside>
      {mobileMenuOpen && <div className="scrim" onClick={() => setMobileMenuOpen(false)} />}

      <main className="sheet" id="main">
        {!initialLoadDone && !investigation && (
          <div className="loading-block" role="status">
            Loading the latest saved audit…
          </div>
        )}

        {showCompose && (
          <section className="compose view-enter" aria-labelledby="compose-title">
            <div className="tagline-badge">
              <span className="tagline-dot" />
              <span>Proving whether molecular mechanisms were actually measured in human trials—or just assumed.</span>
            </div>
            <h1 id="compose-title">New mechanism audit</h1>
            <p className="lede">
              Ask how an intervention is supposed to change a clinical outcome. Omega plans the search, Converis
              retrieves Europe PMC abstracts and marks which steps of the mechanism were actually measured.
            </p>

            <form
              className="compose-form"
              onSubmit={(e) => {
                e.preventDefault();
                handleRun(false);
              }}
            >
              <div className="field-head">
                <label htmlFor="question-input" className="field-label">
                  Research question
                </label>
                <button
                  type="button"
                  className={`btn-voice ${isListening ? 'listening' : ''}`}
                  onClick={toggleListening}
                  title={isListening ? 'Listening… click to stop' : 'Prompt via voice (Speech to text)'}
                  aria-pressed={isListening}
                >
                  <span className={`voice-dot ${isListening ? 'pulse' : ''}`} aria-hidden="true" />
                  <svg className="icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                    <path d="M8 2a2.5 2.5 0 0 0-2.5 2.5v4a2.5 2.5 0 0 0 5 0v-4A2.5 2.5 0 0 0 8 2Z" />
                    <path d="M3.5 7.5a4.5 4.5 0 0 0 9 0M8 12v2.5M5.5 14.5h5" strokeLinecap="round" />
                  </svg>
                  <span>{isListening ? 'Listening…' : 'Voice input'}</span>
                </button>
              </div>
              <textarea
                id="question-input"
                className="question-input"
                rows={3}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Intervention, proposed intracellular mechanism, and the clinical outcome"
                disabled={loading}
              />
              <div className="options">
                <div className="option">
                  <span className="option-label" id="human-label">
                    Prioritize human studies
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={humanOnly}
                    aria-labelledby="human-label"
                    className="switch"
                    onClick={() => setHumanOnly(!humanOnly)}
                    disabled={loading}
                  >
                    <span className="switch-thumb" />
                  </button>
                  <span className="option-state">{humanOnly ? 'On' : 'Off'}</span>
                </div>
                <div className="option cap-option">
                  <div className="cap-info">
                    <span className="option-label" id="cap-label">
                      Studies to inspect
                    </span>
                    <span className="cap-readout num">
                      <strong>{maxPapers}</strong> {maxPapers === 1 ? 'study' : 'studies'}
                    </span>
                  </div>
                  <div className="cap-control" role="group" aria-labelledby="cap-label">
                    <button
                      type="button"
                      className="cap-step-btn"
                      aria-label="Decrease papers"
                      onClick={() => setMaxPapers((n) => Math.max(1, n - 1))}
                      disabled={loading || maxPapers <= 1}
                    >
                      <Icon><path d="M3.5 8h9" strokeLinecap="round" /></Icon>
                    </button>
                    <input
                      type="range"
                      min="1"
                      max="10"
                      value={maxPapers}
                      onChange={(e) => setMaxPapers(Number(e.target.value))}
                      className="cap-slider"
                      aria-label="Number of studies to inspect (1 to 10)"
                      disabled={loading}
                    />
                    <button
                      type="button"
                      className="cap-step-btn"
                      aria-label="Increase papers"
                      onClick={() => setMaxPapers((n) => Math.min(10, n + 1))}
                      disabled={loading || maxPapers >= 10}
                    >
                      <Icon><path d="M8 3.5v9M3.5 8h9" strokeLinecap="round" /></Icon>
                    </button>
                    <div className="cap-presets" role="group" aria-label="Quick study count presets">
                      {[3, 5, 8, 10].map((n) => (
                        <button
                          key={n}
                          type="button"
                          className={`cap-preset num ${maxPapers === n ? 'active' : ''}`}
                          onClick={() => setMaxPapers(n)}
                          disabled={loading}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
              <div className="compose-row">
                <p className="hint">
                  Searches public literature only. Coverage is not exhaustive. Do not enter personal health information.
                </p>
                <span className="spacer" />
                {investigation && (
                  <button type="button" className="btn ghost" onClick={() => setComposing(false)} disabled={loading}>
                    Cancel
                  </button>
                )}
                <button type="submit" className="btn primary" disabled={loading || !question.trim()}>
                  {loading ? 'Running audit…' : 'Run audit'}
                  {!loading && <Arrow />}
                </button>
              </div>
              {loading && (
                <p className="hint" role="status">
                  Waiting for the Omega runtime to plan, search and validate passages. Results appear when it returns.
                </p>
              )}
            </form>

            {error && (
              <div className="error-box" role="alert">
                <span>
                  <strong>The audit failed.</strong> {error} Your question is kept.
                </span>
                <button type="button" className="btn ghost small" onClick={() => handleRun(false)}>
                  Retry
                </button>
              </div>
            )}

            <h2 className="section-title">Start from a pathway</h2>
            <div className="seed-grid">
              {SEED_QUESTIONS.map((sq) => (
                <button
                  key={sq.label}
                  type="button"
                  className={`seed ${question === sq.question ? 'chosen' : ''}`}
                  onClick={() => {
                    setQuestion(sq.question);
                    document.getElementById('question-input')?.focus();
                  }}
                  disabled={loading}
                >
                  <span className="seed-title">{sq.label}</span>
                  <span className="seed-path">{sq.pathwayTag}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {investigation && !showCompose && (
          <>
            <header className="page-head">
              <div className="page-head-top">
                <div className="audit-meta num">
                  <span className="meta-id">Audit {investigation.investigation_id}</span>
                  {investigation.is_followup_session && (
                    <span className="meta-chip">
                      Continued thread
                      {investigation.reused_memory?.prior_investigation_id
                        ? ` · from ${investigation.reused_memory.prior_investigation_id}`
                        : ''}
                    </span>
                  )}
                  {formatDate(investigation.scope.search_timestamp || investigation.created_at) && (
                    <span className="meta-time">
                      Searched {formatDate(investigation.scope.search_timestamp || investigation.created_at)}
                    </span>
                  )}
                </div>
              <div className="page-actions">
                <button type="button" className="btn ghost" onClick={reviseQuestion} title="Revise and re-run this question">
                  Revise question
                </button>
                <details className="menu">
                  <summary className="btn ghost">Export</summary>
                  <div className="menu-pop">
                    <a href={`/api/investigations/${investigation.investigation_id}/export?format=json`} download>
                      Evidence as JSON
                    </a>
                    <a href={`/api/investigations/${investigation.investigation_id}/export?format=csv`} download>
                      Evidence as CSV
                    </a>
                  </div>
                </details>
                <button
                  type="button"
                  className="btn ghost danger"
                  onClick={(e) => {
                    const isFork = Boolean(
                      investigation.is_followup_session ||
                      investigation.reused_memory?.prior_investigation_id
                    );
                    requestDeleteSession(investigation.investigation_id, investigation.question, isFork, e);
                  }}
                  title={
                    investigation.is_followup_session || investigation.reused_memory?.prior_investigation_id
                      ? 'Delete this continued thread'
                      : 'Delete this audit session'
                  }
                >
                  <TrashIcon />
                  {investigation.is_followup_session || investigation.reused_memory?.prior_investigation_id
                    ? 'Delete thread'
                    : 'Delete'}
                </button>
                <button
                  type="button"
                  className="btn primary"
                  onClick={() => handleRun(true)}
                  disabled={loading}
                  title="Run again, recalling this thread from Omega memory"
                >
                  {loading ? 'Running…' : 'Continue thread'}
                  {!loading && <Arrow />}
                </button>
              </div>
              </div>
              <h1 className="question-title">{investigation.question}</h1>
              <div className="scope-ledger">
                <dl className="scope" aria-label="Normalized search scope">
                  {(
                    [
                      ['Population', investigation.scope.population],
                      ['Intervention', investigation.scope.intervention],
                      ['Comparator', investigation.scope.comparator],
                      ['Pathway', investigation.scope.pathway],
                      ['Outcome', investigation.scope.outcome],
                      ['Timeframe', investigation.scope.timeframe],
                    ] as const
                  ).map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd className={v ? '' : 'dash'}>{v ?? 'Not specified'}</dd>
                    </div>
                  ))}
                </dl>
                <details className="query-details">
                  <summary>
                    Searched {investigation.scope.search_sources.join(', ') || 'source not recorded'} ·{' '}
                    {investigation.scope.papers_inspected} inspected
                    {investigation.scope.records_found != null &&
                      ` of ${investigation.scope.records_found.toLocaleString()} records`}{' '}
                    · human studies {investigation.scope.human_studies_prioritized ? 'prioritized' : 'not prioritized'} ·
                    show query
                  </summary>
                  {investigation.scope.search_queries.map((q, i) => (
                    <code key={i}>{q}</code>
                  ))}
                  <p className="hint">Search results are not comprehensive evidence; coverage is limited to these records.</p>
                </details>
              </div>
            </header>

            {loading && (
              <div className="notice" role="status">
                <span className="spinner" aria-hidden="true" />
                Running the follow-up audit through Omega. The results below stay until the new ones return.
              </div>
            )}

            {error && (
              <div className="error-box" role="alert">
                <span>
                  <strong>The follow-up audit failed.</strong> {error} The results below are from the previous run.
                </span>
                <button type="button" className="btn ghost small" onClick={() => handleRun(true)}>
                  Retry
                </button>
              </div>
            )}

            {investigation.reused_memory && (
              <div className={`notice ${investigation.reused_memory.retrieved ? 'pos' : 'warn'}`}>
                <div>
                  <strong>
                    {investigation.reused_memory.retrieved
                      ? `Continued from Omega memory: audit ${investigation.reused_memory.prior_investigation_id ?? ''}`
                      : 'No prior audit was recalled from Omega memory'}
                  </strong>
                  {investigation.reused_memory.retrieved && (
                    <p>
                      Reused {investigation.reused_memory.reused_paper_ids.length} paper IDs and{' '}
                      {investigation.reused_memory.reused_unresolved_gaps.length} unresolved gaps
                      {investigation.reused_memory.prior_question && ` from “${investigation.reused_memory.prior_question}”`}.
                    </p>
                  )}
                  {investigation.reused_memory.scope_mismatch_warning && (
                    <p>{investigation.reused_memory.scope_mismatch_warning}</p>
                  )}
                </div>
              </div>
            )}

            {investigation.status !== 'complete' && (
              <div className="notice warn" role="status">
                <div>
                  <strong>Partial result ({investigation.status}).</strong>
                  <p>Some steps did not finish. Check the tool calls under Omega memory to see what is still trustworthy.</p>
                </div>
              </div>
            )}

            {view === 'overview' && investigation.insufficient_evidence.is_insufficient && (
              <div className="notice warn">
                <div>
                  <strong>
                    Insufficient evidence: {investigation.insufficient_evidence.reason_category.replace(/_/g, ' ')}
                  </strong>
                  <p>{investigation.insufficient_evidence.plain_language_statement}</p>
                </div>
                <button type="button" className="btn ghost small" onClick={() => goTo('gaps')}>
                  What would change this
                </button>
              </div>
            )}

            {view === 'overview' && (
              <div className="overview view-enter" key={`o-${investigation.investigation_id}`}>
                <section className="card answer" aria-labelledby="answer-title">
                  <div className="card-head">
                    <h2 id="answer-title">Answer</h2>
                    {abstractOnly && <span className="pill neutral">Abstract-only assessment</span>}
                  </div>
                  {investigation.short_answer.length === 0 && (
                    <p className="empty-line">No synthesized answer was returned for this investigation.</p>
                  )}
                  {investigation.short_answer.map((stmt) => (
                    <div key={stmt.statement_id} className="statement">
                      <p className="answer-text">{stmt.text}</p>
                      {stmt.supporting_passage && (
                        <blockquote className="quote">
                          <span>“{stmt.supporting_passage}”</span>
                        </blockquote>
                      )}
                      <div className="statement-foot">
                        <span className={`pill ${isVerified(stmt.source_support_status) ? 'pos' : 'warn'}`}>
                          {SUPPORT_LABEL[stmt.source_support_status]}
                        </span>
                        <span className="pill neutral">{claimLabel(stmt.claim_type)}</span>
                        <span className="cites">
                          {stmt.paper_ids.length ? stmt.paper_ids.map(cite) : <span className="dash">No source cited</span>}
                        </span>
                      </div>
                      {stmt.caveat && <p className="caveat">{stmt.caveat}</p>}
                    </div>
                  ))}
                  <p className="answer-disclaimer">Research support, not medical advice. Verify against the original publications.</p>
                </section>

                <section className="card figures" aria-label="Audit at a glance">
                  <div className="figure">
                    <span className="fig-label">Mechanism links directly tested</span>
                    <span className="fig-value num">
                      {directLinks}
                      <span className="fig-of"> of {investigation.mechanism_chain.length}</span>
                    </span>
                    <span className="fig-note">
                      {investigation.mechanism_chain.length - directLinks} steps rest on inference or hypothesis
                    </span>
                  </div>
                  <div className="figure">
                    <span className="fig-label">Studies inspected</span>
                    <span className="fig-value num">
                      {investigation.scope.papers_inspected}
                      {investigation.scope.records_found != null && (
                        <span className="fig-of"> of {investigation.scope.records_found.toLocaleString()} records</span>
                      )}
                    </span>
                    <span className="fig-note">
                      {humanCount} human · {investigation.scope.search_sources.join(', ') || 'source not recorded'}
                    </span>
                  </div>
                  <div className="figure">
                    <span className="fig-label">Claims with a verified passage</span>
                    <span className="fig-value num">
                      {claims?.verified ?? 0}
                      <span className="fig-of"> of {claims?.total ?? 0}</span>
                    </span>
                    <span className="fig-note">Checked against retrieved abstract text</span>
                  </div>
                  <div className="figure">
                    <span className="fig-label">Omega memory</span>
                    <span className="fig-value small">
                      {investigation.memory_status.saved_to_omega ? 'Saved' : 'Not saved'}
                    </span>
                    <span className="fig-note">
                      {investigation.memory_status.saved_to_omega
                        ? formatDate(investigation.memory_status.timestamp) ?? 'Save confirmed by Omega'
                        : investigation.memory_status.error ?? 'No confirmed save response'}
                    </span>
                  </div>
                </section>

                <section className="card map-card" aria-labelledby="map-title">
                  <div className="card-head">
                    <div>
                      <h2 id="map-title">Evidence map</h2>
                      <p className="card-sub">
                        Which inspected studies are cited for each step. A connection is a citation, not proof the
                        step was measured.
                      </p>
                    </div>
                  </div>
                  <div className="map-scroll">
                    {mapLayout && (
                      <EvidenceMap
                        key={investigation.investigation_id}
                        layout={mapLayout}
                        selected={selectedLink}
                        onSelectLink={setSelectedLink}
                        onOpenPaper={setSelectedPaper}
                      />
                    )}
                  </div>
                  <MapLegend />
                  <Glossary title="What the step statuses mean" items={LINK_DEFINITIONS} />
                  {mapLayout && mapLayout.unmatchedIds.length > 0 && (
                    <p className="hint">
                      {mapLayout.unmatchedIds.length} cited ID(s) are not among the inspected studies and are not drawn:{' '}
                      {mapLayout.unmatchedIds.join(', ')}
                    </p>
                  )}
                </section>

                <section className="card link-card" aria-labelledby="link-title">
                  <div className="card-head">
                    <h2 id="link-title">
                      Step {investigation.mechanism_chain.length ? selectedLink + 1 : 0} of{' '}
                      {investigation.mechanism_chain.length}
                    </h2>
                    <div className="stepper" role="tablist" aria-label="Mechanism steps">
                      {investigation.mechanism_chain.map((l, i) => (
                        <button
                          key={l.link_id || i}
                          type="button"
                          role="tab"
                          aria-selected={i === selectedLink}
                          aria-label={`Step ${i + 1}: ${linkStatus(l.status).label}`}
                          className={`step ${i === selectedLink ? 'on' : ''}`}
                          style={{ '--c': toneVar(linkStatus(l.status).tone) } as React.CSSProperties}
                          onClick={() => setSelectedLink(i)}
                        >
                          {i + 1}
                        </button>
                      ))}
                    </div>
                  </div>
                  {link ? (
                    <div className="link-detail view-enter" key={selectedLink}>
                      <p className="route">
                        <span>{link.from_node}</span>
                        <span className="route-arrow" aria-label="to">
                          ↓
                        </span>
                        <span>{link.to_node}</span>
                      </p>
                      <div>
                        <StatusPill status={link.status} />
                      </div>
                      <dl className="facts">
                        <div>
                          <dt>Measured in the inspected studies</dt>
                          <dd>{link.what_was_measured || <span className="dash">Not reported</span>}</dd>
                        </div>
                        <div className="gap">
                          <dt>Evidence that would upgrade this step</dt>
                          <dd>{link.missing_evidence_to_upgrade || <span className="dash">Not reported</span>}</dd>
                        </div>
                        {link.rationale && (
                          <div>
                            <dt>Rationale</dt>
                            <dd>{link.rationale}</dd>
                          </div>
                        )}
                        {link.omega_stv && (
                          <div>
                            <dt>Omega NAL truth value</dt>
                            <dd className="num">
                              frequency {link.omega_stv.frequency.toFixed(2)} · confidence{' '}
                              {link.omega_stv.confidence.toFixed(2)} · {link.omega_stv.action_tier.toLowerCase()}
                            </dd>
                          </div>
                        )}
                      </dl>
                      <div className="cites">
                        {link.supporting_paper_ids.length === 0 ? (
                          <span className="dash">No studies cited for this step</span>
                        ) : (
                          link.supporting_paper_ids.map(cite)
                        )}
                      </div>
                    </div>
                  ) : (
                    <p className="empty-line">No mechanism chain was returned.</p>
                  )}
                </section>
              </div>
            )}

            {view === 'studies' && (
              <div className="stack view-enter">
                <section className="card" aria-labelledby="claims-title">
                  <div className="card-head">
                    <div>
                      <h2 id="claims-title">What kind of evidence the claims are</h2>
                      <p className="card-sub">One square per claim extracted from the inspected studies.</p>
                    </div>
                  </div>
                  <ClaimUnits papers={investigation.papers} />
                  <Glossary title="What the claim labels mean" items={CLAIM_DEFINITIONS} />
                </section>

                <section className="card" aria-labelledby="ledger-title">
                  <div className="card-head">
                    <h2 id="ledger-title">Evidence ledger</h2>
                    <div className="segmented" role="group" aria-label="Filter studies">
                      {(
                        [
                          ['all', 'All', investigation.papers.length],
                          ['human', 'Human', humanCount],
                          ['trial', 'Trials', trialCount],
                          ['verified', 'Verified passage', verifiedPaperCount],
                        ] as [LedgerFilter, string, number][]
                      ).map(([id, label, n]) => (
                        <button
                          key={id}
                          type="button"
                          aria-pressed={ledgerFilter === id}
                          className={ledgerFilter === id ? 'on' : ''}
                          onClick={() => setLedgerFilter(id)}
                        >
                          {label} <span className="num">{n}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  {filteredPapers.length === 0 ? (
                    <p className="empty-box">No inspected study matches this filter.</p>
                  ) : (
                    <table className="ledger">
                      <thead>
                        <tr>
                          <th>Study</th>
                          <th>Design &amp; population</th>
                          <th>Reported effect</th>
                          <th>Claims</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredPapers.map((p) => (
                          <tr key={p.paper_id} onClick={() => setSelectedPaper(p)}>
                            <td data-label="Study">
                              <button type="button" className="row-title" onClick={() => setSelectedPaper(p)}>
                                {plainText(p.title)}
                              </button>
                              <span className="row-meta num">
                                {p.paper_id} · {p.year ?? 'year n/a'}
                                {p.is_human_study === false && ' · non-human'}
                              </span>
                              {p.possible_duplicate_of && (
                                <span className="pill warn dup" title={p.possible_duplicate_of}>
                                  Possible duplicate / cohort overlap
                                </span>
                              )}
                            </td>
                            <td data-label="Design & population">
                              <span>{p.study_design ?? <span className="dash">Design not reported</span>}</span>
                              <span className="row-meta">{p.population ?? 'Population not reported'}</span>
                            </td>
                            <td data-label="Reported effect" className="num">
                              {p.effect_estimate_text ?? <span className="dash">Not reported</span>}
                              {(p.p_value || p.confidence_interval) && (
                                <span className="row-meta">
                                  {[p.confidence_interval && `CI ${p.confidence_interval}`, p.p_value && `p ${p.p_value}`]
                                    .filter(Boolean)
                                    .join(' · ')}
                                </span>
                              )}
                            </td>
                            <td data-label="Claims">
                              <PaperUnits paper={p} />
                              <span className="row-meta">{p.access_level.replace(/_/g, ' ')}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </section>
              </div>
            )}

            {view === 'gaps' && (
              <div className="two-col view-enter">
                <div className="stack">
                  <section className="card" aria-labelledby="gaps-title">
                    <div className="card-head">
                      <h2 id="gaps-title">Unresolved gaps</h2>
                      <span className="pill warn">
                        {investigation.insufficient_evidence.reason_category.replace(/_/g, ' ')}
                      </span>
                    </div>
                    {investigation.unresolved_gaps.length === 0 ? (
                      <p className="empty-box">No unresolved gaps were reported in this search.</p>
                    ) : (
                      <ol className="gap-list">
                        {investigation.unresolved_gaps.map((g, i) => (
                          <li key={i}>{g}</li>
                        ))}
                      </ol>
                    )}
                    {investigation.insufficient_evidence.plain_language_statement && (
                      <p className="card-sub">{investigation.insufficient_evidence.plain_language_statement}</p>
                    )}
                  </section>

                  <section className="card" aria-labelledby="missing-title">
                    <div className="card-head">
                      <h2 id="missing-title">Missing or inaccessible evidence</h2>
                    </div>
                    {investigation.insufficient_evidence.missing_or_inaccessible_evidence.length === 0 ? (
                      <p className="empty-box">Nothing was reported as missing or inaccessible.</p>
                    ) : (
                      <ul className="plain-list">
                        {investigation.insufficient_evidence.missing_or_inaccessible_evidence.map((m, i) => (
                          <li key={i}>{m}</li>
                        ))}
                      </ul>
                    )}
                    {investigation.insufficient_evidence.what_was_searched_and_inspected && (
                      <p className="card-sub">
                        <strong>Searched and inspected: </strong>
                        {investigation.insufficient_evidence.what_was_searched_and_inspected}
                      </p>
                    )}
                  </section>

                  <section className="card" aria-labelledby="change-title">
                    <div className="card-head">
                      <h2 id="change-title">Evidence that would change the conclusion</h2>
                    </div>
                    <ul className="plain-list">
                      {(investigation.insufficient_evidence.evidence_that_would_change_conclusion.length > 0
                        ? investigation.insufficient_evidence.evidence_that_would_change_conclusion
                        : investigation.evidence_to_change_conclusion
                      ).map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </section>
                </div>

                <div className="stack">
                  <section className="card" aria-labelledby="next-title">
                    <div className="card-head">
                      <h2 id="next-title">Follow-up searches</h2>
                    </div>
                    {investigation.insufficient_evidence.suggested_next_queries.length === 0 ? (
                      <p className="empty-box">No follow-up searches were suggested.</p>
                    ) : (
                      <div className="followups">
                        {investigation.insufficient_evidence.suggested_next_queries.map((q, i) => (
                          <button
                            key={i}
                            type="button"
                            className="followup"
                            disabled={loading}
                            onClick={() => {
                              setQuestion(q);
                              handleRun(true, q);
                            }}
                          >
                            <span>{q}</span>
                            <Arrow />
                          </button>
                        ))}
                      </div>
                    )}
                  </section>

                  <section className="card" aria-labelledby="conflict-title">
                    <div className="card-head">
                      <h2 id="conflict-title">Conflicts between studies</h2>
                      <span className="num card-sub">{investigation.conflicts.length}</span>
                    </div>
                    {investigation.conflicts.length === 0 ? (
                      <p className="card-sub">
                        {investigation.no_conflict_statement || 'No clear conflict identified in inspected papers.'}
                      </p>
                    ) : (
                      investigation.conflicts.map((c) => (
                        <div key={c.conflict_id} className="conflict">
                          <p className="conflict-topic">
                            {c.topic}{' '}
                            <span className={`pill ${c.is_direct_contradiction ? 'neg' : 'warn'}`}>
                              {c.is_direct_contradiction ? 'Direct contradiction' : 'Apparent difference'}
                            </span>
                          </p>
                          <div className="cites">
                            {cite(c.paper_a_id)}
                            <span className="card-sub">vs</span>
                            {cite(c.paper_b_id)}
                          </div>
                          <dl className="facts compact">
                            {(
                              [
                                ['Population', c.population_comparison],
                                ['Intervention & dose', c.intervention_dose_comparison],
                                ['Comparator', c.comparator_comparison],
                                ['Outcome definition', c.outcome_definition_comparison],
                                ['Design & follow-up', c.design_and_followup_comparison],
                                ['Limitations', c.limitations_and_explanation],
                              ] as const
                            ).map(([k, v]) => (
                              <div key={k}>
                                <dt>{k}</dt>
                                <dd>{v}</dd>
                              </div>
                            ))}
                          </dl>
                        </div>
                      ))
                    )}
                  </section>

                  <section className="card" aria-labelledby="lim-title">
                    <div className="card-head">
                      <h2 id="lim-title">Limitations of this audit</h2>
                    </div>
                    <ul className="plain-list muted">
                      {investigation.limitations.map((l, i) => (
                        <li key={i}>{l}</li>
                      ))}
                    </ul>
                  </section>
                </div>
              </div>
            )}

            {view === 'omega' && (
              <div className="stack view-enter">
                <section className="card" aria-labelledby="trace-title">
                  <div className="card-head">
                    <div>
                      <h2 id="trace-title">Tool calls in this audit</h2>
                      <p className="card-sub">
                        Recorded start and finish times from the Omega runtime. Open a row for its summary and MeTTa
                        expression.
                      </p>
                    </div>
                    <span className={`pill ${investigation.omega_runtime.connected ? 'pos' : 'warn'}`}>
                      {investigation.omega_runtime.connected ? 'Ran on Omega' : 'Omega unreachable'}
                      {investigation.omega_runtime.version && ` · ${investigation.omega_runtime.version.match(/v[\d.]+/)?.[0] ?? ''}`}
                    </span>
                  </div>
                  <TraceTimeline events={investigation.trace_events} />
                  {investigation.omega_runtime.metta_atoms_evaluated.length > 0 && (
                    <details className="code-details">
                      <summary>{investigation.omega_runtime.metta_atoms_evaluated.length} MeTTa atoms evaluated</summary>
                      {investigation.omega_runtime.metta_atoms_evaluated.map((a, i) => (
                        <pre key={i}>{a}</pre>
                      ))}
                    </details>
                  )}
                </section>

                <div className="two-col">
                  <section className="card" aria-labelledby="mem-title">
                    <div className="card-head">
                      <h2 id="mem-title">Omega memory</h2>
                      <span className={`pill ${investigation.memory_status.saved_to_omega ? 'pos' : 'warn'}`}>
                        {investigation.memory_status.saved_to_omega ? 'Saved' : 'Not saved'}
                      </span>
                    </div>
                    <p className="card-sub">
                      {investigation.memory_status.saved_to_omega
                        ? `This audit was written to Omega memory${
                            formatDate(investigation.memory_status.timestamp)
                              ? ` on ${formatDate(investigation.memory_status.timestamp)}`
                              : ''
                          }; a new session can recall it.`
                        : `Omega did not confirm a save${
                            investigation.memory_status.error ? `: ${investigation.memory_status.error}` : '.'
                          }`}
                    </p>
                    <form className="inline-form" onSubmit={handleQueryOmegaMemory}>
                      <label htmlFor="mem-q" className="field-label">
                        Recall from memory
                      </label>
                      <div className="inline-row">
                        <input
                          id="mem-q"
                          className="text-input"
                          value={memoryQueryInput}
                          onChange={(e) => setMemoryQueryInput(e.target.value)}
                        />
                        <button type="submit" className="btn ghost" disabled={memoryQueryLoading}>
                          {memoryQueryLoading ? 'Recalling…' : 'Recall'}
                        </button>
                      </div>
                    </form>
                    {memoryError && <p className="error-line">{memoryError}</p>}
                    {recalledMemories !== null &&
                      (recalledMemories.length === 0 ? (
                        <p className="empty-box">Nothing in Omega memory matched this query.</p>
                      ) : (
                        <ul className="recall-list">
                          {recalledMemories.slice(0, 4).map((m, i) => (
                            <li key={m.investigation_id || i}>
                              <button type="button" onClick={() => handleSelectSession(m.investigation_id)}>
                                <span>{m.question}</span>
                                <span className="row-meta num">
                                  {m.investigation_id} · {m.paper_ids.length} paper IDs · {m.unresolved_gaps.length} gaps
                                </span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      ))}
                    {(lastMemorySexpr || investigation.memory_status.omega_remember_sexpr) && (
                      <details className="code-details">
                        <summary>MeTTa expressions</summary>
                        {investigation.memory_status.omega_remember_sexpr && (
                          <pre>{investigation.memory_status.omega_remember_sexpr}</pre>
                        )}
                        {lastMemorySexpr && <pre>{lastMemorySexpr}</pre>}
                      </details>
                    )}
                  </section>

                  <section className="card" aria-labelledby="probe-title">
                    <div className="card-head">
                      <h2 id="probe-title">Europe PMC quick probe</h2>
                    </div>
                    <p className="card-sub">Count matching records before running a full audit.</p>
                    <form className="inline-form" onSubmit={handleProbe}>
                      <label htmlFor="probe-q" className="field-label">
                        Search terms
                      </label>
                      <div className="inline-row">
                        <input
                          id="probe-q"
                          className="text-input"
                          value={probeInput}
                          onChange={(e) => setProbeInput(e.target.value)}
                        />
                        <button type="submit" className="btn ghost" disabled={probeLoading}>
                          {probeLoading ? 'Counting…' : 'Count hits'}
                        </button>
                      </div>
                    </form>
                    {probeError && <p className="error-line">{probeError}</p>}
                    {probeCount !== null && !probeError && (
                      <p className="probe-result num">
                        {probeCount.toLocaleString()} <span>records in Europe PMC</span>
                      </p>
                    )}
                    <div className="scope-block">
                      <span className="field-label">Queries used in this audit</span>
                      {investigation.scope.search_queries.map((q, i) => (
                        <code key={i}>{q}</code>
                      ))}
                    </div>
                  </section>
                </div>
              </div>
            )}
          </>
        )}

        <footer className="sheet-foot" role="contentinfo">
          <div className="sheet-foot-main">
            <div className="foot-shield">
              <svg className="icon foot-shield-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M8 2.2 3.2 4.3v4.2c0 3.3 2.1 6.3 4.8 7 2.7-.7 4.8-3.7 4.8-7V4.3L8 2.2Z" />
                <path d="M8 6v3.2M8 11.2h.01" />
              </svg>
              <div className="foot-shield-text">
                <strong className="foot-shield-title">Scientific Audit &amp; Research Decision Support</strong>
                <p className="foot-shield-desc">
                  {investigation?.disclaimer ||
                    'Converis audits mechanism plausibility from peer-reviewed literature. It is not clinical advice, diagnosis, or efficacy proof, and does not replace medical consultation.'}
                </p>
              </div>
            </div>
            <div className="foot-provenance">
              <span className="foot-pill">
                <span className="foot-dot verdigris" />
                <span>Track 01: Longevity &amp; Discovery</span>
              </span>
              <span className="foot-pill">
                <span className="foot-dot ochre" />
                <span>SingularityNET Omega v0.1.20</span>
              </span>
              <span className="foot-pill">
                <span>Europe PMC Open Access</span>
              </span>
              <span className="foot-pill author">
                <span>Team Clarteon · Aldrei Santua</span>
              </span>
            </div>
          </div>
        </footer>
      </main>

      {selectedPaper && (
        <div className="drawer-scrim" onClick={() => setSelectedPaper(null)}>
          <aside
            className="drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="drawer-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="drawer-top">
              <span className="row-meta num">
                {selectedPaper.paper_id}
                {selectedPaper.doi && ` · doi ${selectedPaper.doi}`}
              </span>
              <button type="button" className="btn ghost small" onClick={() => setSelectedPaper(null)} autoFocus>
                Close
              </button>
            </div>
            <h2 id="drawer-title" className="drawer-title">
              {plainText(selectedPaper.title)}
            </h2>
            <p className="card-sub">
              {selectedPaper.authors?.length ? selectedPaper.authors.join(', ') : 'Authors not listed'} ·{' '}
              {selectedPaper.year ?? 'year n/a'}
            </p>
            <div className="drawer-tags">
              <span className="pill neutral">
                {selectedPaper.access_level === 'abstract_only'
                  ? 'Abstract-only assessment'
                  : selectedPaper.access_level.replace(/_/g, ' ')}
              </span>
              {selectedPaper.is_human_study === false && <span className="pill warn">Non-human study</span>}
              {selectedPaper.possible_duplicate_of && (
                <span className="pill warn">Possible duplicate / cohort overlap</span>
              )}
            </div>
            {selectedPaper.possible_duplicate_of && <p className="caveat">{selectedPaper.possible_duplicate_of}</p>}
            <a href={selectedPaper.source_url} target="_blank" rel="noopener noreferrer" className="btn primary">
              Open source record
              <Icon>
                <path d="M5 11L11 5M6 5h5v5" strokeLinecap="round" strokeLinejoin="round" />
              </Icon>
            </a>

            <dl className="facts">
              {(
                [
                  ['Design', selectedPaper.study_design],
                  ['Population', selectedPaper.population],
                  ['Intervention', selectedPaper.intervention],
                  ['Comparator', selectedPaper.comparator],
                  ['Outcomes', selectedPaper.outcomes.join('; ') || null],
                  ['Reported effect', selectedPaper.effect_estimate_text],
                  ['Confidence interval', selectedPaper.confidence_interval],
                  ['p value', selectedPaper.p_value],
                ] as const
              ).map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v ?? <span className="dash">Not reported</span>}</dd>
                </div>
              ))}
            </dl>

            <h3 className="drawer-sub">Extracted claims ({selectedPaper.evidence_records.length})</h3>
            {selectedPaper.evidence_records.map((er, i) => (
              <div key={i} className="claim">
                <div className="drawer-tags">
                  <span className="pill neutral">{claimLabel(er.claim_type)}</span>
                  <StatusPill status={er.mechanism_status} />
                  <span className={`pill ${isVerified(er.source_support_status) ? 'pos' : 'warn'}`}>
                    {SUPPORT_LABEL[er.source_support_status]}
                  </span>
                </div>
                <p className="claim-text">{er.claim}</p>
                {er.supporting_passage ? (
                  <blockquote className="quote">
                    <span>“{er.supporting_passage}”</span>
                    {er.passage_location && <cite>{er.passage_location}</cite>}
                  </blockquote>
                ) : (
                  <p className="dash">No supporting passage retrieved</p>
                )}
                {er.caveat && <p className="caveat">{er.caveat}</p>}
              </div>
            ))}

            {selectedPaper.limitations.length > 0 && (
              <>
                <h3 className="drawer-sub">Limitations</h3>
                <ul className="plain-list muted">
                  {selectedPaper.limitations.map((l, i) => (
                    <li key={i}>{l}</li>
                  ))}
                </ul>
              </>
            )}
          </aside>
        </div>
      )}

      {deleteTarget && (
        <div
          className="modal-scrim"
          role="presentation"
          onClick={() => !deleteBusy && setDeleteTarget(null)}
        >
          <div
            className="confirm-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-delete-title"
            aria-describedby="confirm-delete-desc"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="confirm-icon-wrap" aria-hidden="true">
              <TrashIcon className="icon confirm-trash-icon" />
            </div>
            <div className="confirm-body">
              <h3 id="confirm-delete-title" className="confirm-title">
                {deleteTarget.isFork
                  ? 'Delete continued thread?'
                  : deleteTarget.forkCount && deleteTarget.forkCount > 0
                  ? `Delete audit session and ${deleteTarget.forkCount} continued thread${deleteTarget.forkCount > 1 ? 's' : ''}?`
                  : 'Delete audit session?'}
              </h3>
              <p id="confirm-delete-desc" className="confirm-desc">
                {deleteTarget.isFork
                  ? 'Are you sure you want to permanently delete this continued thread?'
                  : deleteTarget.forkCount && deleteTarget.forkCount > 0
                  ? `Are you sure you want to delete this audit session? All ${deleteTarget.forkCount} associated continued thread${deleteTarget.forkCount > 1 ? 's will' : ' will'} be permanently deleted with it in one go.`
                  : 'Are you sure you want to permanently delete this audit session?'}
              </p>
              <div className="confirm-target-box">
                <span className="confirm-target-q">{deleteTarget.title}</span>
                <span className="confirm-target-id num">{deleteTarget.id}</span>
              </div>
              {Boolean(deleteTarget.forkCount && deleteTarget.forkCount > 0) && (
                <div className="confirm-cascade-notice">
                  Includes {deleteTarget.forkCount} continued thread{deleteTarget.forkCount > 1 ? 's' : ''} linked to this audit.
                </div>
              )}
              <p className="confirm-note">
                This permanently erases the audit ledger, verified quotations, and Omega episodic memory traces. This action cannot be undone.
              </p>
            </div>
            <div className="confirm-actions">
              <button
                type="button"
                className="btn ghost"
                onClick={() => setDeleteTarget(null)}
                disabled={deleteBusy}
                autoFocus
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn danger"
                onClick={executeDeleteSession}
                disabled={deleteBusy}
              >
                {deleteBusy
                  ? 'Deleting…'
                  : deleteTarget.isFork
                  ? 'Delete thread'
                  : deleteTarget.forkCount && deleteTarget.forkCount > 0
                  ? 'Delete audit and threads'
                  : 'Delete permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
