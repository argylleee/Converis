# Application-Level Tool Contracts (Not Omega SDK Methods)

These are logical tool contracts for the app. Implement/register them using the actual documented Omega interface.

## `search_literature`
Input:
- `query`: string
- `human_studies_priority`: boolean
- `date_range`: optional bounds
- `max_records`: integer capped by sensible provider limit

Output:
- provider name
- normalized records with stable identifiers
- query used
- result count
- warnings / rate-limit status

## `fetch_publication`
Input:
- stable identifier (PMID, PMCID, DOI, or provider ID)

Output:
- normalized metadata
- abstract if accessible
- full-text content only when publicly accessible and permitted
- access level
- canonical URL
- retrieval warnings

## `validate_claim_support`
Input:
- claim
- paper identifier
- retrieved abstract/full-text excerpts

Output:
- support status
- exact supporting passage if available
- reason for support / non-support
- caveat

This is a validation aid, not a guarantee of scientific truth. Use deterministic checks where possible and clearly label model judgments.

## `save_investigation_state` / `load_investigation_state`
These are application-level names. They must map to Omega's documented native persistent memory, not a fabricated API.

## Execution trace event
Recommended normalized fields:
- `event_id`
- `stage`
- `tool_name`
- `started_at` / `completed_at` when available
- `status`: running / succeeded / partial / failed
- `summary`
- `records_count`
- `error_code` or safe error message
Only populate values observed from real execution.
