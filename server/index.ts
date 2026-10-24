import http from 'node:http';
import path from 'node:path';
import crypto from 'node:crypto';
import fs from 'node:fs';
import express from 'express';
import { WebSocketServer } from 'ws';
import dotenv from 'dotenv';
import { OmegaRuntimeAdapter } from './omega-adapter.js';
import { runResearchInvestigation, SAFETY_DISCLAIMER } from './research-agent.js';
import { searchEuropePMC, fetchPublicationById } from './literature.js';
import { InvestigationResult } from './schemas.js';

dotenv.config();

const PORT = Number.parseInt(process.env.PORT || '3005', 10);
const app = express();
app.use(express.json({ limit: '2mb' }));

const omegaAdapter = new OmegaRuntimeAdapter();
const investigationsStore = new Map<string, InvestigationResult>();
let latestInvestigationId: string | null = null;

// Ensure local persistence folder for session metadata so server restarts preserve history alongside Omega ChromaDB
const localStateDir = path.join(process.cwd(), '.omega-local');
const localStorePath = path.join(localStateDir, 'investigations.json');
if (!fs.existsSync(localStateDir)) {
  fs.mkdirSync(localStateDir, { recursive: true });
}
if (fs.existsSync(localStorePath)) {
  try {
    const parsed = JSON.parse(fs.readFileSync(localStorePath, 'utf-8'));
    const arr: InvestigationResult[] = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.investigations)
      ? parsed.investigations.map((entry: unknown) => (Array.isArray(entry) ? entry[1] : entry))
      : [];
    for (const inv of arr) {
      if (inv && inv.investigation_id) {
        investigationsStore.set(inv.investigation_id, inv);
        latestInvestigationId = inv.investigation_id;
      }
    }
  } catch {
    // Ignore corrupt local cache
  }
}

function saveLocalStore() {
  try {
    const arr = Array.from(investigationsStore.values()).slice(-25);
    fs.writeFileSync(localStorePath, JSON.stringify(arr, null, 2), 'utf-8');
  } catch {
    // Non-fatal
  }
}

// 1. Health & Omega Runtime Status
app.get('/api/status', async (_req, res) => {
  try {
    const status = await omegaAdapter.getStatus();
    res.json({
      ok: true,
      omega: status,
      disclaimer: SAFETY_DISCLAIMER,
      recent_investigations: Array.from(investigationsStore.values())
        .slice(-20)
        .reverse()
        .map((inv) => ({
          investigation_id: inv.investigation_id,
          session_id: inv.session_id,
          question: inv.question,
          papers_inspected: inv.scope.papers_inspected,
          unresolved_gaps_count: inv.unresolved_gaps.length,
          saved_to_omega: inv.memory_status.saved_to_omega,
          created_at: inv.scope.search_timestamp || inv.created_at,
          is_followup_session: Boolean(inv.is_followup_session),
          parent_investigation_id: inv.reused_memory?.prior_investigation_id ?? null,
          pathway: inv.scope.pathway ?? null,
        })),
    });
  } catch (err) {
    res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    });
  }
});

// 2. Start or ensure Omega Docker container is running
app.post('/api/omega/ensure', async (_req, res) => {
  try {
    const status = await omegaAdapter.ensureContainerRunning(PORT);
    res.json({ ok: true, omega: status });
  } catch (err) {
    res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    });
  }
});

// 3. Query Native Omega Long-Term Memory (ChromaDB) directly for a new session
app.post('/api/memory/query', async (req, res) => {
  try {
    const query = String(req.body?.query || 'biomedical pathway mechanism investigation').trim();
    const result = await omegaAdapter.queryNativeMemory(query);
    res.json({
      ok: result.succeeded,
      sexpr: result.sexpr,
      duration_ms: result.duration_ms,
      matched_memories: result.matched_memories,
      raw_output: result.raw_output,
    });
  } catch (err) {
    res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    });
  }
});

// 4. Direct Literature Search Tool (callable by Omega container or UI)
app.post('/api/tools/search-literature', async (req, res) => {
  try {
    const query = String(req.body?.query || '').trim();
    const humanStudiesPriority = req.body?.human_studies_priority !== false;
    const maxRecords = Number(req.body?.max_records || 8);
    const result = await searchEuropePMC({
      query,
      humanStudiesPriority,
      maxRecords,
    });
    res.json({ ok: true, result });
  } catch (err) {
    res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    });
  }
});

// 5. Direct Publication Fetch Tool
app.get('/api/tools/publication/:id', async (req, res) => {
  try {
    const pub = await fetchPublicationById(req.params.id);
    if (!pub) {
      res.status(404).json({ ok: false, error: 'Publication not found in Europe PMC' });
      return;
    }
    res.json({ ok: true, publication: pub });
  } catch (err) {
    res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    });
  }
});

// 6. Run Full Research Investigation (with optional SSE streaming or JSON response)
app.post('/api/investigate', async (req, res) => {
  const question = String(req.body?.question || '').trim();
  if (!question || question.length < 5) {
    res.status(400).json({
      ok: false,
      error: 'Please enter a focused biomedical research question (at least 5 characters).',
    });
    return;
  }

  const humanStudiesPrioritized = req.body?.human_studies_prioritized !== false;
  const maxPapers = Math.min(Math.max(1, Number(req.body?.max_papers || 8)), 10);
  const sessionId = String(req.body?.session_id || `sess_${crypto.randomUUID().slice(0, 8)}`);
  const continuePreviousSession = Boolean(req.body?.continue_previous_session);
  const parentInvestigationId =
    typeof req.body?.parent_investigation_id === 'string' && req.body.parent_investigation_id.trim()
      ? req.body.parent_investigation_id.trim()
      : null;

  try {
    let result: InvestigationResult | null = null;
    let lastInvestigateError: unknown = null;

    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        await omegaAdapter.ensureContainerRunning(PORT).catch((err) => {
          console.warn(`[Omega] Container health note: ${err instanceof Error ? err.message : String(err)}`);
        });

        result = await runResearchInvestigation({
          question,
          humanStudiesPrioritized,
          maxPapers,
          sessionId,
          continuePreviousSession,
          omegaAdapter,
        });
        break;
      } catch (err) {
        lastInvestigateError = err;
        console.warn(`[Investigate] Attempt ${attempt} failed (${err instanceof Error ? err.message : String(err)}). Retrying...`);
        if (attempt < 2) {
          await new Promise((resolve) => setTimeout(resolve, 800));
        }
      }
    }

    if (!result) {
      throw lastInvestigateError || new Error('Investigation failed after retry.');
    }

    if (continuePreviousSession && parentInvestigationId && result.reused_memory) {
      result.reused_memory.prior_investigation_id = parentInvestigationId;
      const parentInv = investigationsStore.get(parentInvestigationId);
      if (parentInv && !result.reused_memory.prior_question) {
        result.reused_memory.prior_question = parentInv.question;
      }
    }

    investigationsStore.set(result.investigation_id, result);
    latestInvestigationId = result.investigation_id;
    saveLocalStore();

    res.json({ ok: true, investigation: result });
  } catch (err) {
    res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    });
  }
});

// 7. Get Specific Investigation by ID
app.get('/api/investigations/:id', (req, res) => {
  const id = req.params.id === 'latest' && latestInvestigationId ? latestInvestigationId : req.params.id;
  const inv = investigationsStore.get(id);
  if (!inv) {
    res.status(404).json({ ok: false, error: 'Investigation not found' });
    return;
  }
  res.json({ ok: true, investigation: inv });
});

// 7b. Delete Investigation by ID (with cascading child thread cleanup)
app.delete('/api/investigations/:id', (req, res) => {
  const id = req.params.id;
  if (!investigationsStore.has(id)) {
    res.status(404).json({ ok: false, error: 'Investigation not found' });
    return;
  }

  // Collect root id and all child investigation IDs (transitive follow-ups)
  const toDelete = new Set<string>([id]);
  let added = true;
  while (added) {
    added = false;
    for (const [k, v] of investigationsStore.entries()) {
      if (!toDelete.has(k) && v.reused_memory?.prior_investigation_id && toDelete.has(v.reused_memory.prior_investigation_id)) {
        toDelete.add(k);
        added = true;
      }
    }
  }

  const deletedIds = Array.from(toDelete);
  for (const delId of deletedIds) {
    investigationsStore.delete(delId);
  }

  // Clear any references in remaining investigations
  for (const [, v] of investigationsStore.entries()) {
    if (v.reused_memory?.prior_investigation_id && toDelete.has(v.reused_memory.prior_investigation_id)) {
      v.reused_memory.prior_investigation_id = null;
    }
  }

  if (latestInvestigationId && toDelete.has(latestInvestigationId)) {
    latestInvestigationId = investigationsStore.keys().next().value ?? null;
  }

  saveLocalStore();
  res.json({ ok: true, deleted_id: id, deleted_ids: deletedIds });
});

// 8. Export Evidence Trail as JSON or CSV (R19 / AT-19)
app.get('/api/investigations/:id/export', (req, res) => {
  const inv = investigationsStore.get(req.params.id);
  if (!inv) {
    res.status(404).json({ ok: false, error: 'Investigation not found' });
    return;
  }
  const format = String(req.query.format || 'json').toLowerCase();
  if (format === 'csv') {
    const headers = [
      'investigation_id',
      'question',
      'paper_id',
      'title',
      'year',
      'study_design',
      'access_level',
      'source_url',
      'population',
      'intervention',
      'comparator',
      'results_summary',
      'claim',
      'claim_type',
      'mechanism_status',
      'source_support_status',
      'supporting_passage',
      'caveat',
      'limitations',
    ];
    const escapeCsv = (val: unknown) => {
      if (val === null || val === undefined) return '';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };
    const rows: string[] = [headers.join(',')];
    for (const p of inv.papers) {
      for (const er of p.evidence_records) {
        rows.push(
          [
            inv.investigation_id,
            inv.question,
            p.paper_id,
            p.title,
            p.year,
            p.study_design,
            p.access_level,
            p.source_url,
            p.population,
            p.intervention,
            p.comparator,
            p.results_summary,
            er.claim,
            er.claim_type,
            er.mechanism_status,
            er.source_support_status,
            er.supporting_passage,
            er.caveat,
            p.limitations.join('; '),
          ]
            .map(escapeCsv)
            .join(',')
        );
      }
    }
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="converis-${inv.investigation_id}.csv"`);
    res.send(rows.join('\n'));
    return;
  }

  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="converis-${inv.investigation_id}.json"`);
  res.send(JSON.stringify(inv, null, 2));
});

// Serve static production frontend if dist exists
const distPath = path.join(process.cwd(), 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

const server = http.createServer(app);

// WebSocket Server at /api/omega/ws for SingularityNET Omega `channels/wschat.py`
const wss = new WebSocketServer({ server, path: '/api/omega/ws' });
wss.on('connection', (ws) => {
  omegaAdapter.attachWebSocketClient(ws);
});

export { app, server, omegaAdapter };

if (process.env.NODE_ENV !== 'test') {
  server.listen(PORT, () => {
    console.log(`[Converis] Server listening on http://localhost:${PORT}`);
    console.log(`[Converis] Omega WebSocket endpoint ready at ws://localhost:${PORT}/api/omega/ws`);
    omegaAdapter
      .ensureContainerRunning(PORT)
      .then((st) => {
        console.log(
          `[Converis] Omega container '${st.container_name}' running=${st.container_running} version=${st.version}`
        );
      })
      .catch((err) => {
        console.warn(`[Converis] Omega container startup notice: ${err instanceof Error ? err.message : String(err)}`);
      });
  });
}
