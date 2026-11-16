import { supabase } from "@/integrations/supabase/client";

export const MAX_LETTER_WORDS = 300;
export const MAX_LETTER_CHARS = 2500;
export const LETTER_RESPONSE_WINDOW_HOURS = 24;

export type BottleLetterStatus = "open" | "claimed" | "answered" | "archived";

export interface BottleLetter {
  id: string;
  seeker_id: string;
  listener_id: string | null;
  topic: string;
  language: string;
  letter_text: string;
  word_count: number;
  response_text: string | null;
  status: BottleLetterStatus;
  claimed_at: string | null;
  responded_at: string | null;
  expires_at: string;
  created_at: string;
  updated_at: string;
}

const LOCAL_STORAGE_KEY = "cac_bottle_letters_v1";

/**
 * Counts words in an unhurried letter cleanly.
 */
export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

/**
 * Computes human-readable time remaining in the 24-hour window.
 */
export function formatBottleCountdown(expiresAt: string): string {
  const diffMs = new Date(expiresAt).getTime() - Date.now();
  if (Number.isNaN(diffMs) || diffMs <= 0) return "Window closing";
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  if (hours >= 1) return `${hours}h ${mins}m left`;
  return `${Math.max(1, mins)}m left`;
}

function buildSeedLetters(): BottleLetter[] {
  const now = Date.now();
  const hoursFromNow = (h: number) => new Date(now + h * 3600 * 1000).toISOString();
  const hoursAgo = (h: number) => new Date(now - h * 3600 * 1000).toISOString();

  return [
    {
      id: "bottle-seed-loneliness",
      seeker_id: "seed-seeker-1",
      listener_id: null,
      topic: "Loneliness",
      language: "English",
      letter_text:
        "Moved to a new city three months ago and still eat dinner alone most nights. I do not necessarily want advice on how to network — I just wanted someone out there to know how quiet the apartment feels after 7pm.",
      word_count: 41,
      response_text: null,
      status: "open",
      claimed_at: null,
      responded_at: null,
      expires_at: hoursFromNow(21),
      created_at: hoursAgo(3),
      updated_at: hoursAgo(3),
    },
    {
      id: "bottle-seed-academic",
      seeker_id: "seed-seeker-2",
      listener_id: null,
      topic: "Academic Pressure",
      language: "Español",
      letter_text:
        "Siento que todos mis compañeros avanzan con la carrera menos yo. Hoy me quedé mirando el escritorio sin poder escribir una línea. No quiero que nadie me diga que organice mejor mi calendario; solo necesito respirar sin sentir culpa.",
      word_count: 39,
      response_text: null,
      status: "open",
      claimed_at: null,
      responded_at: null,
      expires_at: hoursFromNow(18),
      created_at: hoursAgo(6),
      updated_at: hoursAgo(6),
    },
  ];
}

function readLocalLetters(): BottleLetter[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) {
      const seeded = buildSeedLetters();
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as BottleLetter[]) : buildSeedLetters();
  } catch {
    return buildSeedLetters();
  }
}

function writeLocalLetters(letters: BottleLetter[]) {
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(letters));
  } catch {
    // ignore storage quota errors
  }
}

function makeUuidLike(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `bottle-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidUuid(id: string): boolean {
  return UUID_REGEX.test(id);
}

function isNetworkOrMissingTableError(error: unknown): boolean {
  if (error && typeof error === "object") {
    const errObj = error as { code?: string; message?: string };
    const code = errObj.code || "";
    const msg = errObj.message || "";
    // Explicit Postgres / PostgREST domain, constraint, or conflict errors must never fall back to local mock success
    if (
      code === "PGRST116" ||
      code === "23514" ||
      code === "23505" ||
      code === "42501"
    ) {
      return false;
    }
    if (
      code === "PGRST205" ||
      code === "42P01" ||
      /failed to fetch|network|fetch|offline|does not exist/i.test(msg)
    ) {
      return true;
    }
  }
  return typeof navigator !== "undefined" && navigator.onLine === false;
}

/**
 * Fetches bottle letters from Supabase with local sanctuary cache synchronization.
 */
export async function fetchBottleLetters(
  userId: string,
  role: "seeker" | "listener"
): Promise<{ letters: BottleLetter[]; source: "supabase" | "local" }> {
  const localLetters = readLocalLetters();

  try {
    let query = supabase
      .from("bottle_letters")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);

    if (role === "seeker") {
      query = query.eq("seeker_id", userId);
    } else {
      query = query.or(`status.eq.open,listener_id.eq.${userId}`);
    }

    const { data, error } = await query;
    if (!error && Array.isArray(data)) {
      const remoteRows = data as BottleLetter[];
      if (remoteRows.length > 0) {
        return { letters: remoteRows, source: "supabase" };
      }
      // Merge local items relevant to the user or open tide queue
      const filteredLocal =
        role === "seeker"
          ? localLetters.filter((l) => l.seeker_id === userId)
          : localLetters.filter((l) => l.status === "open" || l.listener_id === userId);
      return { letters: filteredLocal, source: "local" };
    }
  } catch {
    // fall through to local store
  }

  const filteredLocal =
    role === "seeker"
      ? localLetters.filter((l) => l.seeker_id === userId)
      : localLetters.filter((l) => l.status === "open" || l.listener_id === userId);

  return { letters: filteredLocal, source: "local" };
}

/**
 * Casts a new anonymous bottle letter (<= 300 words, 24-hour response window).
 */
export async function createBottleLetter(params: {
  seekerId: string;
  topic: string;
  language: string;
  letterText: string;
}): Promise<BottleLetter> {
  const cleaned = params.letterText.trim();
  const wordCount = countWords(cleaned);
  if (wordCount === 0) {
    throw new Error("Please write a few words before sealing your bottle.");
  }
  if (wordCount > MAX_LETTER_WORDS) {
    throw new Error(`Letters are limited to ${MAX_LETTER_WORDS} words (currently ${wordCount}).`);
  }
  if (cleaned.length > MAX_LETTER_CHARS) {
    throw new Error(
      `Letters must stay under ${MAX_LETTER_CHARS.toLocaleString()} characters (currently ${cleaned.length.toLocaleString()}).`
    );
  }

  const nowIso = new Date().toISOString();
  const expiresIso = new Date(
    Date.now() + LETTER_RESPONSE_WINDOW_HOURS * 3600 * 1000
  ).toISOString();

  const optimisticLetter: BottleLetter = {
    id: makeUuidLike(),
    seeker_id: params.seekerId,
    listener_id: null,
    topic: params.topic || "General",
    language: params.language || "English",
    letter_text: cleaned,
    word_count: wordCount,
    response_text: null,
    status: "open",
    claimed_at: null,
    responded_at: null,
    expires_at: expiresIso,
    created_at: nowIso,
    updated_at: nowIso,
  };

  try {
    const { data, error } = await supabase
      .from("bottle_letters")
      .insert({
        seeker_id: params.seekerId,
        topic: optimisticLetter.topic,
        language: optimisticLetter.language,
        letter_text: cleaned,
        word_count: wordCount,
        status: "open",
        expires_at: expiresIso,
      })
      .select()
      .single();

    if (!error && data && (data as BottleLetter).id) {
      const saved = data as BottleLetter;
      const existing = readLocalLetters();
      writeLocalLetters([saved, ...existing.filter((l) => l.id !== saved.id)]);
      return saved;
    }
    if (error && !isNetworkOrMissingTableError(error)) {
      throw new Error(error.message || "Could not seal letter.");
    }
  } catch (err) {
    if (!isNetworkOrMissingTableError(err)) {
      throw err instanceof Error ? err : new Error("Could not seal letter.");
    }
  }

  const existing = readLocalLetters();
  writeLocalLetters([optimisticLetter, ...existing]);
  return optimisticLetter;
}

/**
 * Claims an open letter for a certified listener to draft a deliberate response.
 */
export async function claimBottleLetter(
  letterId: string,
  listenerId: string
): Promise<BottleLetter | null> {
  const nowIso = new Date().toISOString();

  if (isValidUuid(letterId)) {
    try {
      const { data, error } = await supabase
        .from("bottle_letters")
        .update({
          listener_id: listenerId,
          status: "claimed",
          claimed_at: nowIso,
          updated_at: nowIso,
        })
        .eq("id", letterId)
        .eq("status", "open")
        .neq("seeker_id", listenerId)
        .select()
        .single();

      if (!error && data && (data as BottleLetter).id) {
        const updated = data as BottleLetter;
        const existing = readLocalLetters().map((l) => (l.id === letterId ? updated : l));
        writeLocalLetters(existing);
        return updated;
      }
      if (error && !isNetworkOrMissingTableError(error)) {
        throw new Error("This letter was already claimed or is no longer open.");
      }
    } catch (err) {
      if (!isNetworkOrMissingTableError(err)) {
        throw err instanceof Error ? err : new Error("Could not claim letter.");
      }
    }
  }

  const localList = readLocalLetters();
  const target = localList.find((l) => l.id === letterId);
  if (!target) return null;
  if (target.seeker_id === listenerId) {
    throw new Error("You cannot claim your own bottle letter.");
  }
  if (target.status === "answered") {
    throw new Error("This letter has already received its compassionate response.");
  }
  if (target.status === "claimed" && target.listener_id && target.listener_id !== listenerId) {
    throw new Error("Another certified Listener is already drafting a response to this letter.");
  }

  let found: BottleLetter | null = null;
  const next = localList.map((l) => {
    if (l.id === letterId) {
      found = {
        ...l,
        listener_id: listenerId,
        status: "claimed",
        claimed_at: nowIso,
        updated_at: nowIso,
      };
      return found;
    }
    return l;
  });
  writeLocalLetters(next);
  return found;
}

/**
 * Submits a listener's unhurried compassionate reply and closes the letter thread cleanly.
 */
export async function answerBottleLetter(params: {
  letterId: string;
  listenerId: string;
  responseText: string;
}): Promise<BottleLetter | null> {
  const cleaned = params.responseText.trim();
  if (!cleaned) {
    throw new Error("Please write a warm, attentive response before sending.");
  }
  if (cleaned.length > 4000) {
    throw new Error("Please keep your response under 4,000 characters.");
  }
  const existingLocal = readLocalLetters().find((l) => l.id === params.letterId);
  if (existingLocal?.status === "answered") {
    throw new Error("This letter has already received its compassionate response.");
  }
  if (existingLocal?.seeker_id === params.listenerId) {
    throw new Error("You cannot reply to your own bottle letter.");
  }
  if (
    existingLocal?.status === "claimed" &&
    existingLocal.listener_id &&
    existingLocal.listener_id !== params.listenerId
  ) {
    throw new Error("Another certified Listener is already drafting a response to this letter.");
  }

  const nowIso = new Date().toISOString();

  if (isValidUuid(params.letterId)) {
    try {
      const { data, error } = await supabase
        .from("bottle_letters")
        .update({
          listener_id: params.listenerId,
          response_text: cleaned,
          status: "answered",
          responded_at: nowIso,
          updated_at: nowIso,
        })
        .eq("id", params.letterId)
        .neq("seeker_id", params.listenerId)
        .or(`status.eq.open,and(status.eq.claimed,listener_id.eq.${params.listenerId})`)
        .select()
        .single();

      if (!error && data && (data as BottleLetter).id) {
        const updated = data as BottleLetter;
        const existing = readLocalLetters().map((l) =>
          l.id === params.letterId ? updated : l
        );
        writeLocalLetters(existing);
        return updated;
      }
      if (error && !isNetworkOrMissingTableError(error)) {
        throw new Error(
          "This letter has already been claimed or answered by another Listener."
        );
      }
    } catch (err) {
      if (!isNetworkOrMissingTableError(err)) {
        throw err instanceof Error ? err : new Error("Failed to send response.");
      }
    }
  }

  let found: BottleLetter | null = null;
  const next = readLocalLetters().map((l) => {
    if (l.id === params.letterId) {
      found = {
        ...l,
        listener_id: params.listenerId,
        response_text: cleaned,
        status: "answered",
        responded_at: nowIso,
        updated_at: nowIso,
      };
      return found;
    }
    return l;
  });
  writeLocalLetters(next);
  return found;
}
