import { describe, it, expect } from 'vitest';
import { layoutEvidenceMap, claimBreakdown, traceSpans, plainText, groupSessions } from '../src/evidence';
import type { MechanismLink, PaperEvidence, TraceEvent } from '../src/types';

const paper = (id: string, claims: [string, string][] = []): PaperEvidence => ({
  paper_id: `PMID:${id}`, title: id, authors: null, year: null, doi: null, pmid: id, pmcid: null,
  source_url: '', study_design: null, population: null, intervention: null, comparator: null, outcomes: [],
  results_summary: null, effect_estimate: null, effect_estimate_text: null, confidence_interval: null,
  p_value: null, limitations: [], access_level: 'abstract_only',
  evidence_records: claims.map(([claim_type, source_support_status]) => ({
    claim: 'c', claim_type, mechanism_status: 'not_assessed', source_support_status,
    supporting_passage: null, passage_location: null, reasoning: '', caveat: null,
  })) as PaperEvidence['evidence_records'],
});
const link = (from: string, to: string, ids: string[]): MechanismLink => ({
  link_id: `${from}-${to}`, from_node: from, to_node: to, proposed_relationship: '', status: 'hypothesized',
  rationale: '', what_was_measured: '', supporting_paper_ids: ids, missing_evidence_to_upgrade: '',
});

describe('evidence map layout', () => {
  it('builds a linear chain and connects only studies that are actually cited', () => {
    const m = layoutEvidenceMap({
      papers: [paper('1'), paper('2'), paper('3')],
      mechanism_chain: [link('A', 'B', ['PMID:1', '2']), link('B', 'C', ['PMID:1', 'PMID:999'])],
    });
    expect(m.nodes.map((n) => n.label)).toEqual(['A', 'B', 'C']);
    expect(m.studies.map((s) => s.linkIdx)).toEqual([[0, 1], [0], []]);
    expect(m.links.map((l) => l.cited)).toEqual([2, 1]);
    expect(m.unmatchedIds).toEqual(['PMID:999']);
    expect(m.links[0].y).toBeCloseTo((m.nodes[0].y + m.nodes[1].y) / 2);
  });

  it('handles an empty chain', () => {
    const m = layoutEvidenceMap({ papers: [paper('1')], mechanism_chain: [] });
    expect(m.nodes).toEqual([]);
    expect(m.studies[0].linkIdx).toEqual([]);
  });
});

describe('claim breakdown', () => {
  it('counts every record once and verified ones by support status', () => {
    const b = claimBreakdown([
      paper('1', [['measured_finding', 'abstract_supported'], ['hypothesis', 'unverified']]),
      paper('2', [['measured_finding', 'unverified']]),
    ]);
    expect(b.total).toBe(3);
    expect(b.verified).toBe(1);
    expect(b.rows.find((r) => r.key === 'measured_finding')).toMatchObject({ total: 2, verified: 1 });
    expect(b.rows.reduce((a, r) => a + r.total, 0)).toBe(b.total);
  });
});

describe('plainText', () => {
  it('decodes escaped inline markup from Europe PMC titles', () => {
    expect(plainText('Fenugreek (&lt;i&gt;Trigonella&lt;/i&gt;) &amp; diabetes')).toBe('Fenugreek (Trigonella) & diabetes');
  });
});

describe('trace spans', () => {
  it('offsets from the first start and keeps unknown durations null', () => {
    const ev = (start: string, end: string | null) => ({ started_at: start, completed_at: end }) as TraceEvent;
    const t = traceSpans([ev('2026-01-01T00:00:00Z', '2026-01-01T00:00:02Z'), ev('2026-01-01T00:00:02Z', null)]);
    expect(t.spans.map((s) => [s.startMs, s.durationMs])).toEqual([[0, 2000], [2000, null]]);
    expect(t.totalMs).toBe(2000);
  });
});

describe('groupSessions', () => {
  it('nests follow-up threads under their main root session in chronological order', () => {
    const grouped = groupSessions([
      {
        investigation_id: 'inv_fork_2',
        created_at: '2026-03-19T03:05:00Z',
        question: 'Follow-up 2',
        papers_inspected: 6,
        unresolved_gaps_count: 1,
        saved_to_omega: true,
        is_followup_session: true,
        parent_investigation_id: 'inv_fork_1',
      },
      {
        investigation_id: 'inv_fork_1',
        created_at: '2026-03-19T03:00:00Z',
        question: 'Follow-up 1',
        papers_inspected: 6,
        unresolved_gaps_count: 2,
        saved_to_omega: true,
        is_followup_session: true,
        parent_investigation_id: 'inv_main',
      },
      {
        investigation_id: 'inv_main',
        created_at: '2026-03-19T02:30:00Z',
        question: 'Main session',
        papers_inspected: 6,
        unresolved_gaps_count: 2,
        saved_to_omega: true,
        is_followup_session: false,
        parent_investigation_id: null,
      },
    ]);
    expect(grouped).toHaveLength(1);
    expect(grouped[0].root.investigation_id).toBe('inv_main');
    expect(grouped[0].forks.map((f) => f.investigation_id)).toEqual(['inv_fork_1', 'inv_fork_2']);
  });
  it('identifies child forks for cascading deletion when a root session is targeted', () => {
    const sessions = [
      {
        investigation_id: 'inv_child',
        created_at: '2026-03-19T03:00:00Z',
        question: 'Child thread',
        papers_inspected: 4,
        unresolved_gaps_count: 1,
        saved_to_omega: true,
        is_followup_session: true,
        parent_investigation_id: 'inv_root',
      },
      {
        investigation_id: 'inv_root',
        created_at: '2026-03-19T02:00:00Z',
        question: 'Root session',
        papers_inspected: 5,
        unresolved_gaps_count: 2,
        saved_to_omega: true,
        is_followup_session: false,
        parent_investigation_id: null,
      },
    ];

    const groups = groupSessions(sessions);
    const targetGroup = groups.find((g) => g.root.investigation_id === 'inv_root');
    expect(targetGroup).toBeDefined();
    expect(targetGroup?.forks).toHaveLength(1);
    expect(targetGroup?.forks[0].investigation_id).toBe('inv_child');

    // Cascading deletion removes both root and child
    const childIds = targetGroup?.forks.map((f) => f.investigation_id) || [];
    const allDeleted = new Set(['inv_root', ...childIds]);
    const remaining = sessions.filter((s) => !allDeleted.has(s.investigation_id));
    expect(remaining).toHaveLength(0);
  });
});
