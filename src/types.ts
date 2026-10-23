export interface EvidenceRecordItem {
  claim: string;
  claim_type: 'measured_finding' | 'author_interpretation' | 'indirect_inference' | 'hypothesis' | 'unknown';
  mechanism_status:
    | 'directly_tested'
    | 'indirectly_supported'
    | 'hypothesized'
    | 'unresolved'
    | 'contradicted'
    | 'not_assessed'
    | 'not_applicable';
  source_support_status: 'full_text_supported' | 'abstract_supported' | 'metadata_only' | 'unverified';
  supporting_passage: string | null;
  passage_location: string | null;
  reasoning: string;
  caveat: string | null;
}

export interface PaperEvidence {
  paper_id: string;
  title: string;
  authors: string[] | null;
  year: number | null;
  doi: string | null;
  pmid: string | null;
  pmcid: string | null;
  source_url: string;
  study_design: string | null;
  population: string | null;
  intervention: string | null;
  comparator: string | null;
  outcomes: string[];
  results_summary: string | null;
  effect_estimate: number | string | null;
  effect_estimate_text: string | null;
  confidence_interval: string | null;
  p_value: string | null;
  limitations: string[];
  access_level: 'full_text' | 'abstract_only' | 'metadata_only' | 'unknown';
  evidence_records: EvidenceRecordItem[];
  is_human_study?: boolean;
  possible_duplicate_of?: string | null;
  abstract_text?: string | null;
}

export interface MechanismLink {
  link_id: string;
  from_node: string;
  to_node: string;
  proposed_relationship: string;
  status: 'directly_tested' | 'indirectly_supported' | 'hypothesized' | 'unresolved' | 'contradicted' | 'not_assessed';
  rationale: string;
  what_was_measured: string;
  supporting_paper_ids: string[];
  missing_evidence_to_upgrade: string;
  omega_stv?: {
    frequency: number;
    confidence: number;
    expectation: number;
    action_tier: 'ACT' | 'HYPOTHESIZE' | 'IGNORE';
    metta_expression: string;
  };
}

export interface ConflictItem {
  conflict_id: string;
  topic: string;
  is_direct_contradiction: boolean;
  paper_a_id: string;
  paper_b_id: string;
  population_comparison: string;
  intervention_dose_comparison: string;
  comparator_comparison: string;
  outcome_definition_comparison: string;
  design_and_followup_comparison: string;
  limitations_and_explanation: string;
}

export interface CitedStatement {
  statement_id: string;
  text: string;
  claim_type: 'measured_finding' | 'author_interpretation' | 'indirect_inference' | 'hypothesis' | 'unknown';
  mechanism_status: string;
  source_support_status: 'full_text_supported' | 'abstract_supported' | 'metadata_only' | 'unverified';
  paper_ids: string[];
  supporting_passage: string | null;
  caveat: string | null;
}

export interface TraceEvent {
  event_id: string;
  stage: string;
  tool_name: string;
  started_at: string;
  completed_at: string | null;
  status: 'running' | 'succeeded' | 'partial' | 'failed';
  summary: string;
  records_count: number | null;
  error_code: string | null;
  metta_sexpr?: string | null;
  omega_native: boolean;
}

export interface InvestigationResult {
  investigation_id: string;
  session_id: string;
  is_followup_session: boolean;
  reused_memory: {
    retrieved: boolean;
    prior_investigation_id: string | null;
    prior_question: string | null;
    reused_paper_ids: string[];
    reused_unresolved_gaps: string[];
    scope_mismatch_warning: string | null;
    raw_omega_query_response: string | null;
  } | null;
  question: string;
  scope: {
    population: string | null;
    intervention: string | null;
    comparator: string | null;
    pathway: string | null;
    outcome: string | null;
    timeframe: string | null;
    human_studies_prioritized: boolean;
    papers_inspected: number;
    records_found?: number;
    search_sources: string[];
    search_queries: string[];
    search_timestamp?: string;
  };
  status: string;
  short_answer: CitedStatement[];
  papers: PaperEvidence[];
  mechanism_chain: MechanismLink[];
  conflicts: ConflictItem[];
  no_conflict_statement: string | null;
  insufficient_evidence: {
    is_insufficient: boolean;
    reason_category: string;
    plain_language_statement: string;
    what_was_searched_and_inspected: string;
    missing_or_inaccessible_evidence: string[];
    evidence_that_would_change_conclusion: string[];
    suggested_next_queries: string[];
  };
  unresolved_gaps: string[];
  evidence_to_change_conclusion: string[];
  limitations: string[];
  trace_events: TraceEvent[];
  memory_status: {
    saved_to_omega: boolean;
    omega_remember_sexpr: string | null;
    omega_response: string | null;
    timestamp: string | null;
    error: string | null;
  };
  omega_runtime: {
    connected: boolean;
    mode: 'omega_docker_live' | 'omega_unreachable';
    container_status: string;
    version: string | null;
    metta_atoms_evaluated: string[];
  };
  disclaimer: string;
  created_at: string;
}
