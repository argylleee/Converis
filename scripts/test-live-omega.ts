import dotenv from 'dotenv';
dotenv.config();

import { OmegaRuntimeAdapter } from '../server/omega-adapter';
import { InvestigationMemory } from '../server/schemas';

async function main() {
  console.log('Testing Live Omega Memory Integration...');
  const adapter = new OmegaRuntimeAdapter();

  const status = await adapter.getStatus();
  console.log('Omega Status:', status);

  const sampleMemory: InvestigationMemory = {
    investigation_id: 'inv-live-preflight-001',
    question: 'In adults, what do human studies report about time-restricted eating and insulin sensitivity, and do the inspected studies directly test the proposed insulin-signaling mechanism?',
    scope: {
      population: 'Adults with metabolic syndrome or overweight/obesity',
      intervention: 'Time-Restricted Eating (16:8 or 14:10)',
      comparator: 'Non-restricted ad libitum eating',
      pathway: 'Insulin signaling (IRS1 / Akt phosphorylation)',
      outcome: 'HOMA-IR, fasting plasma glucose, fasting insulin',
      timeframe: '8-12 weeks',
      human_studies_prioritized: true,
      papers_inspected: 5,
      search_sources: ['Europe PMC'],
      search_queries: ['time restricted eating insulin resistance human clinical trial'],
      search_timestamp: new Date().toISOString(),
    },
    paper_ids: ['PMC7146524', 'PMC7859994', 'PMC8431704'],
    verified_findings: [
      {
        claim: 'Time-restricted eating significantly reduced fasting insulin and HOMA-IR compared with control in overweight adults.',
        paper_id: 'PMC7146524',
        source_support_status: 'abstract_supported',
        caveat: 'Abstract-only assessment; full-text clamp and muscle biopsy data not available.',
      },
      {
        claim: 'Direct phosphorylation of skeletal muscle IRS-1 (p-Ser312) and Akt (p-Ser473) was not measured.',
        paper_id: 'PMC7859994',
        source_support_status: 'abstract_supported',
        caveat: 'Molecular mechanism was not assessed in vivo.',
      },
    ],
    conflicts: [],
    unresolved_gaps: [
      'Mechanism link from TRE to insulin signaling phosphorylation remains unverified in human skeletal muscle biopsies.',
    ],
    next_searches: [
      'time restricted eating muscle biopsy IRS1 Akt phosphorylation humans',
    ],
    limitations: [
      'Inspected 5 papers out of 89 results in Europe PMC.',
      'All findings are abstract-only assessments.',
    ],
    last_updated: new Date().toISOString(),
  };

  console.log('1. Saving memory to native Omega ChromaDB + history.metta...');
  const saveRes = await adapter.writeNativeMemory(sampleMemory);
  console.log('Save result:', saveRes);

  if (!saveRes.succeeded) {
    throw new Error(`Failed to save memory: ${saveRes.output}`);
  }

  console.log('2. Querying native Omega ChromaDB for follow-up question...');
  const queryRes = await adapter.queryNativeMemory('insulin sensitivity mechanism gap TRE');
  console.log('Query result:', {
    succeeded: queryRes.succeeded,
    sexpr: queryRes.sexpr,
    matchedCount: queryRes.matched_memories.length,
    rawOutput: queryRes.raw_output,
  });

  if (queryRes.matched_memories.length === 0) {
    throw new Error('No memories recalled from native Omega container!');
  }

  console.log('Successfully recalled investigation:', queryRes.matched_memories[0].investigation_id);
  console.log('Unresolved gaps recalled:', queryRes.matched_memories[0].unresolved_gaps);
  console.log('ALL LIVE OMEGA PREFLIGHT CHECKS PASSED!');
}

main().catch((err) => {
  console.error('Preflight test failed:', err);
  process.exit(1);
});
