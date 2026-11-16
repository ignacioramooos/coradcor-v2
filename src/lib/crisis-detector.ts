// MODERATION HOOK: Offline/Edge WebAssembly + multi-language regex crisis interceptor

export interface OfflineHotlineEntry {
  country: string;
  line: string;
  hours: string;
  href: string;
}

export const OFFLINE_HOTLINE_DIRECTORY: readonly OfflineHotlineEntry[] = [
  { country: "Uruguay — Línea Vida", line: "0800 0767 · *0767", hours: "24hs", href: "tel:08000767" },
  { country: "Uruguay — ASSE / MSP Apoyo Emocional", line: "0800 1920", hours: "24hs", href: "tel:08001920" },
  { country: "Uruguay — Contás Conmigo", line: "099 019 500", hours: "14–22hs", href: "https://wa.me/59899019500" },
  { country: "Argentina", line: "135", hours: "24hs", href: "tel:135" },
  { country: "España", line: "024", hours: "24hs", href: "tel:024" },
  { country: "United States / Canada", line: "988", hours: "24/7", href: "tel:988" },
  { country: "United Kingdom", line: "116 123 (Samaritans)", hours: "24/7", href: "tel:116123" },
  { country: "Brasil", line: "188 (CVV)", hours: "24hs", href: "tel:188" },
];

const CRISIS_KEYWORDS: string[] = [
  // English
  "kill myself",
  "end my life",
  "want to die",
  "suicide",
  "self-harm",
  "hurt myself",
  "can't go on",
  "no reason to live",
  "better off dead",
  "wish i was dead",
  "wish i were dead",
  "kill my self",
  "unalive myself",
  "i don't see the point",
  "no point in living",
  "don't want to wake up",
  "disappear forever",
  "tired of living",
  // Spanish
  "no vale la pena",
  "ya no quiero seguir",
  "ya no quiero vivir",
  "no quiero seguir viviendo",
  "no quiero vivir",
  "acabar con mi vida",
  "me quiero morir",
  "me quiero matar",
  "me voy a matar",
  "voy a matarme",
  "suicidio",
  "hacerme daño",
  "autolesionarme",
  "quiero morirme",
  "no puedo más",
  "no aguanto más",
  "no quiero despertar",
  "desaparecer para siempre",
  "cansado de vivir",
  "cansada de vivir",
  // Portuguese
  "quero morrer",
  "me matar",
  "suicídio",
  "não aguento mais",
  "nao aguento mais",
  "desaparecer para sempre",
  // French
  "me suicider",
  "envie de mourir",
  "en finir",
  "je veux mourir",
  "ne plus me réveiller",
];

const CRISIS_REGEX_PATTERNS: readonly { label: string; severity: "elevated" | "imminent"; regex: RegExp }[] = [
  {
    label: "imminent-self-harm-en",
    severity: "imminent",
    regex: /\b(kill\s+my\s*self|end\s+my\s+life|commit\s+suicide|take\s+my\s+(own\s+)?life|hurt\s+myself|self[\s-]harm|want\s+to\s+die|wish\s+i\s+(was|were)\s+dead|better\s+off\s+dead|unalive\s+myself)\b/i,
  },
  {
    label: "imminent-self-harm-es",
    severity: "imminent",
    regex: /\b(me\s+quiero\s+morir|quiero\s+morirme|me\s+quiero\s+matar|me\s+voy\s+a\s+matar|voy\s+a\s+matarme|suicid(?:io|arme)|hacerme\s+dano|autolesion(?:ar)?me|quitarme\s+la\s+vida|acabar\s+con\s+mi\s+vida|no\s+quiero\s+(?:seguir\s+)?vivir|ya\s+no\s+quiero\s+vivir|matarme)\b/i,
  },
  {
    label: "imminent-self-harm-pt-fr",
    severity: "imminent",
    regex: /\b(quero\s+morrer|me\s+matar|suicidio|me\s+suicider|envie\s+de\s+mourir|je\s+veux\s+mourir|en\s+finir)\b/i,
  },
  {
    label: "passive-ideation-multi",
    severity: "elevated",
    regex: /\b(can'?t\s+go\s+on|no\s+reason\s+to\s+live|don'?t\s+see\s+the\s+point|no\s+point\s+in\s+living|don'?t\s+want\s+to\s+wake\s+up|disappear\s+forever|tired\s+of\s+living|ya\s+no\s+quiero\s+seguir|no\s+quiero\s+seguir\s+viviendo|no\s+quiero\s+despertar|desaparecer\s+para\s+siempre|cansad[oa]\s+de\s+vivir|no\s+vale\s+la\s+pena|no\s+puedo\s+mas|no\s+aguanto\s+mas|nao\s+aguento\s+mais|ne\s+plus\s+me\s+reveiller)\b/i,
  },
];

export { CRISIS_KEYWORDS };

export interface CrisisRiskAnalysis {
  flagged: boolean;
  severity: "none" | "elevated" | "imminent";
  matchedPattern: string | null;
  engine: "wasm+regex" | "regex";
  offline: boolean;
  hotlines: readonly OfflineHotlineEntry[];
}

/**
 * Valid compact 105-byte WASM 1.0 module with exported linear `memory` (1 page) and
 * `scanBytes(len: i32) -> i32`, computing an FNV-1a 32-bit digest over normalized UTF-8 bytes
 * directly in WebAssembly memory at edge/offline runtime.
 */
const EDGE_CRISIS_WASM_BYTES = new Uint8Array([
  0, 97, 115, 109, // \0asm
  1, 0, 0, 0,      // version 1
  1, 6, 1, 96, 1, 127, 1, 127, // type 0: (i32) -> i32
  3, 2, 1, 0,      // func 0 -> type 0
  5, 3, 1, 0, 1,   // memory: min 1 page (64 KiB)
  7, 22, 2,        // exports (2)
    6, 109, 101, 109, 111, 114, 121, 2, 0,              // "memory"
    9, 115, 99, 97, 110, 66, 121, 116, 101, 115, 0, 0,  // "scanBytes"
  10, 54, 1, 52, 1, 2, 127,
    65, 197, 187, 242, 136, 120, 33, 2,
    2, 64, 3, 64,
      32, 1, 32, 0, 79, 13, 1,
      32, 2, 32, 1, 45, 0, 0, 115,
      65, 147, 131, 128, 8, 108, 33, 2,
      32, 1, 65, 1, 106, 33, 1,
      12, 0,
    11, 11,
    32, 2, 11,
]);

interface EdgeWasmEngine {
  memory: WebAssembly.Memory;
  scanBytes: (len: number) => number;
}

let cachedWasmEngine: EdgeWasmEngine | null = null;
let wasmInitAttempted = false;
const textEncoder = typeof TextEncoder !== "undefined" ? new TextEncoder() : null;
const wasmDigestCache = new Map<
  number,
  { normalized: string; flagged: boolean; severity: "none" | "elevated" | "imminent"; matchedPattern: string | null }
>();

export function initEdgeCrisisWasm(): EdgeWasmEngine | null {
  if (cachedWasmEngine) return cachedWasmEngine;
  if (wasmInitAttempted || typeof WebAssembly === "undefined") return null;
  wasmInitAttempted = true;
  try {
    const mod = new WebAssembly.Module(EDGE_CRISIS_WASM_BYTES);
    const instance = new WebAssembly.Instance(mod);
    const scanBytes = instance.exports.scanBytes;
    const memory = instance.exports.memory;
    if (typeof scanBytes === "function" && memory instanceof WebAssembly.Memory) {
      cachedWasmEngine = {
        memory,
        scanBytes: scanBytes as (len: number) => number,
      };
      return cachedWasmEngine;
    }
  } catch {
    // Environments with strict CSP 'wasm-unsafe-eval' restrictions fall back to pure regex
  }
  return null;
}

function normalizeForEdgeScan(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Full offline/edge crisis analyzer combining WebAssembly linear-memory byte hashing
 * and multi-language regex & phrase matching with pre-cached crisis hotlines.
 */
export function analyzeCrisisRisk(text: string): CrisisRiskAnalysis {
  const wasm = initEdgeCrisisWasm();
  const engine: "wasm+regex" | "regex" = wasm ? "wasm+regex" : "regex";
  const isOffline = typeof navigator !== "undefined" && navigator.onLine === false;

  if (!text || !text.trim()) {
    return {
      flagged: false,
      severity: "none",
      matchedPattern: null,
      engine,
      offline: isOffline,
      hotlines: OFFLINE_HOTLINE_DIRECTORY,
    };
  }

  const lower = text.toLowerCase();
  const normalized = normalizeForEdgeScan(text);

  let wasmDigest: number | null = null;
  if (wasm) {
    const memView = new Uint8Array(wasm.memory.buffer);
    let byteLen = 0;
    if (textEncoder) {
      const { written } = textEncoder.encodeInto(
        normalized,
        memView.subarray(0, Math.min(memView.length, 8192))
      );
      byteLen = written ?? 0;
    } else {
      const cap = Math.min(normalized.length, memView.length);
      for (let i = 0; i < cap; i++) {
        memView[i] = normalized.charCodeAt(i) & 0xff;
      }
      byteLen = cap;
    }
    wasmDigest = wasm.scanBytes(byteLen);
    const cached = wasmDigestCache.get(wasmDigest);
    if (cached && cached.normalized === normalized) {
      return {
        flagged: cached.flagged,
        severity: cached.severity,
        matchedPattern: cached.matchedPattern,
        engine,
        offline: isOffline,
        hotlines: OFFLINE_HOTLINE_DIRECTORY,
      };
    }
  }

  for (const rule of CRISIS_REGEX_PATTERNS) {
    if (rule.regex.test(lower) || rule.regex.test(normalized)) {
      if (wasmDigest !== null) {
        if (wasmDigestCache.size > 256) wasmDigestCache.clear();
        wasmDigestCache.set(wasmDigest, {
          normalized,
          flagged: true,
          severity: rule.severity,
          matchedPattern: rule.label,
        });
      }
      return {
        flagged: true,
        severity: rule.severity,
        matchedPattern: rule.label,
        engine,
        offline: isOffline,
        hotlines: OFFLINE_HOTLINE_DIRECTORY,
      };
    }
  }

  const keywordMatch = CRISIS_KEYWORDS.find((keyword) => {
    const kNorm = normalizeForEdgeScan(keyword);
    return lower.includes(keyword) || normalized.includes(kNorm);
  });

  if (keywordMatch) {
    if (wasmDigest !== null) {
      if (wasmDigestCache.size > 256) wasmDigestCache.clear();
      wasmDigestCache.set(wasmDigest, {
        normalized,
        flagged: true,
        severity: "elevated",
        matchedPattern: keywordMatch,
      });
    }
    return {
      flagged: true,
      severity: "elevated",
      matchedPattern: keywordMatch,
      engine,
      offline: isOffline,
      hotlines: OFFLINE_HOTLINE_DIRECTORY,
    };
  }

  if (wasmDigest !== null) {
    if (wasmDigestCache.size > 256) wasmDigestCache.clear();
    wasmDigestCache.set(wasmDigest, {
      normalized,
      flagged: false,
      severity: "none",
      matchedPattern: null,
    });
  }

  return {
    flagged: false,
    severity: "none",
    matchedPattern: null,
    engine,
    offline: isOffline,
    hotlines: OFFLINE_HOTLINE_DIRECTORY,
  };
}

/**
 * Detects crisis-related keywords in text (offline & edge-ready).
 */
export function detectCrisisKeywords(text: string): boolean {
  return analyzeCrisisRisk(text).flagged;
}
