export const MAX_NORMALIZE_LENGTH = 500;
export const MAX_SNIPPET_LENGTH = 32;
export const MAX_REASON_TOKEN_LENGTH = 24;

const UNICODE_LETTER = new RegExp("\\p{L}", "u");
const PURE_DIGITS = new RegExp("^\\p{N}+$", "u");
const COMBINING_MARKS = new RegExp("\\p{M}+", "gu");
const INTERNAL_APOSTROPHE = new RegExp(
  "(?<=[\\p{L}\\p{N}])['’](?=[\\p{L}\\p{N}])",
  "gu"
);
const TRAILING_REF_TAG = new RegExp("(?:\\s*#\\d+)+\\s*$", "u");
const NON_ALNUM_RUN = new RegExp("[^\\p{L}\\p{N}]+", "gu");
const ASCII_LOWER_WORD = /^[a-z]+$/;
const CONTROL_CHARS = /[\u0000-\u001f\u007f-\u009f]+/g;

const STOPLIST: ReadonlySet<string> = new Set([
  "the",
  "and",
  "for",
  "at",
  "to",
  "with",
  "from",
  "of",
  "in",
  "on",
  "my",
  "an",
  "by",
  "or",
  "as",
  "is",
  "it",
  "be",
  "this",
  "that",
]);

/** Common -ie nouns where stripping only trailing "s" preserves readable singulars (VN-3). */
const IE_PLURAL_EXCEPTIONS: ReadonlySet<string> = new Set([
  "movies",
  "cookies",
  "smoothies",
  "brownies",
  "veggies",
  "hoodies",
  "beanies",
  "pies",
  "calories",
  "series",
]);

const EMPTY_PHRASE_SET: ReadonlySet<string> = new Set();

export interface NormalizedDescription {
  readonly phraseKey: string;
  readonly tokens: ReadonlySet<string>;
  readonly displayByToken: ReadonlyMap<string, string>;
}

export function sanitizeDisplayText(raw: string, maxLength: number): string {
  const cleaned = raw
    .replace(CONTROL_CHARS, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (cleaned.length <= maxLength) {
    return cleaned;
  }
  return cleaned.slice(0, maxLength).trimEnd();
}

export function normalizeWordToken(rawWord: string): string {
  if (!ASCII_LOWER_WORD.test(rawWord)) {
    return rawWord;
  }

  const len = rawWord.length;

  if (IE_PLURAL_EXCEPTIONS.has(rawWord)) {
    return rawWord === "series" ? rawWord : rawWord.slice(0, -1);
  }

  if (len >= 5 && rawWord.endsWith("ies")) {
    return `${rawWord.slice(0, -3)}y`;
  }

  if (
    len >= 5 &&
    (rawWord.endsWith("ches") ||
      rawWord.endsWith("shes") ||
      rawWord.endsWith("xes") ||
      rawWord.endsWith("zes"))
  ) {
    return rawWord.slice(0, -2);
  }

  if (
    len >= 4 &&
    rawWord.endsWith("s") &&
    !rawWord.endsWith("ss") &&
    !rawWord.endsWith("us") &&
    !rawWord.endsWith("is")
  ) {
    return rawWord.slice(0, -1);
  }

  return rawWord;
}

function preprocessBase(raw: string): string {
  return raw
    .slice(0, MAX_NORMALIZE_LENGTH)
    .normalize("NFKD")
    .replace(COMBINING_MARKS, "")
    .toLowerCase()
    // Contract internal apostrophes iteratively so sequences like "o'reilly's" normalize cleanly
    .replace(INTERNAL_APOSTROPHE, "")
    // Strip explicit trailing reference tags such as "#412"
    .replace(TRAILING_REF_TAG, "");
}

function extractRawTokens(preprocessed: string): string[] {
  const spaced = preprocessed.replace(NON_ALNUM_RUN, " ").trim();
  if (spaced.length === 0) {
    return [];
  }
  return spaced.split(/\s+/);
}

function buildPhraseKey(rawTokens: readonly string[]): string {
  if (rawTokens.length === 0) {
    return "";
  }

  let end = rawTokens.length;
  while (end > 1 && PURE_DIGITS.test(rawTokens[end - 1])) {
    let hasEarlierLetter = false;
    for (let i = 0; i < end - 1; i += 1) {
      if (UNICODE_LETTER.test(rawTokens[i])) {
        hasEarlierLetter = true;
        break;
      }
    }
    if (!hasEarlierLetter) {
      break;
    }
    end -= 1;
  }

  const candidate = rawTokens.slice(0, end).join(" ");
  if (candidate.length < 2 || !UNICODE_LETTER.test(candidate)) {
    return "";
  }
  return candidate;
}

/**
 * Normalizes a single-word or 2-word prior lexicon term through the exact same
 * word pipeline used during training and inference (VN-3).
 */
export function normalizePriorTerm(rawTerm: string): string {
  const rawTokens = extractRawTokens(preprocessBase(rawTerm));
  const normalizedWords: string[] = [];

  for (const token of rawTokens) {
    if (token.length < 2 || PURE_DIGITS.test(token) || STOPLIST.has(token)) {
      continue;
    }
    normalizedWords.push(normalizeWordToken(token));
  }

  if (normalizedWords.length === 0) {
    return "";
  }
  if (normalizedWords.length === 1) {
    return normalizedWords[0];
  }
  return `${normalizedWords[0]}_${normalizedWords[1]}`;
}

export function normalizeDescription(
  raw: string,
  curatedPhrases: ReadonlySet<string> = EMPTY_PHRASE_SET
): NormalizedDescription {
  if (typeof raw !== "string" || raw.trim().length === 0) {
    return {
      phraseKey: "",
      tokens: new Set<string>(),
      displayByToken: new Map<string, string>(),
    };
  }

  const preprocessed = preprocessBase(raw);
  const rawTokens = extractRawTokens(preprocessed);
  const phraseKey = buildPhraseKey(rawTokens);

  const tokens = new Set<string>();
  const displayByToken = new Map<string, string>();
  const normalizedSequence: Array<{ normalized: string; surface: string }> = [];

  for (const rawToken of rawTokens) {
    if (rawToken.length < 2 || PURE_DIGITS.test(rawToken) || STOPLIST.has(rawToken)) {
      continue;
    }
    const normalized = normalizeWordToken(rawToken);
    normalizedSequence.push({ normalized, surface: rawToken });

    if (!tokens.has(normalized)) {
      tokens.add(normalized);
      const displayLabel = sanitizeDisplayText(
        normalized.replace(/_/g, " "),
        MAX_REASON_TOKEN_LENGTH
      );
      if (displayLabel.length > 0) {
        displayByToken.set(normalized, displayLabel);
      }
    }
  }

  if (curatedPhrases.size > 0 && normalizedSequence.length >= 2) {
    for (let i = 0; i < normalizedSequence.length - 1; i += 1) {
      const pairKey = `${normalizedSequence[i].normalized}_${normalizedSequence[i + 1].normalized}`;
      if (curatedPhrases.has(pairKey) && !tokens.has(pairKey)) {
        tokens.add(pairKey);
        const surfacePhrase = sanitizeDisplayText(
          `${normalizedSequence[i].surface} ${normalizedSequence[i + 1].surface}`,
          MAX_REASON_TOKEN_LENGTH
        );
        displayByToken.set(
          pairKey,
          surfacePhrase.length > 0
            ? surfacePhrase
            : sanitizeDisplayText(pairKey.replace(/_/g, " "), MAX_REASON_TOKEN_LENGTH)
        );
      }
    }
  }

  return {
    phraseKey,
    tokens,
    displayByToken,
  };
}
