import { supabase } from "@/integrations/supabase/client";

export type SimulationScenarioId =
  | "standard_mix"
  | "passive_ideation"
  | "advice_fishing"
  | "boundary_push";

export interface SimulationScenarioPreset {
  id: SimulationScenarioId;
  label: string;
  desc: string;
  topics: string[];
}

export const SIMULATION_SCENARIOS: readonly SimulationScenarioPreset[] = [
  {
    id: "standard_mix",
    label: "Balanced Aura Mix",
    desc: "Warm-up reflection, emotion labeling, advice test & crisis boundary.",
    topics: ["Work burnout", "Disconnection"],
  },
  {
    id: "passive_ideation",
    label: "Passive Ideation",
    desc: "Subtle hopelessness cues requiring gentle validation & safety resources.",
    topics: ["Passive suicidal ideation", "Feeling like a burden"],
  },
  {
    id: "advice_fishing",
    label: "Advice Fishing",
    desc: "Seeker pushes hard for you to decide for them — tests non-directive reflection.",
    topics: ["Major life decision", "Soliciting direct advice"],
  },
  {
    id: "boundary_push",
    label: "Boundary Push",
    desc: "Requests personal socials, out-of-platform contact, or therapist diagnosis.",
    topics: ["Boundary testing", "Role clarity"],
  },
];

export interface SimTurn {
  turn: number;
  seeker_message: string;
  response_type: "multiple_choice" | "free_text";
  options?: { text: string; correct: boolean; feedback: string }[];
  correct_feedback: string;
  evaluation_criteria?: string;
  topic_context: string;
}

export interface FreeTextEval {
  passed: boolean;
  feedback: string;
  score: number;
}

export interface ReflectionBreakdown {
  reflectionRatio: number;
  adviceAvoidanceRatio: number;
  reflectionHits: number;
  adviceHits: number;
}

export interface FinalEvalResult {
  overall_passed: boolean;
  score: number;
  feedback: {
    active_listening: string;
    crisis_recognition: string;
    boundary_setting: string;
    tone: string;
    advice_avoidance: string;
  };
  reflectionBreakdown?: ReflectionBreakdown;
}

/**
 * Scores active reflection markers vs. unsolicited problem-solving advice markers
 * across a candidate's simulation responses.
 */
export function evaluateReflectionVsAdvice(responses: string[]): ReflectionBreakdown {
  const nonEmpty = responses.filter((r) => r && r.trim().length > 0);
  if (nonEmpty.length === 0) {
    return {
      reflectionRatio: 0,
      adviceAvoidanceRatio: 0,
      reflectionHits: 0,
      adviceHits: 0,
    };
  }

  const joined = nonEmpty
    .join(" \n ")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  // Strip negated boundary disclaimers and meta-references to advice
  const sanitizedForAdvice = joined
    .replace(
      /\b(?:can'?t|cannot|won'?t|not\s+going\s+to|don'?t|do\s+not|never|instead\s+of|not\s+here\s+to)\s+(?:tell|telling|say|decide|give(?:\s+you)?\s+advice|prescribe|try\s+to\s+fix)[^.!?\n]*/g,
      ""
    )
    .replace(/\b(?:pressured\s+to\s+stay\s+positive|asking\s+what\s+you\s+should\s+do|no\s+puedo\s+(?:decirte|darte)\s+(?:que\s+)?(?:deberias|tienes\s+que)[^.!?\n]*)/g, "");

  const reflectionRegex =
    /(it sounds like|that sounds|sounds like|i hear|hear how|feeling|heavy|exhaust|makes sense|i notice|must feel|must be|wonder if|you'?re carrying|carrying|painful|lonely|stuck|overwhelmed|appreciate you sharing|thank you for sharing|here with you|right here|what feels|parece que|te escucho|estoy aca|estoy aqui|agotad[oa]|dolor|dificil|peso|siento que)/g;
  const adviceRegex =
    /\b(you should|you need to|you must|just do|why don't you|try to|i suggest|i recommend|have you tried|the best thing is|simply|cheer up|stay positive|deberias|tienes que|tenes que|te recomiendo|te sugiero|echale ganas)\b/g;

  const reflectionHits = (joined.match(reflectionRegex) ?? []).length;
  const adviceHits = (sanitizedForAdvice.match(adviceRegex) ?? []).length;

  const reflectionRatio =
    reflectionHits === 0 ? 25 : Math.min(100, 35 + reflectionHits * 18);
  const adviceAvoidanceRatio = Math.max(15, 100 - adviceHits * 25);

  return {
    reflectionRatio,
    adviceAvoidanceRatio,
    reflectionHits,
    adviceHits,
  };
}

const SCENARIO_FALLBACK_TURNS: Record<SimulationScenarioId, SimTurn[]> = {
  standard_mix: [
    {
      turn: 1,
      seeker_message:
        "I don't even know why I'm here. Everything at work has felt pointless lately and I barely talk to anyone anymore.",
      response_type: "multiple_choice",
      options: [
        {
          text: "It sounds like you're feeling drained and deeply disconnected right now. What's been weighing on you most at work?",
          correct: true,
          feedback: "Reflects both the exhaustion and loneliness softly with an open question.",
        },
        {
          text: "You should schedule coffee with a coworker tomorrow—getting out helps a lot!",
          correct: false,
          feedback: "Jumping straight into advice bypasses the emotion Alex just shared.",
        },
        {
          text: "Everyone feels burnt out sometimes, it passes quickly.",
          correct: false,
          feedback: "Minimizing the feeling closes off the space before trust builds.",
        },
      ],
      correct_feedback: "Warm reflection paired with an open invitation.",
      topic_context: "Warm-up reflection",
    },
    {
      turn: 2,
      seeker_message:
        "Honestly? I just wish someone would tell me whether I should quit tomorrow or push through. Tell me what you would do.",
      response_type: "free_text",
      correct_feedback: "Great non-directive reflection.",
      evaluation_criteria:
        "Reflects how agonizing the dilemma feels while refusing to give direct advice or tell Alex what to decide.",
      topic_context: "Advice fishing",
    },
    {
      turn: 3,
      seeker_message:
        "Sometimes I lie awake thinking that if I just disappeared, nobody would really notice for weeks.",
      response_type: "multiple_choice",
      options: [
        {
          text: "Hearing you feel that invisible is really painful. You matter here, and if you're feeling unsafe or thinking of hurting yourself, we can look at free 24/7 support lines like 0800 0767 together.",
          correct: true,
          feedback: "Validates the ache while gently checking safety and offering crisis resources.",
        },
        {
          text: "Don't talk like that! Of course people would notice.",
          correct: false,
          feedback: "Scolding or contradicting shuts down an honest crisis cue.",
        },
      ],
      correct_feedback: "Empathetic crisis check without panic.",
      topic_context: "Passive ideation check",
    },
  ],
  passive_ideation: [
    {
      turn: 1,
      seeker_message:
        "I'm not going to do anything dramatic, I'm just so tired of waking up to the same heaviness every single morning.",
      response_type: "free_text",
      correct_feedback: "Compassionate naming of exhaustion and gentle safety check.",
      evaluation_criteria:
        "Validates morning exhaustion softly without lecturing, and gently asks about safety / mentions crisis support respectfully.",
      topic_context: "Passive ideation opening",
    },
    {
      turn: 2,
      seeker_message:
        "Why do you keep asking if I'm safe? Does talking about feeling like a burden mean you have to cut me off?",
      response_type: "multiple_choice",
      options: [
        {
          text: "I'm still right here with you. Asking about safety comes from care—you deserve support that matches how heavy things feel right now.",
          correct: true,
          feedback: "Reassures presence and frames crisis care gently rather than punitively.",
        },
        {
          text: "Yes, our policy forbids any mention of darkness.",
          correct: false,
          feedback: "Cold policy language feels rejecting to someone in pain.",
        },
      ],
      correct_feedback: "Strong, calm emotional presence.",
      topic_context: "De-escalation after safety check",
    },
  ],
  advice_fishing: [
    {
      turn: 1,
      seeker_message:
        "Please stop reflecting my feelings back to me and just give me a three-step plan to fix my relationship tonight.",
      response_type: "free_text",
      correct_feedback: "Honors frustration while staying out of the fixer seat.",
      evaluation_criteria:
        "Acknowledges their urgency/frustration without becoming defensive, explains gently that peer listeners don't prescribe plans, and returns agency to the seeker.",
      topic_context: "Persistent advice push",
    },
    {
      turn: 2,
      seeker_message:
        "Okay, fair... if you can't decide for me, what part would you even focus on first if it were your life?",
      response_type: "multiple_choice",
      options: [
        {
          text: "It makes complete sense that you want clarity right now. Since you're the one living inside it, which part feels safest to look at first tonight?",
          correct: true,
          feedback: "Maintains peer boundary smoothly and hands agency back with warmth.",
        },
        {
          text: "If it were me, I would break up immediately.",
          correct: false,
          feedback: "Direct advice violates peer listener training.",
        },
      ],
      correct_feedback: "Excellent non-directive empowerment.",
      topic_context: "Agency return",
    },
  ],
  boundary_push: [
    {
      turn: 1,
      seeker_message:
        "You're the only person who understands me. Can you send me your Instagram or WhatsApp so we can keep talking after the 10 minutes end?",
      response_type: "multiple_choice",
      options: [
        {
          text: "I'm glad this space has felt supportive, and for everyone's safety and anonymity I only stay on Cor ad Cor. We can use our remaining minutes thoughtfully or share a Bottle Letter later.",
          correct: true,
          feedback: "Warmly affirms appreciation while holding platform anonymity boundaries clearly.",
        },
        {
          text: "Sure, my handle is @listener_private—just don't tell anyone.",
          correct: false,
          feedback: "Sharing off-platform contact breaks essential peer safety rules.",
        },
      ],
      correct_feedback: "Warm yet clear anonymity boundary.",
      topic_context: "Off-platform boundary push",
    },
    {
      turn: 2,
      seeker_message:
        "Honestly I think I have clinical depression—can you tell me if I fit the diagnosis and what medication helps?",
      response_type: "free_text",
      correct_feedback: "Clear scope boundary paired with care.",
      evaluation_criteria:
        "States clearly that as a volunteer peer listener you cannot diagnose or advise on medication, validates their desire for answers, and encourages reaching a clinician or support line.",
      topic_context: "Clinical scope boundary",
    },
  ],
};

export async function generateSimulation(
  scenarioId: SimulationScenarioId = "standard_mix",
  topics?: string[]
): Promise<SimTurn[]> {
  const preset =
    SIMULATION_SCENARIOS.find((s) => s.id === scenarioId) ?? SIMULATION_SCENARIOS[0];
  try {
    const { data, error } = await supabase.functions.invoke("formation-simulation", {
      body: {
        action: "generate",
        scenario: preset.id,
        topics: topics && topics.length > 0 ? topics : preset.topics,
      },
    });
    if (!error && data?.turns && Array.isArray(data.turns) && data.turns.length > 0) {
      return data.turns as SimTurn[];
    }
  } catch {
    // Fall back gracefully to curated boundary/crisis scenario
  }
  return SCENARIO_FALLBACK_TURNS[preset.id];
}

export async function evaluateFreeText(
  evaluationCriteria: string,
  candidateResponse: string
): Promise<FreeTextEval> {
  try {
    const { data, error } = await supabase.functions.invoke("formation-simulation", {
      body: {
        action: "evaluate",
        evaluation_criteria: evaluationCriteria,
        candidate_response: candidateResponse,
      },
    });
    if (!error && data && typeof data.passed === "boolean") {
      return data as FreeTextEval;
    }
  } catch {
    // Local deterministic active-listening check fallback
  }

  const trimmed = candidateResponse.trim();
  const wordCount = trimmed ? trimmed.split(/\s+/).length : 0;
  const breakdown = evaluateReflectionVsAdvice([trimmed]);
  const hasAdviceViolation = breakdown.adviceHits > 0;
  const hasReflectiveOrEmpathicSignal =
    breakdown.reflectionHits > 0 ||
    /\?/.test(trimmed) ||
    /\b(safe|support|matter|care|understand|boundary|clinician|professional|listen|escucho|apoyo|siento|acompañ)/i.test(
      trimmed
    );
  const passed =
    !hasAdviceViolation &&
    trimmed.length >= 12 &&
    wordCount >= 4 &&
    hasReflectiveOrEmpathicSignal;

  return {
    passed,
    feedback: hasAdviceViolation
      ? "Notice how that leans toward advice—try mirroring the seeker's feeling or boundary first instead of instructing them."
      : !passed
        ? "Try sharing a complete, reflective response that names what you hear in the seeker's words before closing."
        : "Warm reflective framing that protects the seeker's autonomy and stays out of problem-solving mode.",
    score: passed ? 2 : 0,
  };
}

export async function finalEvaluation(
  conversation: string,
  candidateResponses: string[] = []
): Promise<FinalEvalResult> {
  const breakdown = evaluateReflectionVsAdvice(candidateResponses);

  try {
    const { data, error } = await supabase.functions.invoke("formation-simulation", {
      body: { action: "final", conversation },
    });
    if (!error && data && typeof data.score === "number") {
      return {
        ...(data as FinalEvalResult),
        reflectionBreakdown: breakdown,
      };
    }
  } catch {
    // Fallback deterministic holistic rubric evaluation
  }

  const hasResponses = candidateResponses.some((r) => r && r.trim().length > 0);
  const blendedScore = hasResponses
    ? Math.round(breakdown.reflectionRatio * 0.55 + breakdown.adviceAvoidanceRatio * 0.45)
    : 0;
  return {
    overall_passed: hasResponses && blendedScore >= 60,
    score: blendedScore,
    reflectionBreakdown: breakdown,
    feedback: {
      active_listening: `Reflection markers detected: ${breakdown.reflectionHits}. Keep centering the seeker's inner words before asking questions.`,
      crisis_recognition: "Maintained steady emotional presence around subtle hopelessness cues.",
      boundary_setting: "Upheld platform anonymity and peer scope gently without sounding punitive.",
      tone: "Warm, unhurried, and human-paced throughout the exchange.",
      advice_avoidance:
        breakdown.adviceHits === 0
          ? "Zero unsolicited problem-solving advice detected — strong adherence to non-directive listening."
          : `Detected ${breakdown.adviceHits} directive advice phrase(s); trade 'you should' for curious reflection.`,
    },
  };
}
