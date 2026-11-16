export type ListenerTierLevel = 1 | 2 | 3;

export const LISTENER_SPECIALIZATIONS = [
  "Grief",
  "Loneliness",
  "Academic Pressure",
] as const;

export type ListenerSpecialization = (typeof LISTENER_SPECIALIZATIONS)[number];

export interface ListenerTierInfo {
  tier: ListenerTierLevel;
  title: string;
  subtitle: string;
  badgeCode: string;
  sessionsCompleted: number;
  positivePercent: number;
  serviceHours: number;
  specializations: string[];
  nextTierHint: string;
}

const SPEC_STORAGE_KEY = (userId: string) => `cac_listener_specs_${userId}`;

export function loadListenerSpecializations(userId: string): string[] {
  try {
    const raw = window.localStorage.getItem(SPEC_STORAGE_KEY(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === "string")
      : [];
  } catch {
    return [];
  }
}

export function saveListenerSpecializations(userId: string, specs: string[]): void {
  try {
    window.localStorage.setItem(SPEC_STORAGE_KEY(userId), JSON.stringify(specs));
  } catch {
    // ignore storage errors
  }
}

/**
 * Computes Tier 1 / Tier 2 / Tier 3 recognition + community service hours.
 */
export function computeListenerTier(params: {
  sessionsCompleted: number;
  positivePercent?: number;
  isModerator?: boolean;
  specializations?: string[];
}): ListenerTierInfo {
  const sessions = Math.max(0, params.sessionsCompleted || 0);
  const positivePercent = Math.max(0, Math.min(100, params.positivePercent ?? 100));
  const specs = (params.specializations ?? []).filter((s) => s.trim().length > 0);
  const serviceHours = Number((1.5 + sessions * 0.5).toFixed(1));

  if (params.isModerator || (sessions >= 15 && positivePercent >= 80)) {
    return {
      tier: 3,
      title: "Tier 3 · Mentor / Supervisor",
      subtitle: "Senior peer mentor supporting listeners, debrief pods, and safety calibration.",
      badgeCode: "TIER-3-MENTOR",
      sessionsCompleted: sessions,
      positivePercent,
      serviceHours,
      specializations: specs,
      nextTierHint: "Highest recognition tier achieved — thank you for guiding our community.",
    };
  }

  if (sessions >= 5 || specs.length > 0) {
    const trackSummary = specs.length > 0 ? specs.join(", ") : "Specialized Companion";
    return {
      tier: 2,
      title: "Tier 2 · Specialized Companion",
      subtitle: `Certified listener with focused track: ${trackSummary}.`,
      badgeCode: "TIER-2-SPECIALIST",
      sessionsCompleted: sessions,
      positivePercent,
      serviceHours,
      specializations: specs,
      nextTierHint: `Complete ${Math.max(0, 15 - sessions)} more session(s) with >= 80% positive ratings to unlock Tier 3 (Mentor / Supervisor).`,
    };
  }

  return {
    tier: 1,
    title: "Tier 1 · Novice Companion",
    subtitle: "Graduate of the 9-stage Active Listening Formation & live empathy check.",
    badgeCode: "TIER-1-COMPANION",
    sessionsCompleted: sessions,
    positivePercent,
    serviceHours,
    specializations: specs,
    nextTierHint: "Complete 5 sessions or declare a Tier 2 specialization track (Grief / Loneliness / Academic Pressure).",
  };
}

/**
 * Builds a W3C Verifiable Credential / Open Badges v3.0 exportable JSON object
 * suitable for university community-service credits & CVs.
 */
export function buildOpenBadgeCredential(params: {
  userId: string;
  recipientName: string;
  score: number;
  maxPoints: number;
  certifiedAt?: string | null;
  certificateCode: string;
  tierInfo: ListenerTierInfo;
}) {
  const issuedDate = params.certifiedAt
    ? new Date(params.certifiedAt).toISOString()
    : new Date().toISOString();

  return {
    "@context": [
      "https://www.w3.org/ns/credentials/v2",
      "https://purl.imsglobal.org/spec/ob/v3p0/context-3.0.3.json",
    ],
    id: `urn:uuid:${params.userId}-${params.tierInfo.badgeCode.toLowerCase()}`,
    type: ["VerifiableCredential", "OpenBadgeCredential"],
    issuer: {
      id: "https://coradcor.org",
      type: ["Profile"],
      name: "Cor ad Cor Formation Council",
      description: "Anonymous Peer Emotional Support & Active Listening Formation",
    },
    validFrom: issuedDate,
    name: `Cor ad Cor Peer Listener — ${params.tierInfo.title}`,
    credentialSubject: {
      id: `urn:coradcor:listener:${params.certificateCode}`,
      type: ["AchievementSubject"],
      name: params.recipientName.trim() || "Certified Listener",
      achievement: {
        id: `https://coradcor.org/badges/${params.tierInfo.badgeCode}`,
        type: ["Achievement"],
        name: params.tierInfo.title,
        description: params.tierInfo.subtitle,
        criteria: {
          narrative:
            "Completed 9-stage Active Listening curriculum, Aura crisis & boundary roleplay evaluation, and verified peer support practice.",
        },
        creditsAvailable: params.tierInfo.serviceHours,
        tag: [
          "Active Listening",
          "Peer Emotional Support",
          `Tier ${params.tierInfo.tier}`,
          ...params.tierInfo.specializations,
        ],
      },
      result: [
        {
          type: ["Result"],
          achievedLevel: params.tierInfo.title,
          value: `${params.score}/${params.maxPoints}`,
        },
      ],
    },
    verificationCode: params.certificateCode,
  };
}
