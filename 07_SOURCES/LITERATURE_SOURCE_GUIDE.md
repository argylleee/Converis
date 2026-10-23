# Public Literature Source Guide

## Preferred first integration: Europe PMC
Official documentation: https://europepmc.org/RestfulWebService

Useful for public publication search, metadata, abstracts, and available open-access full-text records. Review current API docs and rate limits before implementation. Use the API rather than scraping the web UI.

## Alternative/supplement: PubMed E-utilities
Official documentation: https://www.ncbi.nlm.nih.gov/home/develop/api/

Useful for PubMed search and record retrieval. Review the current API policy, request limits, and recommended identification parameters.

## Retrieval policy
- Start with one provider to protect the time budget.
- Add the second only if it materially improves coverage or is required.
- Store provider and exact query string.
- Prefer PMID, PMCID, and DOI as stable identifiers.
- Store canonical source URLs returned by the provider or constructed according to official documented patterns.
- Do not construct URLs from untrusted strings without validation.
- Preserve access level: full text, abstract only, metadata only, or unknown.
- Do not bypass paywalls or access controls.
- Do not store or redistribute full text unless permitted by the source's terms/license.
- Respect rate limits and API error responses.
- Avoid claims of “systematic review,” “comprehensive search,” or “all evidence” unless a validated systematic method is actually implemented.

## Search query guidance
- Extract intervention, population, pathway, and outcome terms.
- Search for the main intervention/outcome pairing.
- Where useful, search for pathway/mechanism terms separately.
- Use a counter-evidence query or outcome-neutral query when practical.
- Report actual queries. Do not imply that a query ran if it did not.
- If the search returns too many papers, use relevance and human-study filters where supported; document selection criteria.
- Do not select papers based solely on favorable findings.

## Data provenance
Every normalized record should preserve the source provider and original record identifier. Every evidence record should reference a normalized paper record. Keep source metadata separate from generated interpretation.
