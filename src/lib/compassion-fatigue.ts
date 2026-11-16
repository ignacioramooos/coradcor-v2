export interface CompassionFatigueState {
  consecutiveHeavyChats: number;
  lastDecompressionAt: string | null;
  lastHeavyChatAt: string | null;
  carePodRsvps: string[];
}

export interface CarePodSession {
  id: string;
  title: string;
  facilitator: string;
  schedule: string;
  focus: string;
  capacityLabel: string;
}

export const LISTENER_CARE_PODS: readonly CarePodSession[] = [
  {
    id: "pod-holding-space",
    title: "Holding Space Without Carrying the Weight",
    facilitator: "Tier 3 Peer Mentor Circle",
    schedule: "Thursdays · 19:00 UYT (Monthly Pod A)",
    focus: "Somatic boundaries, shaking off secondary stress after heavy grief chats.",
    capacityLabel: "Open · 6–10 listeners",
  },
  {
    id: "pod-boundary-craft",
    title: "Boundary Integrity & Advice Fishing",
    facilitator: "Sr. Volunteer Supervisors",
    schedule: "Tuesdays · 18:30 UYT (Monthly Pod B)",
    focus: "Roleplay debriefs on passive ideation, staying empathetic without fixing.",
    capacityLabel: "Open · 5–8 listeners",
  },
  {
    id: "pod-grief-academic",
    title: "Grief & Academic Burnout Companion Pod",
    facilitator: "Specialist Peer Facilitators",
    schedule: "Saturdays · 11:00 UYT (Monthly Pod C)",
    focus: "Reflective supervision and mutual encouragement for Tier 2 listeners.",
    capacityLabel: "Open · 4–8 listeners",
  },
];

export const HEAVY_CHAT_THRESHOLD = 3;
export const MANDATORY_DECOMPRESSION_SECONDS = 120;

const STORAGE_KEY = (userId: string) => `cac_compassion_fatigue_${userId}`;

const DEFAULT_STATE: CompassionFatigueState = {
  consecutiveHeavyChats: 0,
  lastDecompressionAt: null,
  lastHeavyChatAt: null,
  carePodRsvps: [],
};

export function loadCompassionState(userId: string): CompassionFatigueState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY(userId));
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw);
    return {
      consecutiveHeavyChats:
        typeof parsed.consecutiveHeavyChats === "number"
          ? Math.max(0, parsed.consecutiveHeavyChats)
          : 0,
      lastDecompressionAt:
        typeof parsed.lastDecompressionAt === "string"
          ? parsed.lastDecompressionAt
          : null,
      lastHeavyChatAt:
        typeof parsed.lastHeavyChatAt === "string" ? parsed.lastHeavyChatAt : null,
      carePodRsvps: Array.isArray(parsed.carePodRsvps)
        ? parsed.carePodRsvps.filter((x: unknown): x is string => typeof x === "string")
        : [],
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

export function saveCompassionState(
  userId: string,
  state: CompassionFatigueState
): CompassionFatigueState {
  try {
    window.localStorage.setItem(STORAGE_KEY(userId), JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
  return state;
}

export function recordHeavyChat(userId: string): CompassionFatigueState {
  const prev = loadCompassionState(userId);
  return saveCompassionState(userId, {
    ...prev,
    consecutiveHeavyChats: prev.consecutiveHeavyChats + 1,
    lastHeavyChatAt: new Date().toISOString(),
  });
}

export function completeDecompression(userId: string): CompassionFatigueState {
  const prev = loadCompassionState(userId);
  return saveCompassionState(userId, {
    ...prev,
    consecutiveHeavyChats: 0,
    lastDecompressionAt: new Date().toISOString(),
  });
}

export function toggleCarePodRsvp(userId: string, podId: string): CompassionFatigueState {
  const prev = loadCompassionState(userId);
  const exists = prev.carePodRsvps.includes(podId);
  const nextRsvps = exists
    ? prev.carePodRsvps.filter((id) => id !== podId)
    : [...prev.carePodRsvps, podId];
  return saveCompassionState(userId, {
    ...prev,
    carePodRsvps: nextRsvps,
  });
}

export function needsFatigueBreak(state: CompassionFatigueState): boolean {
  return state.consecutiveHeavyChats >= HEAVY_CHAT_THRESHOLD;
}
