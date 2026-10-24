import React, { useEffect, useRef, useState } from 'react';
import type { PaperEvidence, TraceEvent } from './types';
import {
  type EvidenceMapLayout,
  type Tone,
  claimBreakdown,
  formatMs,
  isVerified,
  linkStatus,
  plainText,
  traceSpans,
} from './evidence';

export const toneVar = (t: Tone) =>
  ({ pos: 'var(--accent)', soft: 'var(--accent-soft)', warn: 'var(--warning)', neg: 'var(--negative)', neutral: 'var(--faint)' })[t];

const wrap = (text: string, max: number, lines = 2) => {
  const out: string[] = [];
  let cur = '';
  for (const w of text.split(/\s+/)) {
    if ((cur + ' ' + w).trim().length > max && cur) {
      out.push(cur);
      cur = w;
    } else cur = (cur + ' ' + w).trim();
  }
  if (cur) out.push(cur);
  if (out.length > lines) {
    out.length = lines;
    out[lines - 1] = out[lines - 1].slice(0, max - 1).trimEnd() + '…';
  }
  return out;
};

const activate = (fn: () => void) => ({
  tabIndex: 0,
  role: 'button' as const,
  onClick: fn,
  onKeyDown: (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fn();
    }
  },
});

/** Studies on the left, the mechanism chain on the right; curves show which studies are cited for which link. */
export const EvidenceMap: React.FC<{
  layout: EvidenceMapLayout;
  selected: number;
  onSelectLink: (i: number) => void;
  onOpenPaper: (p: PaperEvidence) => void;
}> = ({ layout, selected, onSelectLink, onOpenPaper }) => {
  const [hover, setHover] = useState<{ kind: 'study' | 'link'; i: number } | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(720);
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(300, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, [layout.nodes.length > 0]);
  // Drawn at the container's real pixel width so text is never scaled down; phones get short study IDs.
  const narrow = width < 560;
  const SX = narrow ? 62 : 150;
  const CX = narrow ? SX + 84 : SX + Math.max(150, Math.round((width - SX) * 0.36));
  const labelChars = Math.max(16, Math.floor((width - CX - 26) / 7.4));
  const focusLink = hover?.kind === 'link' ? hover.i : hover ? -1 : selected;
  const edgeState = (si: number, li: number) => {
    if (hover?.kind === 'study') return hover.i === si ? 'on' : 'dim';
    return li === focusLink ? 'on' : 'idle';
  };
  const studyLit = (si: number) =>
    hover?.kind === 'study' ? hover.i === si : layout.studies[si].linkIdx.includes(focusLink);

  if (!layout.nodes.length) {
    return <p className="empty-line">No mechanism chain was returned for this investigation.</p>;
  }

  return (
    <div ref={boxRef} className="map-box">
    <svg
      className="evidence-map"
      width={width}
      height={layout.height}
      viewBox={`0 0 ${width} ${layout.height}`}
      role="group"
      aria-label="Evidence map: inspected studies connected to the mechanism links they are cited for"
      onMouseLeave={() => setHover(null)}
    >
      {layout.links.map((l, li) => {
        const meta = linkStatus(l.link.status);
        const on = li === selected;
        return (
          <g
            key={l.link.link_id || li}
            className={`map-link ${on ? 'selected' : ''}`}
            aria-label={`Link ${li + 1}: ${meta.label}, ${l.cited} studies cited`}
            aria-pressed={on}
            onMouseEnter={() => setHover({ kind: 'link', i: li })}
            {...activate(() => onSelectLink(li))}
          >
            <rect className="hit" x={CX - 30} y={l.y1 + 14} width={width - CX + 30} height={l.y2 - l.y1 - 28} />
            <line
              x1={CX}
              x2={CX}
              y1={l.y1 + 12}
              y2={l.y2 - 12}
              stroke={toneVar(meta.tone)}
              strokeWidth={on ? 3 : 2}
              strokeDasharray={meta.dash}
              strokeLinecap="round"
            />
            <rect
              x={CX - 5}
              y={l.y - 5}
              width="10"
              height="10"
              transform={`rotate(45 ${CX} ${l.y})`}
              fill={toneVar(meta.tone)}
            />
            <text x={CX + 22} y={l.y - 2} className="map-status" fill={toneVar(meta.tone)}>
              {meta.label}
            </text>
            <text x={CX + 22} y={l.y + 14} className="map-meta">
              {l.cited === 0 ? 'No inspected study cited' : `${l.cited} ${l.cited === 1 ? 'study' : 'studies'} cited`}
            </text>
          </g>
        );
      })}

      <g className="map-edges-layer" style={{ pointerEvents: 'none' }}>
        {layout.studies.flatMap((s, si) =>
          s.linkIdx.map((li) => {
            const l = layout.links[li];
            const st = edgeState(si, li);
            const mid = (SX + CX) / 2;
            return (
              <path
                key={`${si}-${li}`}
                pathLength={1}
                style={{ '--i': si } as React.CSSProperties}
                className={`map-edge ${st}`}
                d={`M${SX + 6} ${s.y} C${mid} ${s.y}, ${mid} ${l.y}, ${CX} ${l.y}`}
                stroke={toneVar(linkStatus(l.link.status).tone)}
              />
            );
          })
        )}
      </g>

      {layout.nodes.map((n, i) => (
        <g key={i} className="map-node">
          <title>{n.label}</title>
          <circle cx={CX} cy={n.y} r="9" />
          <circle cx={CX} cy={n.y} r="3" className="core" />
          {wrap(n.label, labelChars, narrow ? 3 : 2).map((line, k, arr) => (
            <text key={k} x={CX + 22} y={n.y + 5 + (k - (arr.length - 1) / 2) * 16} className="map-node-label">
              {line}
            </text>
          ))}
        </g>
      ))}

      {layout.studies.map((s, si) => {
        const lit = studyLit(si);
        const linked = s.linkIdx.length > 0;
        return (
          <g
            key={s.paper.paper_id}
            className={`map-study ${lit ? 'lit' : ''} ${linked ? '' : 'unlinked'}`}
            aria-label={`${s.paper.paper_id}: ${plainText(s.paper.title)}. Open source`}
            onMouseEnter={() => setHover({ kind: 'study', i: si })}
            onFocus={() => setHover({ kind: 'study', i: si })}
            onBlur={() => setHover(null)}
            {...activate(() => onOpenPaper(s.paper))}
          >
            <title>{plainText(s.paper.title)}</title>
            <rect className="hit" x="0" y={s.y - 18} width={SX + 14} height="36" />
            <text x={SX - 16} y={s.y - 2} textAnchor="end" className="map-study-id">
              {narrow ? `…${s.paper.paper_id.slice(-4)}` : s.paper.paper_id}
            </text>
            <text x={SX - 16} y={s.y + 13} textAnchor="end" className="map-meta">
              {[s.paper.year, narrow ? null : s.paper.is_human_study === false ? 'non-human' : s.paper.is_human_study ? 'human' : null]
                .filter(Boolean)
                .join(' · ') || 'year n/a'}
            </text>
            <circle
              cx={SX}
              cy={s.y}
              r="6"
              className={s.paper.is_human_study ? 'dot human' : 'dot'}
            />
          </g>
        );
      })}
    </svg>
    </div>
  );
};

export const MapLegend: React.FC = () => (
  <div className="legend" aria-hidden="true">
    <span><svg width="22" height="8"><line x1="1" x2="21" y1="4" y2="4" stroke="var(--accent)" strokeWidth="2" /></svg>Directly tested</span>
    <span><svg width="22" height="8"><line x1="1" x2="21" y1="4" y2="4" stroke="var(--warning)" strokeWidth="2" strokeDasharray="4 4" /></svg>Hypothesized</span>
    <span><svg width="22" height="8"><line x1="1" x2="21" y1="4" y2="4" stroke="var(--faint)" strokeWidth="2" strokeDasharray="1.5 4" strokeLinecap="round" /></svg>Unresolved / not assessed</span>
    <span><svg width="10" height="10"><circle cx="5" cy="5" r="4" fill="var(--text)" /></svg>Human study</span>
    <span><svg width="10" height="10"><circle cx="5" cy="5" r="3.6" fill="none" stroke="var(--text)" strokeWidth="1.3" /></svg>Non-human / unlabelled</span>
    <span><svg width="10" height="10"><circle cx="5" cy="5" r="4" fill="var(--text)" opacity="0.4" /></svg>Faded: not cited for any step</span>
  </div>
);

/** One square per extracted claim, grouped by claim type. Filled = passage verified against retrieved text. */
export const ClaimUnits: React.FC<{ papers: PaperEvidence[] }> = ({ papers }) => {
  const b = claimBreakdown(papers);
  return (
    <div className="claim-units">
      {b.rows.map((r) => (
        <div key={r.key} className={`unit-row ${r.total ? '' : 'zero'}`}>
          <span className="unit-label">{r.label}</span>
          <span className="unit-squares" aria-hidden="true">
            {Array.from({ length: r.total }, (_, i) => (
              <span
                key={i}
                className={`sq pop ${i < r.verified ? 'filled' : ''}`}
                style={{ '--c': toneVar(r.tone), '--i': i } as React.CSSProperties}
              />
            ))}
          </span>
          <span className="unit-count num">
            {r.total ? `${r.total}` : '0'}
            {r.total > 0 && <span className="unit-sub"> · {r.verified} verified</span>}
          </span>
        </div>
      ))}
      <div className="unit-foot">
        <span className="legend">
          <span><span className="sq filled" style={{ '--c': 'var(--text)' } as React.CSSProperties} />Passage found in retrieved text</span>
          <span><span className="sq" style={{ '--c': 'var(--text)' } as React.CSSProperties} />Unverified or metadata only</span>
        </span>
        <span className="num">{b.total} claims · {b.verified} verified</span>
      </div>
    </div>
  );
};

export const Glossary: React.FC<{ title: string; items: [string, string][] }> = ({ title, items }) => (
  <details className="glossary">
    <summary>{title}</summary>
    <dl>
      {items.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  </details>
);

export const PaperUnits: React.FC<{ paper: PaperEvidence }> = ({ paper }) => (
  <span className="mini-units" title={`${paper.evidence_records.length} extracted claims`}>
    {paper.evidence_records.map((r, i) => (
      <span
        key={i}
        className={`sq sm ${isVerified(r.source_support_status) ? 'filled' : ''}`}
        style={{ '--c': toneVar(r.claim_type === 'measured_finding' ? 'pos' : r.claim_type === 'hypothesis' ? 'warn' : 'neutral') } as React.CSSProperties}
      />
    ))}
  </span>
);

/** Real start/finish timestamps of each tool call, drawn on one time axis. */
export const TraceTimeline: React.FC<{ events: TraceEvent[] }> = ({ events }) => {
  const { totalMs, spans } = traceSpans(events);
  if (!spans.length) return <p className="empty-line">No tool calls were recorded for this investigation.</p>;
  return (
    <div className="timeline">
      {spans.map(({ event, startMs, durationMs }, i) => {
        const tone = event.status === 'failed' ? 'neg' : event.status === 'partial' ? 'warn' : event.status === 'running' ? 'neutral' : 'pos';
        return (
          <details key={event.event_id} className="tl-item">
            <summary className="tl-row">
              <div className="tl-name">
                <span>{event.tool_name}</span>
                <span className="tl-sub">
                  {event.stage.replace(/_/g, ' ')}
                  {event.records_count != null && ` · ${event.records_count} ${event.records_count === 1 ? 'record' : 'records'}`}
                  {event.omega_native && ' · Omega-native'}
                </span>
              </div>
              <div className="tl-track">
                <span
                  className="tl-bar"
                  style={{
                    left: `${(startMs / totalMs) * 100}%`,
                    width: `max(3px, ${((durationMs ?? 0) / totalMs) * 100}%)`,
                    background: toneVar(tone),
                    '--i': i,
                  } as React.CSSProperties}
                />
              </div>
              <span className="tl-dur num">
                {durationMs == null ? 'no end time' : formatMs(durationMs)}
                {event.status !== 'succeeded' && <span className={`pill ${tone}`}>{event.status}</span>}
                <svg className="chev" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                  <path d="M6 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </summary>
            <div className="tl-detail">
              <p>{event.summary || 'No summary recorded.'}</p>
              {event.error_code && <p className="error-line">Error: {event.error_code}</p>}
              {event.metta_sexpr && <pre>{event.metta_sexpr}</pre>}
            </div>
          </details>
        );
      })}
      <div className="tl-axis num">
        <span>0 s</span>
        <span>{formatMs(totalMs)} total</span>
      </div>
    </div>
  );
};
