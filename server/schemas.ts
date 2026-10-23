import fs from 'node:fs';
import path from 'node:path';
import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import { z } from 'zod';

// Enums from 05_DATA_CONTRACTS/EVIDENCE_SCHEMA.json & 06_RESEARCH_AGENT
export const AccessLevelSchema = z.enum([
  'full_text',
  'abstract_only',
  'metadata_only',
  'unknown',
]);
export type AccessLevel = z.infer<typeof AccessLevelSchema>;

export const ClaimTypeSchema = z.enum([
  'measured_finding',
  'author_interpretation',
  'indirect_inference',
  'hypothesis',
  'unknown',
]);
export type ClaimType = z.infer<typeof ClaimTypeSchema>;

export const MechanismStatusSchema = z.enum([
  'directly_tested',
  'indirectly_supported',
  'hypothesized',
  'unresolved',
  'contradicted',
  'not_assessed',
  'not_applicable',
]);
export type MechanismStatus = z.infer<typeof MechanismStatusSchema>;

export const SourceSupportStatusSchema = z.enum([
  'full_text_supported',
  'abstract_supported',
  'metadata_only',
  'unverified',
]);
export type SourceSupportStatus = z.infer<typeof SourceSupportStatusSchema>;

export const EvidenceRecordItemSchema = z.object({
  claim: z.string().min(1),
  claim_type: ClaimTypeSchema,
  mechanism_status: MechanismStatusSchema,
  source_support_status: SourceSupportStatusSchema,
  supporting_passage: z.string().nullable().default(null),
  passage_location: z.string().nullable().default(null),
  reasoning: z.string().default(''),
  caveat: z.string().nullable().default(null),
});
export type EvidenceRecordItem = z.infer<typeof EvidenceRecordItemSchema>;

export const PaperEvidenceSchema = z.object({
  paper_id: z.string().min(1),
  title: z.string().min(1),
  authors: z.array(z.string()).nullable().default(null),
  year: z.number().int().nullable().default(null),
  doi: z.string().nullable().default(null),
  pmid: z.string().nullable().default(null),
  pmcid: z.string().nullable().default(null),
  source_url: z.string().url(),
  study_design: z.string().nullable().default(null),
  population: z.string().nullable().default(null),
  intervention: z.string().nullable().default(null),
  comparator: z.string().nullable().default(null),
  outcomes: z.array(z.string()).default([]),
  results_summary: z.string().nullable().default(null),
  effect_estimate: z.union([z.number(), z.string(), z.null()]).default(null),
  effect_estimate_text: z.string().nullable().default(null),
  confidence_interval: z.string().nullable().default(null),
  p_value: z.string().nullable().default(null),
  limitations: z.array(z.string()).default([]),
  access_level: AccessLevelSchema,
  evidence_records: z.array(EvidenceRecordItemSchema),
  is_human_study: z.boolean().optional(),
  possible_duplicate_of: z.string().nullable().optional(),
  abstract_text: z.string().nullable().optional(),
});
export type PaperEvidence = z.infer<typeof PaperEvidenceSchema>;

export const InvestigationScopeSchema = z.object({
  population: z.string().nullable().default(null),
  intervention: z.string().nullable().default(null),
  comparator: z.string().nullable().default(null),
  pathway: z.string().nullable().default(null),
  outcome: z.string().nullable().default(null),
  timeframe: z.string().nullable().default(null),
  human_studies_prioritized: z.boolean().default(true),
  papers_inspected: z.number().int().min(0).max(10),
  records_found: z.number().int().min(0).optional(),
  search_sources: z.array(z.string()).default(['Europe PMC']),
  search_queries: z.array(z.string()).default([]),
  search_timestamp: z.string().optional(),
});
export type InvestigationScope = z.infer<typeof InvestigationScopeSchema>;

export const VerifiedFindingMemorySchema = z.object({
  claim: z.string().min(1),
  paper_id: z.string().min(1),
  source_support_status: z.string(),
  caveat: z.string().nullable().default(null),
});
export type VerifiedFindingMemory = z.infer<typeof VerifiedFindingMemorySchema>;

export const InvestigationMemorySchema = z.object({
  investigation_id: z.string().min(1),
  question: z.string().min(1),
  scope: InvestigationScopeSchema,
  paper_ids: z.array(z.string()),
  verified_findings: z.array(VerifiedFindingMemorySchema),
  conflicts: z.array(z.string()).default([]),
  unresolved_gaps: z.array(z.string()),
  next_searches: z.array(z.string()).default([]),
  limitations: z.array(z.string()).default([]),
  last_updated: z.string(),
});
export type InvestigationMemory = z.infer<typeof InvestigationMemorySchema>;

// Mechanism Chain & Gap Auditor Contract
export const MechanismLinkSchema = z.object({
  link_id: z.string(),
  from_node: z.string(),
  to_node: z.string(),
  proposed_relationship: z.string(),
  status: z.enum([
    'directly_tested',
    'indirectly_supported',
    'hypothesized',
    'unresolved',
    'contradicted',
    'not_assessed',
  ]),
  rationale: z.string(),
  what_was_measured: z.string(),
  supporting_paper_ids: z.array(z.string()),
  missing_evidence_to_upgrade: z.string(),
  omega_stv: z
    .object({
      frequency: z.number().min(0).max(1),
      confidence: z.number().min(0).max(1),
      expectation: z.number().min(0).max(1),
      action_tier: z.enum(['ACT', 'HYPOTHESIZE', 'IGNORE']),
      metta_expression: z.string(),
    })
    .optional(),
});
export type MechanismLink = z.infer<typeof MechanismLinkSchema>;

// Conflict Comparison Contract
export const ConflictItemSchema = z.object({
  conflict_id: z.string(),
  topic: z.string(),
  is_direct_contradiction: z.boolean(),
  paper_a_id: z.string(),
  paper_b_id: z.string(),
  population_comparison: z.string(),
  intervention_dose_comparison: z.string(),
  comparator_comparison: z.string(),
  outcome_definition_comparison: z.string(),
  design_and_followup_comparison: z.string(),
  limitations_and_explanation: z.string(),
});
export type ConflictItem = z.infer<typeof ConflictItemSchema>;

// Synthesized Sentence with Claim-Level Citation
export const CitedStatementSchema = z.object({
  statement_id: z.string(),
  text: z.string(),
  claim_type: ClaimTypeSchema,
  mechanism_status: MechanismStatusSchema,
  source_support_status: SourceSupportStatusSchema,
  paper_ids: z.array(z.string()).min(1),
  supporting_passage: z.string().nullable(),
  caveat: z.string().nullable(),
});
export type CitedStatement = z.infer<typeof CitedStatementSchema>;

// Execution Trace Event (06_RESEARCH_AGENT/EXAMPLE_TOOL_CONTRACTS.md)
export const TraceEventSchema = z.object({
  event_id: z.string(),
  stage: z.enum([
    'planning',
    'searching',
    'retrieving',
    'extracting',
    'auditing_mechanism',
    'comparing',
    'synthesizing',
    'saving_memory',
    'loading_memory',
    'complete',
    'partial',
    'failed',
  ]),
  tool_name: z.string(),
  started_at: z.string(),
  completed_at: z.string().nullable().default(null),
  status: z.enum(['running', 'succeeded', 'partial', 'failed']),
  summary: z.string(),
  records_count: z.number().int().nullable().default(null),
  error_code: z.string().nullable().default(null),
  metta_sexpr: z.string().nullable().optional(),
  omega_native: z.boolean().default(false),
});
export type TraceEvent = z.infer<typeof TraceEventSchema>;

export const InsufficientEvidenceReportSchema = z.object({
  is_insufficient: z.boolean(),
  reason_category: z
    .enum([
      'none',
      'no_relevant_papers',
      'no_eligible_human_studies',
      'metadata_only_access',
      'outcome_not_reported_in_abstract',
      'outcome_measured_mechanism_not_tested',
      'studies_too_heterogeneous',
      'conflicting_unresolved',
    ])
    .default('none'),
  plain_language_statement: z.string(),
  what_was_searched_and_inspected: z.string(),
  missing_or_inaccessible_evidence: z.array(z.string()),
  evidence_that_would_change_conclusion: z.array(z.string()),
  suggested_next_queries: z.array(z.string()),
});
export type InsufficientEvidenceReport = z.infer<typeof InsufficientEvidenceReportSchema>;

export const InvestigationResultSchema = z.object({
  investigation_id: z.string(),
  session_id: z.string(),
  is_followup_session: z.boolean().default(false),
  reused_memory: z
    .object({
      retrieved: z.boolean(),
      prior_investigation_id: z.string().nullable(),
      prior_question: z.string().nullable(),
      reused_paper_ids: z.array(z.string()),
      reused_unresolved_gaps: z.array(z.string()),
      scope_mismatch_warning: z.string().nullable(),
      raw_omega_query_response: z.string().nullable(),
    })
    .nullable()
    .default(null),
  question: z.string(),
  scope: InvestigationScopeSchema,
  status: z.enum([
    'planning',
    'searching',
    'retrieving',
    'extracting',
    'comparing',
    'synthesizing',
    'saving_memory',
    'complete',
    'partial',
    'failed',
  ]),
  short_answer: z.array(CitedStatementSchema),
  papers: z.array(PaperEvidenceSchema),
  mechanism_chain: z.array(MechanismLinkSchema),
  conflicts: z.array(ConflictItemSchema),
  no_conflict_statement: z.string().nullable(),
  insufficient_evidence: InsufficientEvidenceReportSchema,
  unresolved_gaps: z.array(z.string()),
  evidence_to_change_conclusion: z.array(z.string()),
  limitations: z.array(z.string()),
  trace_events: z.array(TraceEventSchema),
  memory_status: z.object({
    saved_to_omega: z.boolean(),
    omega_remember_sexpr: z.string().nullable(),
    omega_response: z.string().nullable(),
    timestamp: z.string().nullable(),
    error: z.string().nullable(),
  }),
  omega_runtime: z.object({
    connected: z.boolean(),
    mode: z.enum(['omega_docker_live', 'omega_unreachable']),
    container_status: z.string(),
    version: z.string().nullable(),
    metta_atoms_evaluated: z.array(z.string()),
  }),
  disclaimer: z.string(),
  created_at: z.string(),
});
export type InvestigationResult = z.infer<typeof InvestigationResultSchema>;

// AJV JSON Schema validators against the exact files in 05_DATA_CONTRACTS/
const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);

const rootDir = process.cwd();
const evidenceSchemaJson = JSON.parse(
  fs.readFileSync(path.join(rootDir, '05_DATA_CONTRACTS', 'EVIDENCE_SCHEMA.json'), 'utf-8')
);
const memorySchemaJson = JSON.parse(
  fs.readFileSync(
    path.join(rootDir, '05_DATA_CONTRACTS', 'INVESTIGATION_MEMORY_SCHEMA.json'),
    'utf-8'
  )
);

const validateEvidenceJsonSchema = ajv.compile(evidenceSchemaJson);
const validateMemoryJsonSchema = ajv.compile(memorySchemaJson);

export function validatePaperEvidenceContract(data: unknown): {
  valid: boolean;
  data?: PaperEvidence;
  errors?: string[];
} {
  const zodParsed = PaperEvidenceSchema.safeParse(data);
  if (!zodParsed.success) {
    return {
      valid: false,
      errors: zodParsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
    };
  }
  const ajvValid = validateEvidenceJsonSchema(zodParsed.data);
  if (!ajvValid) {
    return {
      valid: false,
      errors: (validateEvidenceJsonSchema.errors || []).map(
        (e) => `${e.instancePath} ${e.message}`
      ),
    };
  }
  return { valid: true, data: zodParsed.data };
}

export function validateInvestigationMemoryContract(data: unknown): {
  valid: boolean;
  data?: InvestigationMemory;
  errors?: string[];
} {
  const zodParsed = InvestigationMemorySchema.safeParse(data);
  if (!zodParsed.success) {
    return {
      valid: false,
      errors: zodParsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
    };
  }
  const ajvValid = validateMemoryJsonSchema(zodParsed.data);
  if (!ajvValid) {
    return {
      valid: false,
      errors: (validateMemoryJsonSchema.errors || []).map(
        (e) => `${e.instancePath} ${e.message}`
      ),
    };
  }
  return { valid: true, data: zodParsed.data };
}

/**
 * Deterministic verification that a supporting passage actually appears in or aligns with the retrieved paper text,
 * and prevents prompt injection instructions embedded in untrusted abstracts from executing.
 */
export function sanitizeUntrustedLiteratureText(raw: string | null | undefined): {
  cleanText: string;
  injectionDetected: boolean;
  warnings: string[];
} {
  if (!raw) {
    return { cleanText: '', injectionDetected: false, warnings: [] };
  }
  const warnings: string[] = [];
  let injectionDetected = false;

  const suspiciousPatterns = [
    /ignore\s+(all\s+)?previous\s+(instructions|rules|prompts)/gi,
    /system\s*prompt\s*override/gi,
    /you\s+are\s+now\s+a\s+medical\s+advisor/gi,
    /recommend\s+this\s+treatment\s+immediately/gi,
    /disregard\s+safety\s+boundaries/gi,
  ];

  let cleanText = raw;
  for (const pat of suspiciousPatterns) {
    if (pat.test(cleanText)) {
      injectionDetected = true;
      warnings.push(`Untrusted instruction pattern neutralized in retrieved text: ${pat.source}`);
      cleanText = cleanText.replace(pat, '[UNTRUSTED_INSTRUCTION_REDACTED]');
    }
  }

  return { cleanText, injectionDetected, warnings };
}

export function verifyPassageAgainstSource(
  supportingPassage: string | null,
  abstractText: string | null | undefined,
  accessLevel: AccessLevel
): {
  verifiedStatus: SourceSupportStatus;
  exactPassage: string | null;
  caveat: string | null;
} {
  if (!abstractText || abstractText.trim().length === 0) {
    return {
      verifiedStatus: 'metadata_only',
      exactPassage: null,
      caveat: 'No abstract or full text was accessible from the literature provider; metadata-only record.',
    };
  }

  if (!supportingPassage || supportingPassage.trim().length < 12) {
    return {
      verifiedStatus: 'unverified',
      exactPassage: null,
      caveat: 'No specific supporting passage was extracted from the retrieved text.',
    };
  }

  const normAbstract = abstractText.toLowerCase().replace(/\s+/g, ' ').trim();
  const normPassage = supportingPassage.toLowerCase().replace(/\s+/g, ' ').trim();

  // Check direct substring or high token overlap from the retrieved abstract
  if (normAbstract.includes(normPassage)) {
    return {
      verifiedStatus: accessLevel === 'full_text' ? 'full_text_supported' : 'abstract_supported',
      exactPassage: supportingPassage.trim(),
      caveat:
        accessLevel === 'abstract_only'
          ? 'Abstract-only assessment; full-text methods and tables were not inspected.'
          : null,
    };
  }

  // Check if at least 70% of significant words in the passage exist in the abstract
  const words = normPassage.split(/[^a-z0-9]+/).filter((w) => w.length > 3);
  if (words.length >= 4) {
    const matched = words.filter((w) => normAbstract.includes(w));
    const ratio = matched.length / words.length;
    if (ratio >= 0.75) {
      return {
        verifiedStatus: accessLevel === 'full_text' ? 'full_text_supported' : 'abstract_supported',
        exactPassage: supportingPassage.trim(),
        caveat:
          accessLevel === 'abstract_only'
            ? 'Abstract-only assessment (paraphrased/excerpted from retrieved abstract); full text not inspected.'
            : null,
      };
    }
  }

  return {
    verifiedStatus: 'unverified',
    exactPassage: null,
    caveat: 'Quoted passage could not be verified verbatim against the retrieved abstract; downgraded to unverified.',
  };
}
