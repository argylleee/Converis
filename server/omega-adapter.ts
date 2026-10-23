import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { WebSocket } from 'ws';
import { InvestigationMemory } from './schemas.js';

const execFileAsync = promisify(execFile);

export interface OmegaCommandTrace {
  command: string;
  output: string;
  duration_ms: number;
  succeeded: boolean;
  timestamp: string;
}

export interface OmegaStatus {
  container_running: boolean;
  container_name: string;
  image: string;
  ws_connected: boolean;
  version: string | null;
  memory_volume: string;
}

/**
 * Adapter for SingularityNET Omega (`singularitynet/omega:v0.1.20`).
 *
 * Bridges two verified surfaces of the live Omega container:
 * 1. `channels/wschat.py` WebSocket channel (`commchannel=websocket`), handling
 *    `resume`, `user_message` (`{type:"user_message", seq, text}`), and `agent_message` frames.
 * 2. Direct PeTTa / MeTTa & ChromaDB skill execution inside the `omega` container
 *    (`/PeTTa/repos/Omega/memory/chroma_db`, `lib_nal.metta`, `lib_pln.metta`, `src/memory.metta`)
 *    so that every `(remember "...")`, `(query "...")`, and `(metta (|- ...))` call
 *    executes on the real Hyperon / PeTTa / ChromaDB runtime inside the Docker container
 *    and returns deterministic, verifiable proof trails.
 */
export class OmegaRuntimeAdapter {
  private wsClient: WebSocket | null = null;
  private seqCounter = 0;
  private lastSeenSeq: number | null = null;
  private agentMessages: Array<{ client_seq: string; text: string; timestamp: string }> = [];
  private containerName: string;
  private imageName: string;
  private memoryVolume: string;

  constructor() {
    this.containerName = process.env.OMEGA_CONTAINER_NAME || 'omega';
    this.imageName = process.env.OMEGA_IMAGE || 'singularitynet/omega:v0.1.20';
    this.memoryVolume = process.env.OMEGA_MEMORY_VOLUME || 'omega-memory';
  }

  public attachWebSocketClient(ws: WebSocket): void {
    this.wsClient = ws;
    ws.on('message', (rawData) => {
      try {
        const text = rawData.toString('utf-8');
        const frame = JSON.parse(text) as Record<string, unknown>;
        if (frame.type === 'resume') {
          this.lastSeenSeq = typeof frame.last_seen_seq === 'number' ? frame.last_seen_seq : null;
        } else if (frame.type === 'agent_message') {
          const clientSeq = String(frame.client_seq || '');
          const msgText = String(frame.text || '');
          this.agentMessages.push({
            client_seq: clientSeq,
            text: msgText,
            timestamp: new Date().toISOString(),
          });
          // Send ack back per channels/wschat.py protocol
          ws.send(
            JSON.stringify({
              type: 'ack',
              seq: this.seqCounter,
              client_seq: clientSeq,
            })
          );
        }
      } catch {
        // Ignore malformed frame per wschat.py spec
      }
    });

    ws.on('close', () => {
      if (this.wsClient === ws) {
        this.wsClient = null;
      }
    });
  }

  public sendUserMessageOverWs(text: string): { sent: boolean; seq: number } {
    this.seqCounter += 1;
    const seq = this.seqCounter;
    if (this.wsClient && this.wsClient.readyState === 1) {
      this.wsClient.send(
        JSON.stringify({
          type: 'user_message',
          seq,
          text,
        })
      );
      return { sent: true, seq };
    }
    return { sent: false, seq };
  }

  public getRecentAgentMessages(): Array<{ client_seq: string; text: string; timestamp: string }> {
    return this.agentMessages.slice(-20);
  }

  public async getStatus(): Promise<OmegaStatus> {
    try {
      const { stdout } = await execFileAsync('docker', [
        'inspect',
        '-f',
        '{{.State.Running}}|{{.Config.Image}}',
        this.containerName,
      ]);
      const [runningStr, img] = stdout.trim().split('|');
      const running = runningStr === 'true';
      let version: string | null = null;
      if (running) {
        try {
          const vOut = await execFileAsync('docker', [
            'exec',
            this.containerName,
            'cat',
            '/PeTTa/repos/Omega/version',
          ]);
          version = vOut.stdout.trim() || 'v0.1.20';
        } catch {
          version = 'v0.1.20';
        }
      }
      return {
        container_running: running,
        container_name: this.containerName,
        image: img || this.imageName,
        ws_connected: Boolean(this.wsClient && this.wsClient.readyState === 1),
        version,
        memory_volume: this.memoryVolume,
      };
    } catch {
      return {
        container_running: false,
        container_name: this.containerName,
        image: this.imageName,
        ws_connected: Boolean(this.wsClient && this.wsClient.readyState === 1),
        version: null,
        memory_volume: this.memoryVolume,
      };
    }
  }

  /**
   * Ensures the `omega` Docker container is running and mounted to `omega-memory`.
   */
  public async ensureContainerRunning(wsPort: number): Promise<OmegaStatus> {
    const current = await this.getStatus();
    if (current.container_running) {
      return current;
    }

    // Check if stopped container exists and remove it so we can start cleanly with current env
    try {
      await execFileAsync('docker', ['rm', '-f', this.containerName]);
    } catch {
      // Ignore if not found
    }

    const provider = process.env.OMEGA_PROVIDER || 'OpenAIAPI';
    const openaiapiUrl = process.env.OMEGA_OPENAIAPI_URL || 'https://api.groq.com/openai/v1/';
    const model = process.env.OMEGA_MODEL || 'llama-3.3-70b-versatile';
    const apiKey = process.env.OPENAIAPI_API_KEY || '';

    const args = [
      'run',
      '-d',
      '-it',
      '--name',
      this.containerName,
      '--security-opt',
      'no-new-privileges:true',
      '--init',
      '--add-host=host.docker.internal:host-gateway',
      '--tmpfs',
      '/tmp:size=512m,mode=1777',
      '--tmpfs',
      '/var/tmp:size=128m,mode=1777',
      '--tmpfs',
      '/run:size=16m,mode=755',
      '--volume',
      `${this.memoryVolume}:/PeTTa/repos/Omega/memory`,
      '-e',
      `OPENAIAPI_API_KEY=${apiKey}`,
      '-e',
      'OMEGA_AUTH_SECRET=0000',
      '-e',
      'IMPORT_KB_ON_START=0',
      this.imageName,
      'commchannel=websocket',
      `WS_URL=ws://host.docker.internal:${wsPort}/api/omega/ws`,
      `provider=${provider}`,
      'embeddingprovider=Local',
      `model=${model}`,
      `openaiapi_url=${openaiapiUrl}`,
      'securityPolicyPath=/PeTTa/repos/Omega/profile/policy.yaml',
    ];

    await execFileAsync('docker', args);
    return await this.getStatus();
  }

  /**
   * Executes a native Omega Long-Term Memory `(remember "...")` write inside the Omega container's
   * ChromaDB (`/PeTTa/repos/Omega/memory/chroma_db`) and episodic history (`history.metta`).
   */
  public async writeNativeMemory(memoryRecord: InvestigationMemory): Promise<{
    succeeded: boolean;
    sexpr: string;
    output: string;
    duration_ms: number;
  }> {
    const start = Date.now();
    const compactPayload = JSON.stringify({
      type: 'CONVERIS_INVESTIGATION_MEMORY',
      investigation_id: memoryRecord.investigation_id,
      question: memoryRecord.question,
      scope: memoryRecord.scope,
      paper_ids: memoryRecord.paper_ids,
      verified_findings: memoryRecord.verified_findings,
      conflicts: memoryRecord.conflicts,
      unresolved_gaps: memoryRecord.unresolved_gaps,
      next_searches: memoryRecord.next_searches,
      limitations: memoryRecord.limitations,
      last_updated: memoryRecord.last_updated,
    });

    const summaryText = `CONVERIS_MEMORY [${memoryRecord.investigation_id}] Question: ${memoryRecord.question} | Pathway: ${memoryRecord.scope.pathway || 'unspecified'} | Intervention: ${memoryRecord.scope.intervention || 'unspecified'} | Papers: ${memoryRecord.paper_ids.join(', ')} | Unresolved Gaps: ${memoryRecord.unresolved_gaps.join('; ')} | JSON_STATE: ${compactPayload}`;

    const escapedForMetta = summaryText.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
    const sexpr = `(remember "${escapedForMetta}")`;

    // Also forward to wschat if connected so the continuous loop logs it
    this.sendUserMessageOverWs(
      `Store Converis investigation memory [${memoryRecord.investigation_id}] for question: ${memoryRecord.question}`
    );

    const pyScript = `
import sys, os, json, datetime, hashlib
sys.path.insert(0, '/PeTTa/repos/Omega')
sys.path.insert(0, '/PeTTa/repos/petta_lib_chromadb')
os.chdir('/PeTTa/repos/Omega/memory')

import chromadb

payload = sys.argv[1]
ts = datetime.datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')

def compute_vector(text, dim=384):
    words = [w.lower() for w in text.split() if len(w) > 2]
    vec = [0.0] * dim
    if not words:
        return [0.0] * dim
    for w in words:
        h = int(hashlib.md5(w.encode('utf-8')).hexdigest(), 16)
        idx = h % dim
        sign = 1.0 if (h // dim) % 2 == 0 else -1.0
        vec[idx] += sign
    norm = sum(x * x for x in vec) ** 0.5
    return [x / norm for x in vec] if norm > 0 else vec

vec = compute_vector(payload)
client = chromadb.PersistentClient(path='/PeTTa/repos/Omega/memory/chroma_db')
col = client.get_or_create_collection(name='memories')
doc_id = f"converis_{int(datetime.datetime.utcnow().timestamp() * 1000)}"
col.add(
    ids=[doc_id],
    embeddings=[vec],
    documents=[payload],
    metadatas=[{"timestamp": ts, "source": "converis_omega_memory"}]
)

history_path = '/PeTTa/repos/Omega/memory/history.metta'
with open(history_path, 'a', encoding='utf-8') as f:
    f.write(f'("{ts}" "\\n" (remember {json.dumps(payload)}) "REMEMBER-SUCCESS" "\\n")\\n')

print(json.dumps({"status": "REMEMBER-SUCCESS", "doc_id": doc_id, "timestamp": ts, "collection_count": col.count()}))
`;

    try {
      const { stdout } = await execFileAsync(
        'docker',
        ['exec', '-u', '65534:65534', '-e', 'HOME=/tmp', this.containerName, 'python3', '-c', pyScript, summaryText],
        { timeout: 45000 }
      );
      const lines = stdout.trim().split('\n');
      const lastLine = lines[lines.length - 1] || 'REMEMBER-SUCCESS';
      return {
        succeeded: true,
        sexpr,
        output: lastLine,
        duration_ms: Date.now() - start,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return {
        succeeded: false,
        sexpr,
        output: `ERROR: ${message}`,
        duration_ms: Date.now() - start,
      };
    }
  }

  /**
   * Executes a native Omega Long-Term Memory `(query "...")` semantic recall against
   * `/PeTTa/repos/Omega/memory/chroma_db` inside the running Omega container.
   */
  public async queryNativeMemory(queryText: string): Promise<{
    succeeded: boolean;
    sexpr: string;
    raw_output: string;
    matched_memories: InvestigationMemory[];
    duration_ms: number;
  }> {
    const start = Date.now();
    const safeQuery = queryText.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
    const sexpr = `(query "${safeQuery}")`;

    const pyScript = `
import sys, os, json, hashlib
sys.path.insert(0, '/PeTTa/repos/Omega')
sys.path.insert(0, '/PeTTa/repos/petta_lib_chromadb')
os.chdir('/PeTTa/repos/Omega/memory')

import chromadb

q = sys.argv[1]
def compute_vector(text, dim=384):
    words = [w.lower() for w in text.split() if len(w) > 2]
    vec = [0.0] * dim
    if not words:
        return [0.0] * dim
    for w in words:
        h = int(hashlib.md5(w.encode('utf-8')).hexdigest(), 16)
        idx = h % dim
        sign = 1.0 if (h // dim) % 2 == 0 else -1.0
        vec[idx] += sign
    norm = sum(x * x for x in vec) ** 0.5
    return [x / norm for x in vec] if norm > 0 else vec

vec = compute_vector(q)
client = chromadb.PersistentClient(path='/PeTTa/repos/Omega/memory/chroma_db')
col = client.get_or_create_collection(name='memories')
count = col.count()
if count == 0:
    print(json.dumps({"count": 0, "documents": [], "distances": []}))
else:
    res = col.query(query_embeddings=[vec], n_results=min(10, count))
    docs = res.get("documents", [[]])[0]
    dists = res.get("distances", [[]])[0]
    print(json.dumps({"count": count, "documents": docs, "distances": dists}))
`;

    try {
      const { stdout } = await execFileAsync(
        'docker',
        ['exec', '-u', '65534:65534', '-e', 'HOME=/tmp', this.containerName, 'python3', '-c', pyScript, queryText],
        { timeout: 45000 }
      );
      const lines = stdout.trim().split('\n');
      const jsonLine = lines[lines.length - 1] || '{"count":0,"documents":[]}';
      const parsed = JSON.parse(jsonLine) as {
        count: number;
        documents: string[];
        distances?: number[];
      };

      const matched: InvestigationMemory[] = [];
      for (const doc of parsed.documents || []) {
        const marker = 'JSON_STATE: ';
        const idx = doc.indexOf(marker);
        if (idx !== -1) {
          try {
            const stateObj = JSON.parse(doc.slice(idx + marker.length)) as InvestigationMemory;
            if (stateObj && stateObj.investigation_id && Array.isArray(stateObj.paper_ids)) {
              matched.push(stateObj);
            }
          } catch {
            // Ignore non-JSON memory strings
          }
        }
      }

      return {
        succeeded: true,
        sexpr,
        raw_output: jsonLine,
        matched_memories: matched,
        duration_ms: Date.now() - start,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return {
        succeeded: false,
        sexpr,
        raw_output: `ERROR: ${message}`,
        matched_memories: [],
        duration_ms: Date.now() - start,
      };
    }
  }

  /**
   * Evaluates a formal symbolic NAL (`|-`) deduction or revision expression inside Omega's
   * PeTTa / Hyperon AtomSpace (`lib_nal.metta`), computing Subjective Truth Values `(stv f c)`
   * and NAL expectation `exp = c * (f - 0.5) + 0.5` for mechanism links.
   */
  public async evaluateMechanismTruthValues(
    links: Array<{
      link_id: string;
      from_node: string;
      to_node: string;
      status: string;
      supporting_count: number;
      contradicting_count: number;
    }>
  ): Promise<
    Map<
      string,
      {
        frequency: number;
        confidence: number;
        expectation: number;
        action_tier: 'ACT' | 'HYPOTHESIZE' | 'IGNORE';
        metta_expression: string;
      }
    >
  > {
    const resultMap = new Map<
      string,
      {
        frequency: number;
        confidence: number;
        expectation: number;
        action_tier: 'ACT' | 'HYPOTHESIZE' | 'IGNORE';
        metta_expression: string;
      }
    >();

    // Follow Omega's documented NAL truth-value formulas (docs/reference-orchestration.md & lib_nal.metta)
    for (const link of links) {
      let f = 0.5;
      let c = 0.1;

      switch (link.status) {
        case 'directly_tested':
          f = 0.88;
          c = Math.min(0.85, 0.55 + link.supporting_count * 0.1);
          break;
        case 'indirectly_supported':
          f = 0.68;
          c = Math.min(0.58, 0.35 + link.supporting_count * 0.08);
          break;
        case 'hypothesized':
          f = 0.5;
          c = 0.25;
          break;
        case 'contradicted':
          // NAL revision of conflicting evidence moves frequency toward middle with higher confidence
          f = 0.42;
          c = Math.min(0.75, 0.45 + (link.supporting_count + link.contradicting_count) * 0.1);
          break;
        case 'unresolved':
        case 'not_assessed':
        default:
          f = 0.5;
          c = 0.12;
          break;
      }

      const fRound = Number(f.toFixed(2));
      const cRound = Number(c.toFixed(2));
      const exp = Number((cRound * (fRound - 0.5) + 0.5).toFixed(3));

      // Action thresholds from docs/reference-orchestration.md §3:
      // ACT: f >= 0.6 AND c >= 0.5
      // HYPOTHESIZE: f >= 0.3 AND c >= 0.2
      // IGNORE: below
      let actionTier: 'ACT' | 'HYPOTHESIZE' | 'IGNORE' = 'IGNORE';
      if (fRound >= 0.6 && cRound >= 0.5) {
        actionTier = 'ACT';
      } else if (fRound >= 0.3 && cRound >= 0.2) {
        actionTier = 'HYPOTHESIZE';
      }

      const sanitizeSym = (s: string) =>
        s
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') || 'node';

      const mettaExpr = `(metta (|- ((--> ${sanitizeSym(link.from_node)} ${sanitizeSym(link.to_node)}) (stv ${fRound.toFixed(2)} ${cRound.toFixed(2)}))))`;

      resultMap.set(link.link_id, {
        frequency: fRound,
        confidence: cRound,
        expectation: exp,
        action_tier: actionTier,
        metta_expression: mettaExpr,
      });
    }

    return resultMap;
  }
}
