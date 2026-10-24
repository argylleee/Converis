import type { EvidenceRecordItem, InvestigationResult, MechanismLink, PaperEvidence, TraceEvent } from './types';

export type Tone = 'pos' | 'soft' | 'warn' | 'neg' | 'neutral';

export const LINK_STATUS: Record<MechanismLink['status'], { label: string; tone: Tone; dash: string }> = {
  directly_tested: { label: 'Directly tested', tone: 'pos', dash: '' },
  indirectly_supported: { label: 'Indirectly supported', tone: 'soft', dash: '7 4' },
  hypothesized: { label: 'Hypothesized', tone: 'warn', dash: '4 4' },
  unresolved: { label: 'Unresolved', tone: 'warn', dash: '1.5 4' },
  contradicted: { label: 'Contradicted', tone: 'neg', dash: '' },
  not_assessed: { label: 'Not assessed', tone: 'neutral', dash: '1.5 4' },
};

export const linkStatus = (s: string) =>
  LINK_STATUS[s as MechanismLink['status']] ?? { label: s.replace(/_/g, ' '), tone: 'neutral' as Tone, dash: '1.5 4' };

export const CLAIM_TYPES: { key: EvidenceRecordItem['claim_type']; label: string; tone: Tone }[] = [
  { key: 'measured_finding', label: 'Measured finding', tone: 'pos' },
  { key: 'author_interpretation', label: 'Author interpretation', tone: 'soft' },
  { key: 'indirect_inference', label: 'Indirect inference', tone: 'neutral' },
  { key: 'hypothesis', label: 'Hypothesis', tone: 'warn' },
  { key: 'unknown', label: 'Unresolved / unknown', tone: 'neutral' },
];

/** Plain-language definitions shown in the UI glossary (wording from 01_PRODUCT/PRODUCT_BRIEF.md). */
export const CLAIM_DEFINITIONS: [string, string][] = [
  ['Measured finding', 'A value or endpoint the study reports measuring.'],
  ['Author interpretation', 'An explanation stated by the study authors.'],
  ['Indirect inference', 'An interpretation supported by related but non-direct evidence.'],
  ['Hypothesis', 'A proposed mechanism not directly established in the inspected study.'],
  ['Unresolved / unknown', 'Insufficient support in the inspected material.'],
];

export const LINK_DEFINITIONS: [string, string][] = [
  ['Directly tested', 'An inspected study measured this step itself.'],
  ['Indirectly supported', 'Related evidence points this way, but the step itself was not measured.'],
  ['Hypothesized', 'Proposed by authors or reviews; not measured in the inspected studies.'],
  ['Unresolved', 'The inspected material is not enough to say either way.'],
  ['Contradicted', 'Inspected evidence conflicts with this step; see Gaps & conflicts for scope.'],
  ['Not assessed', 'No inspected study addressed this step.'],
];

export const claimLabel = (k: string) => CLAIM_TYPES.find((c) => c.key === k)?.label ?? k.replace(/_/g, ' ');

export const SUPPORT_LABEL: Record<EvidenceRecordItem['source_support_status'], string> = {
  full_text_supported: 'Full-text supported',
  abstract_supported: 'Abstract supported',
  metadata_only: 'Metadata only',
  unverified: 'Unverified',
};

export const isVerified = (s: EvidenceRecordItem['source_support_status']) =>
  s === 'full_text_supported' || s === 'abstract_supported';

const idForms = (p: PaperEvidence) =>
  [p.paper_id, p.pmid, p.pmcid, p.pmid && `PMID:${p.pmid}`, p.pmcid && `PMCID:${p.pmcid}`, p.doi]
    .filter(Boolean)
    .map((s) => String(s).toLowerCase());

export const findPaper = (papers: PaperEvidence[], id: string) =>
  papers.find((p) => idForms(p).includes(id.toLowerCase())) ?? null;

export interface EvidenceMapLayout {
  height: number;
  nodes: { label: string; y: number }[];
  links: { link: MechanismLink; y: number; y1: number; y2: number; cited: number }[];
  studies: { paper: PaperEvidence; y: number; linkIdx: number[] }[];
  unmatchedIds: string[];
}

/** Lays out studies (left) against the linear mechanism chain (right). An edge means the
 *  study is cited for that link, not that the study tested it; the link status says that. */
export function layoutEvidenceMap(inv: Pick<InvestigationResult, 'papers' | 'mechanism_chain'>): EvidenceMapLayout {
  const chain = inv.mechanism_chain;
  const labels = chain.length ? [chain[0].from_node, ...chain.map((l) => l.to_node)] : [];
  const nodePitch = 104;
  const studyPitch = 44;
  const pad = 28;
  const chainSpan = Math.max(0, labels.length - 1) * nodePitch;
  const studySpan = Math.max(0, inv.papers.length - 1) * studyPitch;
  const span = Math.max(chainSpan, studySpan, 1);
  const height = span + pad * 2;
  const spread = (i: number, n: number, total: number) => pad + (span - total) / 2 + (n > 1 ? (i * total) / (n - 1) : total / 2);

  const nodes = labels.map((label, i) => ({ label, y: spread(i, labels.length, chainSpan) }));
  const unmatched = new Set<string>();
  const studies = inv.papers.map((paper, i) => ({
    paper,
    y: spread(i, inv.papers.length, studySpan),
    linkIdx: [] as number[],
  }));
  const links = chain.map((link, li) => {
    let cited = 0;
    for (const id of link.supporting_paper_ids) {
      const p = findPaper(inv.papers, id);
      const s = p && studies.find((st) => st.paper === p);
      if (s) {
        if (!s.linkIdx.includes(li)) s.linkIdx.push(li);
        cited++;
      } else unmatched.add(id);
    }
    const y1 = nodes[li].y;
    const y2 = nodes[li + 1].y;
    return { link, y: (y1 + y2) / 2, y1, y2, cited };
  });
  return { height, nodes, links, studies, unmatchedIds: [...unmatched] };
}

export function claimBreakdown(papers: PaperEvidence[]) {
  const records = papers.flatMap((p) => p.evidence_records);
  const rows = CLAIM_TYPES.map((c) => {
    const rs = records.filter((r) => r.claim_type === c.key);
    return { ...c, total: rs.length, verified: rs.filter((r) => isVerified(r.source_support_status)).length };
  });
  return { rows, total: records.length, verified: rows.reduce((a, r) => a + r.verified, 0) };
}

export function traceSpans(events: TraceEvent[]) {
  const t = (s: string | null) => (s ? Date.parse(s) : NaN);
  const starts = events.map((e) => t(e.started_at)).filter(Number.isFinite);
  if (!starts.length) return { totalMs: 0, spans: [] };
  const t0 = Math.min(...starts);
  const spans = events.map((e) => {
    const s = t(e.started_at);
    const c = t(e.completed_at);
    return {
      event: e,
      startMs: Number.isFinite(s) ? s - t0 : 0,
      durationMs: Number.isFinite(s) && Number.isFinite(c) ? Math.max(0, c - s) : null,
    };
  });
  const totalMs = Math.max(1, ...spans.map((s) => s.startMs + (s.durationMs ?? 0)));
  return { totalMs, spans };
}

/** Europe PMC titles arrive with escaped inline markup (e.g. "&lt;i&gt;Trigonella&lt;/i&gt;"); show plain text. */
export const plainText = (s: string) =>
  s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/<\/?[a-z][^>]*>/gi, '');

export const formatMs = (ms: number) => (ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`);

export const formatDate = (iso: string | null | undefined) => {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? null
    : d.toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

export const formatShortDate = (iso: string | null | undefined) => {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? null
    : d.toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false });
};

export interface SessionSummaryItem {
  investigation_id: string;
  created_at: string;
  question: string;
  pathway?: string | null;
  papers_inspected: number;
  unresolved_gaps_count: number;
  saved_to_omega: boolean;
  is_followup_session?: boolean;
  parent_investigation_id?: string | null;
}

export interface SessionGroup {
  root: SessionSummaryItem;
  forks: SessionSummaryItem[];
}

/** Groups flat stored sessions into main root sessions with their follow-up forks nested chronologically below. */
export function groupSessions(sessions: SessionSummaryItem[]): SessionGroup[] {
  const byId = new Map(sessions.map((s) => [s.investigation_id, s]));
  const resolveRootId = (s: SessionSummaryItem): string | null => {
    if (!s.is_followup_session || !s.parent_investigation_id) return null;
    let curId: string | null = s.parent_investigation_id;
    const seen = new Set<string>([s.investigation_id]);
    let resolved: string | null = null;
    while (curId && !seen.has(curId)) {
      seen.add(curId);
      const parent = byId.get(curId);
      if (!parent) break;
      resolved = parent.investigation_id;
      if (!parent.is_followup_session || !parent.parent_investigation_id) break;
      curId = parent.parent_investigation_id;
    }
    return resolved;
  };

  const groups = new Map<string, SessionGroup>();
  const roots: SessionGroup[] = [];

  for (const s of sessions) {
    if (!resolveRootId(s)) {
      const g: SessionGroup = { root: s, forks: [] };
      groups.set(s.investigation_id, g);
      roots.push(g);
    }
  }

  for (const s of sessions) {
    const rootId = resolveRootId(s);
    if (rootId) {
      const g = groups.get(rootId);
      if (g) g.forks.push(s);
    }
  }

  for (const g of roots) {
    g.forks.sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
  }

  const latestActivity = (g: SessionGroup) => {
    const times = [g.root, ...g.forks].map((x) => Date.parse(x.created_at)).filter(Number.isFinite);
    return times.length ? Math.max(...times) : 0;
  };
  roots.sort((a, b) => latestActivity(b) - latestActivity(a));

  return roots;
}
