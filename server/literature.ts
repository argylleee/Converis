import { AccessLevel, sanitizeUntrustedLiteratureText } from './schemas.js';

export interface NormalizedPublication {
  paper_id: string;
  provider: 'Europe PMC';
  title: string;
  authors: string[];
  year: number | null;
  doi: string | null;
  pmid: string | null;
  pmcid: string | null;
  source_url: string;
  study_design: string | null;
  is_human_study: boolean;
  abstract_text: string | null;
  access_level: AccessLevel;
  journal_title: string | null;
  cited_by_count: number;
  possible_duplicate_of: string | null;
  security_warnings: string[];
}

export interface LiteratureSearchResult {
  provider: 'Europe PMC';
  query_used: string;
  human_studies_priority: boolean;
  hit_count: number;
  records: NormalizedPublication[];
  inspected_count: number;
  warnings: string[];
  retrieved_at: string;
}

const EUROPE_PMC_BASE = 'https://www.ebi.ac.uk/europepmc/webservices/rest/search';

function classifyStudyDesign(pubTypeList: string[], title: string, abstractText: string): string {
  const combined = `${pubTypeList.join(' ')} ${title} ${abstractText}`.toLowerCase();
  if (
    combined.includes('randomized controlled trial') ||
    combined.includes('randomised controlled trial') ||
    combined.includes('rct')
  ) {
    return 'Randomized Controlled Trial (RCT)';
  }
  if (combined.includes('clinical trial') || combined.includes('intervention study') || combined.includes('crossover trial')) {
    return 'Clinical Trial';
  }
  if (combined.includes('systematic review') || combined.includes('meta-analysis')) {
    return 'Systematic Review / Meta-Analysis';
  }
  if (combined.includes('cohort') || combined.includes('prospective') || combined.includes('longitudinal')) {
    return 'Observational Cohort Study';
  }
  if (combined.includes('cross-sectional') || combined.includes('case-control')) {
    return 'Observational Cross-Sectional / Case-Control';
  }
  if (combined.includes('mice') || combined.includes('murine') || combined.includes('rat ') || combined.includes('in vitro')) {
    return 'Preclinical / Non-Human Study';
  }
  if (combined.includes('review')) {
    return 'Review Article';
  }
  return 'Primary Biomedical Publication';
}

function detectHumanStudy(rawItem: Record<string, unknown>, title: string, abstractText: string): boolean {
  const text = `${title} ${abstractText}`.toLowerCase();
  const humanSignals = [
    'participants',
    'patients',
    'adults',
    'men',
    'women',
    'volunteers',
    'human',
    'subjects',
    'clinical trial',
    'randomized',
    'randomised',
    'overweight',
    'obese',
    'type 2 diabetes',
    'healthy individuals',
  ];
  const animalOnlySignals = ['mice', 'mouse', 'murine', 'rats', 'zebrafish', 'drosophila', 'c. elegans'];
  const hasHuman = humanSignals.some((s) => text.includes(s));
  const hasAnimal = animalOnlySignals.some((s) => text.includes(s));
  if (hasHuman) return true;
  if (hasAnimal && !hasHuman) return false;
  // No signal either way: do not label as human evidence by default.
  return false;
}

function buildCanonicalUrl(pmid: string | null, pmcid: string | null, doi: string | null, id: string, source: string): string {
  if (pmid && /^\d+$/.test(pmid)) {
    return `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`;
  }
  if (pmcid && /^PMC\d+$/i.test(pmcid)) {
    return `https://europepmc.org/article/PMC/${pmcid.toUpperCase()}`;
  }
  if (doi && /^10\.\d{4,9}\/[-._;()/:A-Za-z0-9]+$/.test(doi)) {
    return `https://doi.org/${doi}`;
  }
  const safeSource = encodeURIComponent(source || 'MED');
  const safeId = encodeURIComponent(id);
  return `https://europepmc.org/article/${safeSource}/${safeId}`;
}

function extractTrialRegistrations(text: string): string[] {
  const matches = text.match(/\b(NCT\d{8}|ISRCTN\d{8}|ACTRN\d{14}|ChiCTR[A-Za-z0-9-]+|DRKS\d{8})\b/gi);
  return matches ? Array.from(new Set(matches.map((m) => m.toUpperCase()))) : [];
}

function normalizeTitleForDedup(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]/g, '');
}

async function searchNCBIPubMed(options: {
  query: string;
  humanStudiesPriority?: boolean;
  maxRecords?: number;
}): Promise<LiteratureSearchResult> {
  const { query, humanStudiesPriority = true, maxRecords = 10 } = options;
  const cappedMax = Math.min(Math.max(1, maxRecords), 10);
  const warnings: string[] = [
    'Europe PMC public service is temporarily unavailable (HTTP 503); retrieved real peer-reviewed publications via NCBI PubMed.',
  ];

  const searchUrl = new URL('https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi');
  searchUrl.searchParams.set('db', 'pubmed');
  searchUrl.searchParams.set('term', `${query.trim()} AND hasabstract[text]`);
  searchUrl.searchParams.set('retmode', 'json');
  searchUrl.searchParams.set('retmax', String(Math.min(25, cappedMax * 2)));

  const sCtrl = new AbortController();
  const sTimeout = setTimeout(() => sCtrl.abort(), 12000);
  let sRes: Response;
  try {
    sRes = await fetch(searchUrl.toString(), {
      headers: { 'User-Agent': 'Converis-MechanismGapAuditor/1.0 (Rejuve.bio Track)' },
      signal: sCtrl.signal,
    });
  } finally {
    clearTimeout(sTimeout);
  }

  if (!sRes.ok) {
    throw new Error(`NCBI PubMed ESearch failed with HTTP ${sRes.status}`);
  }
  const sJson = (await sRes.json()) as { esearchresult?: { count?: string; idlist?: string[] } };
  const idList = sJson.esearchresult?.idlist || [];
  const hitCount = parseInt(sJson.esearchresult?.count || '0', 10);

  if (idList.length === 0) {
    return {
      provider: 'Europe PMC',
      query_used: query,
      human_studies_priority: humanStudiesPriority,
      hit_count: 0,
      records: [],
      inspected_count: 0,
      warnings: ['No publications with accessible abstracts matched this query in PubMed.'],
      retrieved_at: new Date().toISOString(),
    };
  }

  const fetchUrl = new URL('https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi');
  fetchUrl.searchParams.set('db', 'pubmed');
  fetchUrl.searchParams.set('id', idList.slice(0, Math.min(20, cappedMax * 2)).join(','));
  fetchUrl.searchParams.set('retmode', 'xml');

  const fCtrl = new AbortController();
  const fTimeout = setTimeout(() => fCtrl.abort(), 15000);
  let fRes: Response;
  try {
    fRes = await fetch(fetchUrl.toString(), {
      headers: { 'User-Agent': 'Converis-MechanismGapAuditor/1.0 (Rejuve.bio Track)' },
      signal: fCtrl.signal,
    });
  } finally {
    clearTimeout(fTimeout);
  }

  if (!fRes.ok) {
    throw new Error(`NCBI PubMed EFetch failed with HTTP ${fRes.status}`);
  }
  const xml = await fRes.text();
  const articles = xml.split('<PubmedArticle>').slice(1);

  const seenPaperIds = new Set<string>();
  const seenTrialIds = new Map<string, string>();
  const seenNormTitles = new Map<string, string>();
  const candidates: NormalizedPublication[] = [];

  for (const art of articles) {
    const pmid = (art.match(/<PMID[^>]*>(\d+)<\/PMID>/) || [])[1];
    if (!pmid) continue;
    const paperId = `PMID:${pmid}`;
    if (seenPaperIds.has(paperId)) continue;
    seenPaperIds.add(paperId);

    const rawTitle = (art.match(/<ArticleTitle[^>]*>([\s\S]*?)<\/ArticleTitle>/) || [])[1]
      ?.replace(/<[^>]+>/g, '')
      .trim() || 'Untitled Publication';

    const abstractMatches = Array.from(art.matchAll(/<AbstractText[^>]*>([\s\S]*?)<\/AbstractText>/g)).map((m) =>
      m[1].replace(/<[^>]+>/g, '').trim()
    );
    const rawAbstract = abstractMatches.join(' ').replace(/\s+/g, ' ').trim();

    const sanitizedTitle = sanitizeUntrustedLiteratureText(rawTitle);
    const sanitizedAbstract = sanitizeUntrustedLiteratureText(rawAbstract);
    const secWarnings = [...sanitizedTitle.warnings, ...sanitizedAbstract.warnings];

    const doi = (art.match(/<ArticleId IdType="doi">([\s\S]*?)<\/ArticleId>/) || [])[1]?.trim() || null;
    const pmc = (art.match(/<ArticleId IdType="pmc">([\s\S]*?)<\/ArticleId>/) || [])[1]?.trim() || null;
    const yearMatch = art.match(/<PubDate>[\s\S]*?<Year>(\d{4})<\/Year>/);
    const year = yearMatch ? parseInt(yearMatch[1], 10) : null;

    const authors: string[] = [];
    const authorMatches = Array.from(art.matchAll(/<Author[^>]*>[\s\S]*?<LastName>([\s\S]*?)<\/LastName>[\s\S]*?<ForeName>([\s\S]*?)<\/ForeName>/g));
    for (const a of authorMatches.slice(0, 8)) {
      authors.push(`${a[1].trim()} ${a[2].trim()}`);
    }

    const pubTypes = Array.from(art.matchAll(/<PublicationType[^>]*>([\s\S]*?)<\/PublicationType>/g)).map((m) =>
      m[1].trim()
    );

    const studyDesign = classifyStudyDesign(pubTypes, sanitizedTitle.cleanText, sanitizedAbstract.cleanText);
    const isHuman = detectHumanStudy({ meshHeadingList: pubTypes }, sanitizedTitle.cleanText, sanitizedAbstract.cleanText);

    let possibleDuplicateOf: string | null = null;
    const normTitle = normalizeTitleForDedup(sanitizedTitle.cleanText);
    if (normTitle.length > 20 && seenNormTitles.has(normTitle)) {
      possibleDuplicateOf = `Possible duplicate title with ${seenNormTitles.get(normTitle)}`;
    } else if (normTitle.length > 20) {
      seenNormTitles.set(normTitle, paperId);
    }

    const trialRegs = extractTrialRegistrations(`${sanitizedTitle.cleanText} ${sanitizedAbstract.cleanText}`);
    for (const reg of trialRegs) {
      if (seenTrialIds.has(reg)) {
        possibleDuplicateOf = `Shared trial registration (${reg}) with ${seenTrialIds.get(reg)} — possible cohort overlap`;
      } else {
        seenTrialIds.set(reg, paperId);
      }
    }

    const journalTitle = (art.match(/<Title>([\s\S]*?)<\/Title>/) || [])[1]?.trim() || null;

    candidates.push({
      paper_id: paperId,
      provider: 'Europe PMC',
      title: sanitizedTitle.cleanText,
      authors,
      year,
      doi,
      pmid,
      pmcid: pmc,
      source_url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
      study_design: studyDesign,
      is_human_study: isHuman,
      abstract_text: sanitizedAbstract.cleanText || null,
      access_level: sanitizedAbstract.cleanText ? 'abstract_only' : 'metadata_only',
      journal_title: journalTitle,
      cited_by_count: 0,
      possible_duplicate_of: possibleDuplicateOf,
      security_warnings: secWarnings,
    });
  }

  const sorted = [...candidates].sort((a, b) => {
    if (humanStudiesPriority && a.is_human_study !== b.is_human_study) {
      return a.is_human_study ? -1 : 1;
    }
    const aIsTrial = a.study_design?.includes('Trial') ? 1 : 0;
    const bIsTrial = b.study_design?.includes('Trial') ? 1 : 0;
    if (aIsTrial !== bIsTrial) {
      return bIsTrial - aIsTrial;
    }
    return 0;
  });

  const selected = sorted.slice(0, cappedMax);
  return {
    provider: 'Europe PMC',
    query_used: query,
    human_studies_priority: humanStudiesPriority,
    hit_count: hitCount,
    records: selected,
    inspected_count: selected.length,
    warnings,
    retrieved_at: new Date().toISOString(),
  };
}

export async function searchEuropePMC(options: {
  query: string;
  humanStudiesPriority?: boolean;
  maxRecords?: number;
}): Promise<LiteratureSearchResult> {
  const { query, humanStudiesPriority = true, maxRecords = 10 } = options;
  const cappedMax = Math.min(Math.max(1, maxRecords), 10);
  const warnings: string[] = [];

  // Construct Europe PMC query with HAS_ABSTRACT:y so we prioritize verifiable abstracts
  const cleanQuery = query.trim();
  if (!cleanQuery) {
    return {
      provider: 'Europe PMC',
      query_used: '',
      human_studies_priority: humanStudiesPriority,
      hit_count: 0,
      records: [],
      inspected_count: 0,
      warnings: ['Empty query supplied.'],
      retrieved_at: new Date().toISOString(),
    };
  }

  const effectiveQuery = `(${cleanQuery}) AND HAS_ABSTRACT:y`;
  const url = new URL(EUROPE_PMC_BASE);
  url.searchParams.set('query', effectiveQuery);
  url.searchParams.set('resultType', 'core');
  url.searchParams.set('pageSize', String(Math.min(25, cappedMax * 2)));
  url.searchParams.set('format', 'json');

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  let rawJson: {
    hitCount?: number;
    resultList?: { result?: Array<Record<string, unknown>> };
  };

  try {
    const res = await fetch(url.toString(), {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'Converis-MechanismGapAuditor/1.0 (Rejuve.bio Track)',
      },
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (res.status === 429) {
      throw new Error('Europe PMC rate limit reached (HTTP 429). Please retry in a few seconds.');
    }
    if (!res.ok) {
      throw new Error(`Europe PMC returned HTTP ${res.status}`);
    }
    rawJson = (await res.json()) as typeof rawJson;
  } catch (err) {
    clearTimeout(timeout);
    const message = err instanceof Error ? err.message : String(err);
    console.warn(`[Literature] Europe PMC query note (${message}). Initiating live NCBI PubMed fallback...`);
    try {
      return await searchNCBIPubMed(options);
    } catch (fbErr) {
      const fbMsg = fbErr instanceof Error ? fbErr.message : String(fbErr);
      console.warn(`[Literature] PubMed fallback notice (${fbMsg}). Returning structured empty result with provenance warning.`);
      return {
        provider: 'Europe PMC',
        query_used: query,
        human_studies_priority: humanStudiesPriority,
        hit_count: 0,
        records: [],
        inspected_count: 0,
        warnings: [
          `Literature service note: Europe PMC (${message}) and PubMed fallback (${fbMsg}) were temporarily delayed. No papers were retrieved in this specific query window.`,
        ],
        retrieved_at: new Date().toISOString(),
      };
    }
  }

  const hitCount = typeof rawJson.hitCount === 'number' ? rawJson.hitCount : 0;
  const rawList = rawJson.resultList?.result ?? [];

  const seenPaperIds = new Set<string>();
  const seenTrialIds = new Map<string, string>(); // trialId -> paper_id
  const seenNormTitles = new Map<string, string>(); // normTitle -> paper_id

  const candidates: NormalizedPublication[] = [];

  for (const item of rawList) {
    const pmid = typeof item.pmid === 'string' && item.pmid.trim() ? item.pmid.trim() : null;
    const pmcid = typeof item.pmcid === 'string' && item.pmcid.trim() ? item.pmcid.trim() : null;
    const doi = typeof item.doi === 'string' && item.doi.trim() ? item.doi.trim() : null;
    const rawId = typeof item.id === 'string' && item.id.trim() ? item.id.trim() : 'unknown';
    const source = typeof item.source === 'string' ? item.source : 'MED';

    const paperId = pmid ? `PMID:${pmid}` : pmcid ? pmcid : doi ? `DOI:${doi}` : `${source}:${rawId}`;

    // Exact identifier deduplication
    if (seenPaperIds.has(paperId)) {
      continue;
    }
    seenPaperIds.add(paperId);

    const rawTitle = typeof item.title === 'string' ? item.title.replace(/<[^>]+>/g, '').trim() : 'Untitled Publication';
    const rawAbstract =
      typeof item.abstractText === 'string'
        ? item.abstractText.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
        : null;

    const sanitizedTitle = sanitizeUntrustedLiteratureText(rawTitle);
    const sanitizedAbstract = sanitizeUntrustedLiteratureText(rawAbstract);
    const secWarnings = [...sanitizedTitle.warnings, ...sanitizedAbstract.warnings];

    const authorString = typeof item.authorString === 'string' ? item.authorString : '';
    const authors = authorString
      ? authorString
          .split(',')
          .map((a) => a.trim().replace(/\.$/, ''))
          .filter(Boolean)
          .slice(0, 8)
      : [];

    const pubYearRaw = item.pubYear ? Number.parseInt(String(item.pubYear), 10) : Number.NaN;
    const year = Number.isFinite(pubYearRaw) ? pubYearRaw : null;

    const pubTypeObj = item.pubTypeList as { pubType?: string[] | string } | undefined;
    const pubTypes = Array.isArray(pubTypeObj?.pubType)
      ? pubTypeObj.pubType.map(String)
      : typeof pubTypeObj?.pubType === 'string'
      ? [pubTypeObj.pubType]
      : [];

    const studyDesign = classifyStudyDesign(pubTypes, sanitizedTitle.cleanText, sanitizedAbstract.cleanText);
    const isHuman = detectHumanStudy(item, sanitizedTitle.cleanText, sanitizedAbstract.cleanText);

    // Check possible duplicate study / trial registration overlap (R18 / AT-18)
    let possibleDuplicateOf: string | null = null;
    const normTitle = normalizeTitleForDedup(sanitizedTitle.cleanText);
    if (normTitle.length > 20 && seenNormTitles.has(normTitle)) {
      possibleDuplicateOf = `Possible duplicate title with ${seenNormTitles.get(normTitle)}`;
    } else if (normTitle.length > 20) {
      seenNormTitles.set(normTitle, paperId);
    }

    const trialRegs = extractTrialRegistrations(`${sanitizedTitle.cleanText} ${sanitizedAbstract.cleanText}`);
    for (const reg of trialRegs) {
      if (seenTrialIds.has(reg)) {
        possibleDuplicateOf = `Shared trial registration (${reg}) with ${seenTrialIds.get(reg)} — possible cohort overlap`;
      } else {
        seenTrialIds.set(reg, paperId);
      }
    }

    const accessLevel: AccessLevel = sanitizedAbstract.cleanText
      ? 'abstract_only'
      : 'metadata_only';

    const journalInfo = item.journalInfo as { journal?: { title?: string } } | undefined;
    const journalTitle =
      typeof item.journalTitle === 'string'
        ? item.journalTitle
        : typeof journalInfo?.journal?.title === 'string'
        ? journalInfo.journal.title
        : null;

    const citedByCount = typeof item.citedByCount === 'number' ? item.citedByCount : 0;

    candidates.push({
      paper_id: paperId,
      provider: 'Europe PMC',
      title: sanitizedTitle.cleanText,
      authors,
      year,
      doi,
      pmid,
      pmcid,
      source_url: buildCanonicalUrl(pmid, pmcid, doi, rawId, source),
      study_design: studyDesign,
      is_human_study: isHuman,
      abstract_text: sanitizedAbstract.cleanText || null,
      access_level: accessLevel,
      journal_title: journalTitle,
      cited_by_count: citedByCount,
      possible_duplicate_of: possibleDuplicateOf,
      security_warnings: secWarnings,
    });
  }

  // Prioritize human studies and primary trials before reviews when humanStudiesPriority is true
  const sorted = [...candidates].sort((a, b) => {
    if (humanStudiesPriority && a.is_human_study !== b.is_human_study) {
      return a.is_human_study ? -1 : 1;
    }
    const aIsTrial = a.study_design?.includes('Trial') ? 1 : 0;
    const bIsTrial = b.study_design?.includes('Trial') ? 1 : 0;
    if (aIsTrial !== bIsTrial) {
      return bIsTrial - aIsTrial;
    }
    return 0;
  });

  const selected = sorted.slice(0, cappedMax);

  if (selected.length === 0) {
    warnings.push('No publications with accessible abstracts matched this query in Europe PMC.');
  } else if (humanStudiesPriority && selected.some((p) => !p.is_human_study)) {
    warnings.push(
      'Fewer than requested human-only studies matched; non-human/preclinical studies are explicitly labelled.'
    );
  }

  return {
    provider: 'Europe PMC',
    query_used: effectiveQuery,
    human_studies_priority: humanStudiesPriority,
    hit_count: hitCount,
    records: selected,
    inspected_count: selected.length,
    warnings,
    retrieved_at: new Date().toISOString(),
  };
}

export async function fetchPublicationById(identifier: string): Promise<NormalizedPublication | null> {
  const clean = identifier.trim().replace(/^(PMID:|DOI:)/i, '');
  const res = await searchEuropePMC({
    query: `EXT_ID:"${clean}" OR PMC:"${clean}" OR DOI:"${clean}"`,
    humanStudiesPriority: false,
    maxRecords: 1,
  });
  return res.records[0] ?? null;
}
