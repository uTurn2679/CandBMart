// Bangla & English Phonetic + Fuzzy Matching Utilities

export interface SynonymDictionary {
  keywords: string[];
  canonical: string;
  bangla: string;
  categorySlug?: string;
  related: string[];
}

export const PRODUCT_SYNONYMS: SynonymDictionary[] = [
  {
    canonical: "curtain",
    bangla: "পর্দা",
    categorySlug: "porda",
    keywords: [
      "curtain", "curtains", "curten", "cortain", "curtin", "carten",
      "porda", "pordha", "parda", "pardha", "pordaa", "porrda",
      "পর্দা", "পর্ধা", "জানালা পর্দা", "দরজা পর্দা"
    ],
    related: ["পর্দা", "curtain", "দরজা", "জানালা", "porda", "parda"]
  },
  {
    canonical: "bedsheet",
    bangla: "বেডশিট",
    categorySlug: "bedding",
    keywords: [
      "bedsheet", "bedsheets", "bed sheet", "bed cover", "bedcover", "badheet", "bedshit", "bedsit", "chador", "chadur",
      "বেডশিট", "বেড শীট", "বেড কাভার", "চাদর", "বিছানার চাদর"
    ],
    related: ["বেডশিট", "bedsheet", "bed sheet", "chador", "চাদর", "bed cover"]
  },
  {
    canonical: "mosquito net",
    bangla: "মশারি",
    categorySlug: "moshari",
    keywords: [
      "moshari", "mosari", "moshary", "mosary", "mosquito", "net", "moskitonet", "moskito", "magic net", "folding moshari",
      "মশারি", "মোশারি", "মশারী"
    ],
    related: ["মশারি", "mosquito net", "moshari", "mosari", "net"]
  },
  {
    canonical: "swing",
    bangla: "দোলনা",
    categorySlug: "dolna",
    keywords: [
      "dolna", "dholna", "dolona", "swing", "swings", "hammock", "jhula", "jula", "dolnah",
      "দোলনা", "ঝুলা", "দোলনা সুইং"
    ],
    related: ["দোলনা", "swing", "hammock", "dolna", "ঝুলা"]
  },
  {
    canonical: "flower",
    bangla: "ফুল",
    keywords: [
      "flower", "ful", "fool", "golap", "rose", "cross", "ekful",
      "ফুল", "গোলাপ", "একফুল", "ক্রস"
    ],
    related: ["ফুল", "flower", "গোলাপ", "rose", "cross", "ekful"]
  },
  {
    canonical: "gold",
    bangla: "স্বর্ন",
    keywords: [
      "sorno", "shorno", "sworno", "suta", "shuta", "sota", "gold", "golden",
      "স্বর্ন", "স্বর্ণ", "সূতা", "সুতা"
    ],
    related: ["স্বর্ন", "স্বর্ণ", "সূতা", "sorno", "suta", "sota"]
  },
  {
    canonical: "red",
    bangla: "লাল",
    keywords: ["red", "lal", "laal", "লাল"],
    related: ["লাল", "red", "lal"]
  },
  {
    canonical: "blue",
    bangla: "নীল",
    keywords: ["blue", "nil", "neel", "নীল"],
    related: ["নীল", "blue", "nil"]
  },
  {
    canonical: "green",
    bangla: "সবুজ",
    keywords: ["green", "sobuj", "সবুজ"],
    related: ["সবুজ", "green", "sobuj"]
  },
  {
    canonical: "white",
    bangla: "সাদা",
    keywords: ["white", "sada", "shada", "সাদা"],
    related: ["সাদা", "white", "sada"]
  }
];

// Levenshtein distance algorithm for typo tolerance
export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const m = a.length;
  const n = b.length;
  const dp: number[][] = [];

  for (let i = 0; i <= m; i++) dp[i] = [i];
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,      // deletion
        dp[i][j - 1] + 1,      // insertion
        dp[i - 1][j - 1] + cost // substitution
      );
    }
  }

  return dp[m][n];
}

// Find matched synonyms or typo-corrected terms
export function getSmartSearchExpansions(rawQuery: string): {
  expandedTerms: string[];
  suggestedCorrection?: string;
  matchedCategorySlug?: string;
} {
  const clean = rawQuery.trim().toLowerCase();
  if (!clean) {
    return { expandedTerms: [] };
  }

  const termsSet = new Set<string>();
  termsSet.add(clean);

  // Split multi-word query
  const queryTokens = clean.split(/\s+/).filter(Boolean);
  queryTokens.forEach(t => termsSet.add(t));

  let suggestedCorrection: string | undefined;
  let matchedCategorySlug: string | undefined;

  for (const dict of PRODUCT_SYNONYMS) {
    // Direct check
    for (const kw of dict.keywords) {
      const kwLower = kw.toLowerCase();
      if (clean === kwLower) {
        dict.related.forEach(r => termsSet.add(r));
        if (dict.categorySlug && !matchedCategorySlug) {
          matchedCategorySlug = dict.categorySlug;
        }
        break;
      }
      if (clean.includes(kwLower) || kwLower.includes(clean)) {
        dict.related.forEach(r => termsSet.add(r));
        if (dict.categorySlug && !matchedCategorySlug) {
          matchedCategorySlug = dict.categorySlug;
        }
      }
    }

    // Fuzzy check per token for typos
    for (const token of queryTokens) {
      if (token.length < 3) continue;
      for (const kw of dict.keywords) {
        const kwLower = kw.toLowerCase();
        if (token === kwLower) continue;

        const maxDistance = kwLower.length > 5 ? 2 : 1;
        const dist = levenshteinDistance(token, kwLower);
        if (dist <= maxDistance) {
          if (!suggestedCorrection) {
            suggestedCorrection = `${dict.bangla} (${dict.canonical})`;
          }
          dict.related.forEach(r => termsSet.add(r));
          if (dict.categorySlug && !matchedCategorySlug) {
            matchedCategorySlug = dict.categorySlug;
          }
          break;
        }
      }
    }
  }

  return {
    expandedTerms: Array.from(termsSet),
    suggestedCorrection,
    matchedCategorySlug
  };
}
