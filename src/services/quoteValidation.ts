export type QuoteAttributionMode = 'display_name' | 'anonymous';
export type QuoteReportReason = 'spam' | 'inappropriate' | 'pii' | 'off_topic';

export const QUOTE_MIN_LEN = 6;
export const QUOTE_MAX_LEN = 140;
export const AUTHOR_MIN_LEN = 2;
export const AUTHOR_MAX_LEN = 24;
export const REPORT_DETAILS_MAX_LEN = 120;
export const ANONYMOUS_AUTHOR_NAME = 'Anonymous Baker';
export const QUOTE_COOLDOWN_SECONDS = 60;
export const QUOTE_DAILY_LIMIT = 5;

export const REPORT_REASON_OPTIONS: ReadonlyArray<{
  id: QuoteReportReason;
  label: string;
}> = [
  {id: 'spam', label: 'Spam or duplicate'},
  {id: 'inappropriate', label: 'Inappropriate or offensive'},
  {id: 'pii', label: 'Contains personal info'},
  {id: 'off_topic', label: 'Off-topic or broken'},
];

const UNSAFE_MARKUP_RE = /[<>]/;
const LINK_OR_SCHEME_RE = /(https?:\/\/|www\.|javascript:|data:)/i;
const PUBLIC_AUTHOR_RE = /^[a-zA-Z0-9 _\-'.!]+$/;

const BLOCKED_WORDS: ReadonlyArray<string> = [
  'fuck',
  'fucker',
  'fucking',
  'shit',
  'bullshit',
  'bitch',
  'bitches',
  'asshole',
  'bastard',
  'cunt',
  'dick',
  'dickhead',
  'pussy',
  'slut',
  'whore',
  'faggot',
  'fag',
  'nigger',
  'nigga',
  'retard',
  'retarded',
  'chink',
  'spic',
  'kike',
  'tranny',
  'rape',
  'rapist',
  'nazi',
  'hitler',
  'kys',
  'kill yourself',
  'cock',
  'porn',
  'pornhub',
  'onlyfans',
];

const LEET_MAP: Record<string, string> = {
  '0': 'o',
  '1': 'i',
  '3': 'e',
  '4': 'a',
  '5': 's',
  '7': 't',
  '@': 'a',
  $: 's',
  '!': 'i',
};

function normalizeForProfanityCheck(raw: string): string {
  const lowered = raw
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  let mapped = '';
  for (let i = 0; i < lowered.length; i++) {
    const ch = lowered[i];
    mapped += LEET_MAP[ch] ?? ch;
  }
  return mapped
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/(.)\1{2,}/g, '$1$1')
    .replace(/\s+/g, ' ')
    .trim();
}

const OBFUSCATED_PATTERNS: ReadonlyArray<RegExp> = [
  /\bf[*@#!$u0-9]ck(?:er|ing|ed|s)?\b/i,
  /\bs[h#][*!i1]t(?:ty|ting|s)?\b/i,
  /\bb[*!i1]tch(?:es|ing|y)?\b/i,
  /\ba[$s5]{2}h[o0]le(?:s)?\b/i,
];

export function containsProfanity(raw: string): boolean {
  for (const pattern of OBFUSCATED_PATTERNS) {
    if (pattern.test(raw)) return true;
  }
  const cleaned = normalizeForProfanityCheck(raw);
  if (!cleaned) return false;
  const padded = ` ${cleaned} `;
  for (const term of BLOCKED_WORDS) {
    if (term.includes(' ')) {
      if (padded.includes(` ${term} `)) return true;
    } else {
      const re = new RegExp(`\\b${term}\\b`, 'i');
      if (re.test(cleaned)) return true;
    }
  }
  return false;
}

export function normalizeQuoteText(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}

export function normalizeQuoteForHash(raw: string): string {
  return raw
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Pure-TS SHA-256 fallback so hashing works identically in any JS runtime.
function sha256FallbackHex(message: string): string {
  const bytes = new TextEncoder().encode(message);
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1,
    0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
    0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
    0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
    0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
    0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
    0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
    0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
    0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);
  const H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c,
    0x1f83d9ab, 0x5be0cd19,
  ]);
  const bitLen = bytes.length * 8;
  const totalLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const buf = new Uint8Array(totalLen);
  buf.set(bytes);
  buf[bytes.length] = 0x80;
  const view = new DataView(buf.buffer);
  view.setUint32(totalLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(totalLen - 4, bitLen >>> 0, false);

  const W = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < totalLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      W[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3);
      const s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10);
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + W[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }
    H[0] = (H[0] + a) >>> 0;
    H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0;
    H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0;
    H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0;
    H[7] = (H[7] + h) >>> 0;
  }

  return Array.from(H)
    .map((v) => v.toString(16).padStart(8, '0'))
    .join('');
}

export async function hashNormalizedQuote(raw: string): Promise<string> {
  const normalized = normalizeQuoteForHash(raw);
  if (
    typeof globalThis.crypto !== 'undefined' &&
    typeof globalThis.crypto.subtle !== 'undefined'
  ) {
    try {
      const encoded = new TextEncoder().encode(normalized);
      const digest = await globalThis.crypto.subtle.digest('SHA-256', encoded);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      return sha256FallbackHex(normalized);
    }
  }
  return sha256FallbackHex(normalized);
}

export function sanitizeDisplayNameSuggestion(raw: string | null | undefined): string {
  if (!raw) return 'Head Baker';
  const cleaned = raw
    .replace(/[^a-zA-Z0-9 _\-'.!]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, AUTHOR_MAX_LEN);
  if (cleaned.length < AUTHOR_MIN_LEN || containsProfanity(cleaned)) {
    return 'Head Baker';
  }
  return cleaned;
}

export interface ValidatedQuotePayload {
  text: string;
  attributionMode: QuoteAttributionMode;
  publicAuthorName: string;
}

export type QuoteValidationResult =
  | {ok: true; data: ValidatedQuotePayload}
  | {ok: false; error: string};

export function validateQuoteSubmission(
  rawText: string,
  attributionMode: QuoteAttributionMode,
  rawDisplayName: string,
): QuoteValidationResult {
  const text = normalizeQuoteText(rawText);
  if (text.length < QUOTE_MIN_LEN) {
    return {
      ok: false,
      error: `Quotes must be at least ${QUOTE_MIN_LEN} characters long.`,
    };
  }
  if (text.length > QUOTE_MAX_LEN) {
    return {
      ok: false,
      error: `Keep quotes under ${QUOTE_MAX_LEN} characters.`,
    };
  }
  if (UNSAFE_MARKUP_RE.test(text)) {
    return {
      ok: false,
      error: 'Angle brackets (< or >) are not allowed in quotes.',
    };
  }
  if (LINK_OR_SCHEME_RE.test(text)) {
    return {
      ok: false,
      error: 'Links and URLs are not allowed on the quote board.',
    };
  }
  if (containsProfanity(text)) {
    return {
      ok: false,
      error: 'Please keep quotes funny and free of profanity or slurs.',
    };
  }
  if (normalizeQuoteForHash(text).length < 4) {
    return {
      ok: false,
      error: 'Please include actual words in your quote.',
    };
  }

  let publicAuthorName = ANONYMOUS_AUTHOR_NAME;
  if (attributionMode === 'display_name') {
    const cleanedName = normalizeQuoteText(rawDisplayName);
    if (cleanedName.length < AUTHOR_MIN_LEN || cleanedName.length > AUTHOR_MAX_LEN) {
      return {
        ok: false,
        error: `Display name must be ${AUTHOR_MIN_LEN}–${AUTHOR_MAX_LEN} characters.`,
      };
    }
    if (!PUBLIC_AUTHOR_RE.test(cleanedName)) {
      return {
        ok: false,
        error: "Display name can only use letters, numbers, spaces, and _ - ' . !",
      };
    }
    if (containsProfanity(cleanedName)) {
      return {
        ok: false,
        error: 'Please choose a clean public display name.',
      };
    }
    publicAuthorName = cleanedName;
  }

  return {
    ok: true,
    data: {
      text,
      attributionMode,
      publicAuthorName,
    },
  };
}

export function validateReportDetails(raw?: string): {
  ok: boolean;
  details?: string;
  error?: string;
} {
  if (!raw) return {ok: true};
  const trimmed = normalizeQuoteText(raw);
  if (!trimmed) return {ok: true};
  if (trimmed.length > REPORT_DETAILS_MAX_LEN) {
    return {
      ok: false,
      error: `Note must be under ${REPORT_DETAILS_MAX_LEN} characters.`,
    };
  }
  if (UNSAFE_MARKUP_RE.test(trimmed)) {
    return {ok: false, error: 'Angle brackets are not allowed.'};
  }
  return {ok: true, details: trimmed};
}
