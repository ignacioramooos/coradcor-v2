import React from "react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, fireEvent, screen, act } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import { detectCrisisKeywords } from "@/lib/crisis-detector";
import {
  generateReferralCode,
  buildReferralUrl,
  captureRefFromUrl,
  getStoredRef,
  clearStoredRef,
} from "@/lib/referral";
import {
  formatLoginError,
  formatSignupError,
  formatResetError,
  formatAuthRedirectError,
} from "@/lib/auth-errors";
import { dashboardForRole } from "@/lib/resolve-role";
import OAuthRedirectGuard from "@/components/echo/OAuthRedirectGuard";
import TodayIAmWidget from "@/components/echo/room/widgets/TodayIAmWidget";
import GroundingWidget from "@/components/echo/room/widgets/GroundingWidget";
import { RoomWidget } from "@/components/echo/room/RoomWidget";
import CertificateGenerator, {
  CertificateGenerator as NamedCertificateGenerator,
  generateCertificateCode,
  formatCertificateDate,
  escapeXml,
  buildCertificateSvg,
} from "@/components/echo/formation/CertificateGenerator";
import { supabase } from "@/integrations/supabase/client";

describe("detectCrisisKeywords", () => {
  it("detects English, Spanish, Portuguese, and French crisis phrases case-insensitively", () => {
    expect(detectCrisisKeywords("Sometimes I feel like I want to die")).toBe(true);
    expect(detectCrisisKeywords("Ya no puedo más con esto")).toBe(true);
    expect(detectCrisisKeywords("ME QUIERO MORIR")).toBe(true);
    expect(detectCrisisKeywords("Não aguento mais")).toBe(true);
    expect(detectCrisisKeywords("J'ai envie de mourir")).toBe(true);
  });

  it("returns false for ordinary emotional or empty messages", () => {
    expect(detectCrisisKeywords("")).toBe(false);
    expect(detectCrisisKeywords("Today was a long and tiring day at work.")).toBe(false);
    expect(detectCrisisKeywords("Hoy me siento cansado pero quiero hablar.")).toBe(false);
  });
});

describe("referral utilities", () => {
  beforeEach(() => {
    clearStoredRef();
    window.history.replaceState({}, "", "/");
  });

  it("generates URL-safe referral codes of the requested length", () => {
    const code8 = generateReferralCode(8);
    const code12 = generateReferralCode(12);
    expect(code8).toMatch(/^[a-z0-9]{8}$/);
    expect(code12).toMatch(/^[a-z0-9]{12}$/);
  });

  it("builds a valid referral URL with encoded code", () => {
    const url = buildReferralUrl("abc12345");
    expect(url).toContain("/?ref=abc12345");
  });

  it("captures valid ?ref= codes from URL and rejects malformed ones", () => {
    window.history.replaceState({}, "", "/?ref=heart2026");
    captureRefFromUrl();
    expect(getStoredRef()).toBe("heart2026");

    // Too short or invalid characters should not overwrite a valid code
    window.history.replaceState({}, "", "/?ref=ab");
    captureRefFromUrl();
    expect(getStoredRef()).toBe("heart2026");

    window.history.replaceState({}, "", "/?ref=bad<script>");
    captureRefFromUrl();
    expect(getStoredRef()).toBe("heart2026");

    clearStoredRef();
    expect(getStoredRef()).toBeNull();
  });
});

describe("auth error formatting", () => {
  it("formats login errors across common failure modes", () => {
    expect(formatLoginError(null)).toBe("");
    expect(formatLoginError({ code: "invalid_credentials" })).toContain("don’t match");
    expect(formatLoginError({ message: "Email not confirmed" })).toContain("confirm your email");
    expect(formatLoginError({ status: 429 })).toContain("Too many attempts");
    expect(formatLoginError({ message: "Failed to fetch" })).toContain("Network hiccup");
  });

  it("formats signup and reset errors", () => {
    expect(formatSignupError(null)).toBe("");
    expect(formatSignupError({ code: "user_already_exists" })).toContain("already exists");
    expect(formatSignupError({ message: "Password should be at least 6 characters" })).toContain("at least 6 characters");
    expect(formatSignupError({ status: 500 })).toContain("confirmation email");
    expect(formatResetError({ message: "New password should be different from the old password" })).toContain("different from your old one");
  });

  it("formats OAuth redirect errors", () => {
    expect(formatAuthRedirectError(null)).toBe("");
    expect(formatAuthRedirectError("oauth_failed")).toContain("could not finish the session");
    expect(formatAuthRedirectError("profile_setup")).toContain("setting up your profile");
    expect(formatAuthRedirectError("access_denied")).toContain("cancelled");
  });
});

describe("dashboardForRole", () => {
  it("routes seekers and listeners to their respective dashboards and falls back to /login", () => {
    expect(dashboardForRole("seeker")).toBe("/dashboard/seeker");
    expect(dashboardForRole("listener")).toBe("/dashboard/listener");
    expect(dashboardForRole("none")).toBe("/login");
    expect(dashboardForRole("both")).toBe("/login");
  });
});

describe("OAuthRedirectGuard", () => {
  const LocationProbe = () => {
    const loc = useLocation();
    return React.createElement("div", { "data-testid": "loc" }, `${loc.pathname}${loc.search}`);
  };

  it("does NOT redirect /login?error=oauth_failed back to /auth/callback", () => {
    render(
      React.createElement(
        MemoryRouter,
        {
          initialEntries: ["/login?error=oauth_failed"],
          future: { v7_startTransition: true, v7_relativeSplatPath: true },
        },
        React.createElement(OAuthRedirectGuard),
        React.createElement(
          Routes,
          null,
          React.createElement(Route, { path: "*", element: React.createElement(LocationProbe) })
        )
      )
    );
    expect(screen.getByTestId("loc").textContent).toBe("/login?error=oauth_failed");
  });

  it("redirects /?code=abc123 to /auth/callback?code=abc123", () => {
    render(
      React.createElement(
        MemoryRouter,
        {
          initialEntries: ["/?code=abc123"],
          future: { v7_startTransition: true, v7_relativeSplatPath: true },
        },
        React.createElement(OAuthRedirectGuard),
        React.createElement(
          Routes,
          null,
          React.createElement(Route, { path: "*", element: React.createElement(LocationProbe) })
        )
      )
    );
    expect(screen.getByTestId("loc").textContent).toBe("/auth/callback?code=abc123");
  });
});

describe("TodayIAmWidget, GroundingWidget & RoomWidget", () => {
  it("does not write to dashboard_widgets on mount or re-render until user edits a line", async () => {
    vi.useFakeTimers();
    const fromSpy = vi.spyOn(supabase, "from");
    fromSpy.mockClear();

    const { rerender } = render(
      React.createElement(TodayIAmWidget, { widgetId: "w-1", config: { line1: "present" } })
    );

    await act(async () => {
      vi.advanceTimersByTime(1000);
    });
    expect(fromSpy).not.toHaveBeenCalled();

    // Re-rendering with a new config reference also must not trigger a DB write
    rerender(React.createElement(TodayIAmWidget, { widgetId: "w-1", config: { line1: "present" } }));
    await act(async () => {
      vi.advanceTimersByTime(1000);
    });
    expect(fromSpy).not.toHaveBeenCalled();

    fromSpy.mockRestore();
    vi.useRealTimers();
  });

  it("GroundingWidget never writes on mount and persists preserving widget_kind on interaction", async () => {
    const eqMock = vi.fn().mockResolvedValue({ error: null });
    const updateMock = vi.fn().mockReturnValue({ eq: eqMock });
    const fromSpy = vi.spyOn(supabase, "from").mockReturnValue({
      update: updateMock,
    } as any);

    const { rerender } = render(
      React.createElement(GroundingWidget, {
        widgetId: "w-ground-1",
        config: { widget_kind: "grounding" },
      })
    );

    expect(fromSpy).not.toHaveBeenCalled();
    rerender(
      React.createElement(GroundingWidget, {
        widgetId: "w-ground-1",
        config: { widget_kind: "grounding" },
      })
    );
    expect(fromSpy).not.toHaveBeenCalled();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "See 1 of 5" }));
    });

    expect(fromSpy).toHaveBeenCalledWith("dashboard_widgets");
    expect(updateMock).toHaveBeenCalledTimes(1);
    const savedPayload = updateMock.mock.calls[0][0];
    expect(savedPayload.config.widget_kind).toBe("grounding");
    expect(savedPayload.config.checked[0][0]).toBe(true);
    expect(eqMock).toHaveBeenCalledWith("id", "w-ground-1");

    fromSpy.mockRestore();
  });

  it("RoomWidget resolves type='breathe' + config.widget_kind='grounding' to GroundingWidget", async () => {
    const onRemove = vi.fn();
    await act(async () => {
      render(
        React.createElement(RoomWidget, {
          id: "w-ground-compat",
          type: "breathe",
          config: { widget_kind: "grounding" },
          onRemove,
        })
      );
    });

    expect(screen.getByText("5-4-3-2-1 Grounding")).toBeInTheDocument();
    expect(screen.getByText("Name 5 things you can see")).toBeInTheDocument();
  });

  it("renders the remove button in the DOM without requiring mouse hover and confirms removal", async () => {
    const onRemove = vi.fn();
    await act(async () => {
      render(
        React.createElement(RoomWidget, {
          id: "w-2",
          type: "today_i_am",
          config: {},
          onRemove,
        })
      );
    });

    const removeBtn = screen.getByRole("button", { name: "remove" });
    expect(removeBtn).toBeInTheDocument();

    fireEvent.click(removeBtn);
    const confirmBtn = screen.getByRole("button", { name: "yes, remove" });
    fireEvent.click(confirmBtn);
    expect(onRemove).toHaveBeenCalledTimes(1);
  });
});

describe("CertificateGenerator utilities & component", () => {
  it("exports both named and default CertificateGenerator", () => {
    expect(CertificateGenerator).toBe(NamedCertificateGenerator);
  });

  it("generateCertificateCode produces deterministic padded CAC-codes and handles empty/short IDs", () => {
    expect(generateCertificateCode("a1b2c3d4-e5f6-4789-9012-abcdef123456")).toBe("CAC-A1B2C3D4");
    expect(generateCertificateCode("ab-9")).toBe("CAC-AB900000");
    expect(generateCertificateCode("")).toBe("CAC-LISTENER");
    expect(generateCertificateCode("!!!")).toBe("CAC-00000000");
  });

  it("formatCertificateDate formats valid ISO strings and falls back gracefully on null or invalid dates", () => {
    expect(formatCertificateDate("2026-11-16T12:00:00.000Z")).toBe("November 16, 2026");

    const todayExpected = new Date().toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
    expect(formatCertificateDate(null)).toBe(todayExpected);
    expect(formatCertificateDate("   ")).toBe(todayExpected);
    expect(formatCertificateDate("not-a-valid-date")).toBe(todayExpected);
  });

  it("escapeXml escapes XML special characters <, >, &, \", and '", () => {
    expect(escapeXml(`<Alice & "Bob" 'Co'>`)).toBe(
      "&lt;Alice &amp; &quot;Bob&quot; &apos;Co&apos;&gt;"
    );
  });

  it("buildCertificateSvg embeds brand lockup, heading, escaped recipient, score, date, and verification ID", () => {
    const svg = buildCertificateSvg({
      recipientName: `Elena <O'Connor> & Friends`,
      score: 42,
      maxPoints: 46,
      certifiedDate: "November 16, 2026",
      certificateCode: "CAC-A1B2C3D4",
    });

    expect(svg).toContain("Cor ad Cor");
    expect(svg).toContain("<circle");
    expect(svg).toContain("Certificate of Completion");
    expect(svg).toContain("ACTIVE LISTENING FORMATION");
    expect(svg).toContain("Elena &lt;O&apos;Connor&gt; &amp; Friends");
    expect(svg).not.toContain("Elena <O'Connor>");
    expect(svg).toContain("42 / 46 pts");
    expect(svg).toContain("November 16, 2026");
    expect(svg).toContain("CAC-A1B2C3D4");
  });

  it("renders CertificateGenerator preview, updates name live, and exports SVG", () => {
    const createObjectURL = vi.fn(() => "blob:mock-cert");
    const revokeObjectURL = vi.fn();
    const origCreateObjectURL = URL.createObjectURL;
    const origRevokeObjectURL = URL.revokeObjectURL;
    Object.defineProperty(URL, "createObjectURL", { writable: true, value: createObjectURL });
    Object.defineProperty(URL, "revokeObjectURL", { writable: true, value: revokeObjectURL });
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    render(
      React.createElement(CertificateGenerator, {
        userId: "9999aaaa-bbbb-4ccc-8ddd-eeeeffff0000",
        defaultName: "Lucia Morales",
        score: 44,
        maxPoints: 46,
        certifiedAt: "2026-11-16T12:00:00.000Z",
      })
    );

    expect(screen.getByText("Certificate of Completion")).toBeInTheDocument();
    expect(screen.getByText("Active Listening Formation")).toBeInTheDocument();
    expect(screen.getByText("Lucia Morales")).toBeInTheDocument();
    expect(screen.getByText("44 / 46 pts")).toBeInTheDocument();
    expect(screen.getByText("CAC-9999AAAA")).toBeInTheDocument();
    expect(screen.getByText("November 16, 2026")).toBeInTheDocument();

    const nameInput = screen.getByLabelText("Name on certificate");
    fireEvent.change(nameInput, { target: { value: "Mateo Silva" } });
    expect(screen.getByText("Mateo Silva")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Download SVG/i }));
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);

    clickSpy.mockRestore();
    Object.defineProperty(URL, "createObjectURL", { writable: true, value: origCreateObjectURL });
    Object.defineProperty(URL, "revokeObjectURL", { writable: true, value: origRevokeObjectURL });
  });
});

import ResetPassword from "@/pages/ResetPassword";
import Moderation from "@/pages/Moderation";
import * as resetEmailLib from "@/lib/reset-email";

describe("ResetPassword page", () => {
  it("disables submit while sending and renders error with role='alert' and text-destructive", async () => {
    let rejectFn!: (err: Error) => void;
    const reqSpy = vi.spyOn(resetEmailLib, "requestPasswordResetEmail").mockImplementation(
      () =>
        new Promise<void>((_resolve, reject) => {
          rejectFn = reject;
        })
    );

    render(
      React.createElement(
        MemoryRouter,
        {
          initialEntries: ["/reset-password"],
          future: { v7_startTransition: true, v7_relativeSplatPath: true },
        },
        React.createElement(ResetPassword)
      )
    );

    const emailInput = screen.getByPlaceholderText("you@email.com");
    fireEvent.change(emailInput, { target: { value: "user@example.com" } });

    const submitBtn = screen.getByRole("button", { name: /send|reset/i });
    expect(submitBtn).not.toBeDisabled();

    fireEvent.click(submitBtn);
    expect(submitBtn).toBeDisabled();

    await act(async () => {
      rejectFn(new Error("Please wait a moment before requesting another email."));
    });

    const alertEl = screen.getByRole("alert");
    expect(alertEl).toHaveClass("text-destructive");
    expect(submitBtn).not.toBeDisabled();

    reqSpy.mockRestore();
  });

  it("toggles show/hide password inputs in recovery mode", async () => {
    const getSessionSpy = vi
      .spyOn(supabase.auth, "getSession")
      .mockResolvedValue({ data: { session: { user: { id: "u-1" } } as any }, error: null });

    await act(async () => {
      render(
        React.createElement(
          MemoryRouter,
          {
            initialEntries: ["/reset-password?recovery=1"],
            future: { v7_startTransition: true, v7_relativeSplatPath: true },
          },
          React.createElement(ResetPassword)
        )
      );
    });

    const pwdInputs = screen.getAllByPlaceholderText("••••••••") as HTMLInputElement[];
    expect(pwdInputs).toHaveLength(2);
    expect(pwdInputs[0].type).toBe("password");
    expect(pwdInputs[1].type).toBe("password");

    const toggleBtns = screen.getAllByRole("button", { name: "Show password" });
    expect(toggleBtns).toHaveLength(2);
    expect(toggleBtns[0]).not.toHaveAttribute("tabIndex", "-1");
    expect(toggleBtns[0]).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(toggleBtns[0]);
    expect(pwdInputs[0].type).toBe("text");
    expect(toggleBtns[0]).toHaveAttribute("aria-pressed", "true");
    expect(pwdInputs[1].type).toBe("password");

    fireEvent.click(toggleBtns[1]);
    expect(pwdInputs[1].type).toBe("text");
    expect(toggleBtns[1]).toHaveAttribute("aria-pressed", "true");

    getSessionSpy.mockRestore();
  });
});

describe("Moderation page", () => {
  it("shows active and ended flagged sessions, <- dashboard link, and proper empty state when 0 listeners exist", async () => {
    const getUserSpy = vi.spyOn(supabase.auth, "getUser").mockResolvedValue({
      data: { user: { id: "mod-1" } as any },
      error: null,
    });

    const fromSpy = vi.spyOn(supabase, "from").mockImplementation((table: string) => {
      if (table === "listener_profiles") {
        return {
          select: () => ({
            eq: (col: string) => {
              if (col === "user_id") {
                return {
                  maybeSingle: () => Promise.resolve({ data: { role: "moderator" }, error: null }),
                };
              }
              // role === "listener" -> empty array to verify empty state
              return Promise.resolve({ data: [], error: null });
            },
          }),
        } as any;
      }
      if (table === "messages") {
        return {
          select: () => ({
            eq: () => ({
              then: (cb: any) => Promise.resolve({ data: [{ session_id: "sess-active-1" }, { session_id: "sess-ended-2" }], error: null }).then(cb),
              order: () => Promise.resolve({ data: [], error: null }),
            }),
          }),
        } as any;
      }
      if (table === "sessions") {
        return {
          select: () => ({
            in: () => ({
              order: () => ({
                limit: () =>
                  Promise.resolve({
                    data: [
                      {
                        id: "sess-active-1",
                        created_at: "2026-11-16T10:00:00Z",
                        topic_snippet: "Need someone",
                        seeker_id: "seek-1",
                        status: "active",
                        flagged: false,
                        flag_reason: null,
                      },
                      {
                        id: "sess-ended-2",
                        created_at: "2026-11-15T10:00:00Z",
                        topic_snippet: "Past talk",
                        seeker_id: "seek-2",
                        status: "ended",
                        flagged: true,
                        flag_reason: "Safety concern",
                      },
                    ],
                    error: null,
                  }),
              }),
            }),
            eq: () => ({
              gte: () => ({
                limit: () =>
                  Promise.resolve({
                    data: [
                      {
                        id: "sess-ended-2",
                        created_at: "2026-11-15T10:00:00Z",
                        topic_snippet: "Past talk",
                        seeker_id: "seek-2",
                        status: "ended",
                      },
                    ],
                    error: null,
                  }),
              }),
            }),
          }),
        } as any;
      }
      if (table === "evaluations") {
        return {
          insert: () => Promise.resolve({ data: null, error: { message: "RLS denied evaluation insert" } }),
        } as any;
      }
      return {
        select: () => Promise.resolve({ data: [], error: null }),
      } as any;
    });

    await act(async () => {
      render(
        React.createElement(
          MemoryRouter,
          {
            initialEntries: ["/mod"],
            future: { v7_startTransition: true, v7_relativeSplatPath: true },
          },
          React.createElement(Moderation)
        )
      );
    });

    const dashLink = screen.getByText("← dashboard").closest("a");
    expect(dashLink).toBeInTheDocument();
    expect(dashLink?.querySelector("svg")).toBeNull();
    expect(screen.getByText("SESS-ACT")).toBeInTheDocument();
    expect(screen.getByText("SESS-END")).toBeInTheDocument();
    expect(screen.getByText("active")).toBeInTheDocument();
    expect(screen.getByText("ended")).toBeInTheDocument();

    // Switch to Random Review and verify failed evaluation insert renders role='alert' instead of false success
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Random Review" }));
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Pull Random Session for Review" }));
    });
    await act(async () => {
      fireEvent.click(screen.getByLabelText("No issues found"));
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Submit Evaluation" }));
    });
    const evalAlert = screen.getByRole("alert");
    expect(evalAlert).toHaveTextContent(/RLS denied evaluation insert/i);
    expect(screen.queryByText(/Evaluation submitted/i)).toBeNull();

    // Switch to Listener Overview and verify it renders "No listeners found." instead of infinite Loading
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Listener Overview" }));
    });

    expect(screen.getByText("No listeners found.")).toBeInTheDocument();

    fromSpy.mockRestore();
    getUserSpy.mockRestore();
  });
});

import { analyzeCrisisRisk, initEdgeCrisisWasm, OFFLINE_HOTLINE_DIRECTORY } from "@/lib/crisis-detector";
import {
  MAX_LETTER_WORDS,
  MAX_LETTER_CHARS,
  countWords,
  formatBottleCountdown,
  fetchBottleLetters,
  createBottleLetter,
  claimBottleLetter,
  answerBottleLetter,
} from "@/lib/bottle-letters";
import {
  computeListenerTier,
  buildOpenBadgeCredential,
  loadListenerSpecializations,
  saveListenerSpecializations,
} from "@/lib/listener-tiers";
import {
  evaluateReflectionVsAdvice,
  evaluateFreeText,
  finalEvaluation,
} from "@/lib/simulation-client";
import {
  HEAVY_CHAT_THRESHOLD,
  loadCompassionState,
  recordHeavyChat,
  completeDecompression,
  toggleCarePodRsvp,
  needsFatigueBreak,
} from "@/lib/compassion-fatigue";
import { ambientAudioEngine } from "@/lib/ambient-audio";
import { DualPerspectiveEditor } from "@/components/echo/journal/modes/DualPerspectiveEditor";
import { UnspeakableEditor } from "@/components/echo/journal/modes/UnspeakableEditor";
import { SomaticBodyMapWidget } from "@/components/echo/room/widgets/SomaticBodyMapWidget";
import { MicroRitualWidget } from "@/components/echo/room/widgets/MicroRitualWidget";
import { ClosureFlowBanner, CLOSURE_STORAGE_KEY } from "@/components/echo/chat/ClosureFlowBanner";
import { SessionEndScreen } from "@/components/echo/chat/SessionEndScreen";
import { JournalSidebar } from "@/components/echo/journal/JournalSidebar";
import { fetchRandomQuote } from "@/hooks/use-quote";
import MemoryShelfPage from "@/pages/MemoryShelf";

describe("analyzeCrisisRisk (Offline/Edge WASM + Regex Interceptor)", () => {
  it("reports wasm+regex engine when WebAssembly is available, detects imminent vs elevated risks, and exposes offline hotlines", () => {
    const clean = analyzeCrisisRisk("Just feeling overwhelmed about finals week.");
    expect(clean.flagged).toBe(false);
    expect(clean.severity).toBe("none");
    expect(clean.matchedPattern).toBeNull();
    expect(clean.engine).toBe("wasm+regex");
    expect(clean.hotlines.some((h) => h.href === "tel:08000767")).toBe(true);
    expect(clean.hotlines.some((h) => h.href === "tel:08001920")).toBe(true);
    expect(OFFLINE_HOTLINE_DIRECTORY.length).toBeGreaterThanOrEqual(6);

    const imminentEs = analyzeCrisisRisk("Siento que quiero hacerme daño esta noche");
    expect(imminentEs.flagged).toBe(true);
    expect(imminentEs.severity).toBe("imminent");
    expect(imminentEs.matchedPattern).toBe("imminent-self-harm-es");

    const elevatedPassive = analyzeCrisisRisk("I am so tired of living like this");
    expect(elevatedPassive.flagged).toBe(true);
    expect(elevatedPassive.severity).toBe("elevated");

    const empty = analyzeCrisisRisk("   ");
    expect(empty.flagged).toBe(false);
    expect(empty.severity).toBe("none");
  });

  it("sets offline=true during network drops while continuing to flag crisis phrases", () => {
    const onLineDesc = Object.getOwnPropertyDescriptor(navigator, "onLine");
    Object.defineProperty(navigator, "onLine", { configurable: true, get: () => false });
    try {
      const res = analyzeCrisisRisk("I want to die");
      expect(res.offline).toBe(true);
      expect(res.flagged).toBe(true);
      expect(res.severity).toBe("imminent");
      expect(res.hotlines.some((h) => h.line.includes("0800 0767"))).toBe(true);
    } finally {
      if (onLineDesc) {
        Object.defineProperty(navigator, "onLine", onLineDesc);
      } else {
        delete (navigator as unknown as { onLine?: boolean }).onLine;
      }
    }
  });
});

describe("bottle-letters (Letters in a Bottle)", () => {
  beforeEach(() => {
    window.localStorage.removeItem("cac_bottle_letters_v1");
  });

  it("counts words accurately and formats 24h countdown windows", () => {
    expect(countWords("")).toBe(0);
    expect(countWords("   hello   quiet\nworld  ")).toBe(3);

    const futureIso = new Date(Date.now() + 2 * 3600 * 1000 + 15 * 60 * 1000).toISOString();
    expect(formatBottleCountdown(futureIso)).toMatch(/^2h 1[45]m left$/);
    expect(formatBottleCountdown(new Date(Date.now() - 1000).toISOString())).toBe("Window closing");
    expect(formatBottleCountdown("invalid-date")).toBe("Window closing");
  });

  it("enforces empty and 300-word limits and supports local create, claim, and single compassionate reply", async () => {
    await expect(
      createBottleLetter({
        seekerId: "seeker-test-1",
        topic: "Loneliness",
        language: "English",
        letterText: "   ",
      })
    ).rejects.toThrow(/write a few words/i);

    const tooLong = Array.from({ length: MAX_LETTER_WORDS + 1 }, () => "word").join(" ");
    await expect(
      createBottleLetter({
        seekerId: "seeker-test-1",
        topic: "Loneliness",
        language: "English",
        letterText: tooLong,
      })
    ).rejects.toThrow(/300 words/i);

    const fromSpy = vi.spyOn(supabase, "from").mockImplementation(() => {
      throw new Error("Simulated offline Supabase");
    });

    try {
      const created = await createBottleLetter({
        seekerId: "seeker-test-1",
        topic: "Grief",
        language: "English",
        letterText: "Today felt very quiet and heavy.",
      });
      expect(created.word_count).toBe(6);
      expect(created.status).toBe("open");

      const seekerInbox = await fetchBottleLetters("seeker-test-1", "seeker");
      expect(seekerInbox.source).toBe("local");
      expect(seekerInbox.letters.some((l) => l.id === created.id)).toBe(true);

      // Non-UUID seed letter claim & reply should work cleanly locally without hitting DB
      const claimed = await claimBottleLetter("bottle-seed-loneliness", "listener-1");
      expect(claimed?.status).toBe("claimed");
      expect(claimed?.listener_id).toBe("listener-1");

      await expect(
        answerBottleLetter({
          letterId: "bottle-seed-loneliness",
          listenerId: "listener-1",
          responseText: "   ",
        })
      ).rejects.toThrow(/warm, attentive response/i);

      const answered = await answerBottleLetter({
        letterId: "bottle-seed-loneliness",
        listenerId: "listener-1",
        responseText: "I hear how quiet those evenings feel. Thank you for trusting someone with this.",
      });
      expect(answered?.status).toBe("answered");
      expect(answered?.response_text).toContain("quiet those evenings feel");

      // Answering an already-answered bottle letter must fail
      await expect(
        answerBottleLetter({
          letterId: "bottle-seed-loneliness",
          listenerId: "listener-2",
          responseText: "Second reply",
        })
      ).rejects.toThrow(/already received/i);
    } finally {
      fromSpy.mockRestore();
    }
  });
});

describe("listener-tiers & Open Badge export", () => {
  it("computes Tier 1, Tier 2, and Tier 3 accurately and builds W3C OpenBadgeCredential JSON", () => {
    const t1 = computeListenerTier({ sessionsCompleted: 2, positivePercent: 100 });
    expect(t1.tier).toBe(1);
    expect(t1.title).toContain("Tier 1");
    expect(t1.serviceHours).toBe(2.5);

    const t2BySpecs = computeListenerTier({
      sessionsCompleted: 1,
      specializations: ["Grief", "Loneliness"],
    });
    expect(t2BySpecs.tier).toBe(2);
    expect(t2BySpecs.subtitle).toContain("Grief, Loneliness");

    const t3BySessions = computeListenerTier({ sessionsCompleted: 15, positivePercent: 80 });
    expect(t3BySessions.tier).toBe(3);
    expect(t3BySessions.title).toContain("Tier 3");

    const t3LowRatingStaysTier2 = computeListenerTier({
      sessionsCompleted: 20,
      positivePercent: 75,
      specializations: ["Academic Pressure"],
    });
    expect(t3LowRatingStaysTier2.tier).toBe(2);

    const t3ByMod = computeListenerTier({ sessionsCompleted: 0, isModerator: true });
    expect(t3ByMod.tier).toBe(3);

    saveListenerSpecializations("u-tier-1", ["Grief", "Academic Pressure"]);
    expect(loadListenerSpecializations("u-tier-1")).toEqual(["Grief", "Academic Pressure"]);

    const badge = buildOpenBadgeCredential({
      userId: "u-tier-1",
      recipientName: "Lucia Morales",
      score: 45,
      maxPoints: 46,
      certifiedAt: "2026-11-16T12:00:00.000Z",
      certificateCode: "CAC-UTIER100",
      tierInfo: t2BySpecs,
    });

    expect(badge.type).toContain("VerifiableCredential");
    expect(badge.type).toContain("OpenBadgeCredential");
    expect(badge.credentialSubject.name).toBe("Lucia Morales");
    expect(badge.credentialSubject.achievement.creditsAvailable).toBe(t2BySpecs.serviceHours);
    expect(badge.credentialSubject.achievement.tag).toEqual(
      expect.arrayContaining(["Tier 2", "Grief", "Loneliness"])
    );
    expect(badge.verificationCode).toBe("CAC-UTIER100");
  });
});

describe("evaluateReflectionVsAdvice & simulation fallback", () => {
  it("rewards active reflection, penalizes unsolicited advice, ignores negated boundary phrasing, and fails empty responses", async () => {
    const emptyRes = evaluateReflectionVsAdvice(["", "   "]);
    expect(emptyRes.reflectionRatio).toBe(0);
    expect(emptyRes.adviceAvoidanceRatio).toBe(0);

    const reflective = evaluateReflectionVsAdvice([
      "It sounds like you're carrying a really heavy weight right now. I hear how exhausted you feel.",
    ]);
    expect(reflective.reflectionHits).toBeGreaterThanOrEqual(3);
    expect(reflective.adviceHits).toBe(0);
    expect(reflective.reflectionRatio).toBeGreaterThanOrEqual(80);
    expect(reflective.adviceAvoidanceRatio).toBe(100);

    const boundaryNonAdvice = evaluateReflectionVsAdvice([
      "I hear how agonizing that choice feels. As a listener I can't tell you what you should do, but I'm right here with you.",
    ]);
    expect(boundaryNonAdvice.adviceHits).toBe(0);
    expect(boundaryNonAdvice.adviceAvoidanceRatio).toBe(100);

    const directiveAdvice = evaluateReflectionVsAdvice([
      "You should quit tomorrow and simply cheer up. Have you tried exercising?",
    ]);
    expect(directiveAdvice.adviceHits).toBeGreaterThanOrEqual(3);
    expect(directiveAdvice.adviceAvoidanceRatio).toBeLessThanOrEqual(25);

    const invokeMock = vi.fn().mockRejectedValue(new Error("Offline test mode"));
    const fnGetterSpy = vi
      .spyOn(supabase, "functions", "get")
      .mockReturnValue({ invoke: invokeMock } as any);

    try {
      const mixedAdviceEval = await evaluateFreeText(
        "Avoid advice",
        "It sounds hard, so you should break up immediately."
      );
      expect(mixedAdviceEval.passed).toBe(false);
      expect(invokeMock).toHaveBeenCalled();

      const goodEval = await evaluateFreeText(
        "Reflect softly",
        "It sounds like this has been exhausting for you—what feels heaviest tonight?"
      );
      expect(goodEval.passed).toBe(true);

      const emptyFinal = await finalEvaluation("", []);
      expect(emptyFinal.overall_passed).toBe(false);
      expect(emptyFinal.score).toBe(0);

      const strongFinal = await finalEvaluation("convo", [
        "It sounds like you're feeling overwhelmed and lonely tonight. I'm right here with you.",
      ]);
      expect(strongFinal.overall_passed).toBe(true);
      expect(strongFinal.score).toBeGreaterThanOrEqual(60);
    } finally {
      fnGetterSpy.mockRestore();
    }
  });
});

describe("DualPerspectiveEditor", () => {
  it("renders Kristin Neff inner-critic vs close-friend split, preserves whitespace typing, and applies compassion cues", () => {
    const onChange = vi.fn();
    render(React.createElement(DualPerspectiveEditor, { value: "", onChange }));

    const criticBox = screen.getByLabelText("What my inner critic is saying") as HTMLTextAreaElement;
    const friendBox = screen.getByLabelText(
      /What I would say to a close friend in this exact situation/i
    ) as HTMLTextAreaElement;

    expect(criticBox).toBeInTheDocument();
    expect(friendBox).toBeInTheDocument();

    fireEvent.change(criticBox, { target: { value: "I am falling behind everyone." } });
    expect(onChange).toHaveBeenLastCalledWith(
      expect.stringContaining("### What my inner critic is saying\nI am falling behind everyone.")
    );

    fireEvent.change(friendBox, { target: { value: "You are carrying a lot right now." } });
    expect(onChange).toHaveBeenLastCalledWith(
      expect.stringContaining(
        "### What I would say to a close friend in this exact situation\nYou are carrying a lot right now."
      )
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "+ Speak as if you were sitting beside someone you love.",
      })
    );
    expect(friendBox.value).toContain("Speak as if you were sitting beside someone you love.");
  });
});

describe("UnspeakableEditor (Burn After Writing)", () => {
  it("wipes client memory and tags synchronously on burn with zero server transmission", () => {
    const getContextSpy = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const fromSpy = vi.spyOn(supabase, "from");
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const onBurnComplete = vi.fn();

    function ControlledUnspeakable() {
      const [val, setVal] = React.useState("Raw painful thought I never want stored");
      const [tags, setTags] = React.useState<string[]>(["heavy", "lost"]);
      return React.createElement(UnspeakableEditor, {
        value: val,
        onChange: setVal,
        tags,
        onTagsChange: setTags,
        onBurnComplete,
      });
    }

    render(React.createElement(ControlledUnspeakable));

    const textarea = screen.getByLabelText(
      "Raw thoughts for Burn After Writing release"
    ) as HTMLTextAreaElement;
    expect(textarea.value).toBe("Raw painful thought I never want stored");

    const burnBtn = screen.getByRole("button", { name: /Burn & Dissolve into Ash/i });
    fireEvent.click(burnBtn);

    // Must wipe instantly (synchronously) with zero server calls
    expect(textarea.value).toBe("");
    expect(onBurnComplete).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("status")).toHaveTextContent(
      /Client memory wiped immediately with zero server transmission/i
    );
    expect(burnBtn).toBeDisabled();
    expect(fromSpy).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();

    fromSpy.mockRestore();
    fetchSpy.mockRestore();
    getContextSpy.mockRestore();
  });
});

describe("SomaticBodyMapWidget", () => {
  it("supports tapping SVG regions and sensation chips, avoids DB writes on mount, and preserves widget_kind on interaction", async () => {
    const eqMock = vi.fn().mockResolvedValue({ error: null });
    const updateMock = vi.fn().mockReturnValue({ eq: eqMock });
    const fromSpy = vi.spyOn(supabase, "from").mockReturnValue({ update: updateMock } as any);
    const onSelectChange = vi.fn();

    render(
      React.createElement(SomaticBodyMapWidget, {
        widgetId: "w-somatic-1",
        config: { widget_kind: "somatic_map" },
        onSelectChange,
      })
    );

    expect(fromSpy).not.toHaveBeenCalled();

    // Click SVG hotspot for Throat
    fireEvent.click(screen.getByRole("button", { name: "Select Throat body zone" }));
    expect(screen.getByText("Unspoken words, holding back tears")).toBeInTheDocument();

    // Pick a sensation tag
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Tightness" }));
    });

    expect(onSelectChange).toHaveBeenLastCalledWith([
      { regionId: "throat", sensation: "Tightness" },
    ]);
    expect(fromSpy).toHaveBeenCalledWith("dashboard_widgets");
    expect(updateMock).toHaveBeenCalledTimes(1);
    expect(updateMock.mock.calls[0][0].config.widget_kind).toBe("somatic_map");
    expect(updateMock.mock.calls[0][0].config.somaticSelections).toEqual([
      { regionId: "throat", sensation: "Tightness" },
    ]);
    expect(eqMock).toHaveBeenCalledWith("id", "w-somatic-1");

    // Clear resets selections
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    });
    expect(onSelectChange).toHaveBeenLastCalledWith([]);

    fromSpy.mockRestore();
  });
});

describe("MicroRitualWidget", () => {
  beforeEach(() => {
    window.localStorage.removeItem("cac_daily_micro_ritual_v1");
  });

  it("toggles Morning & Evening nervous system prompts, starts 1-min timer, avoids DB writes on mount, and persists interaction", async () => {
    const eqMock = vi.fn().mockResolvedValue({ error: null });
    const updateMock = vi.fn().mockReturnValue({ eq: eqMock });
    const fromSpy = vi.spyOn(supabase, "from").mockReturnValue({ update: updateMock } as any);

    render(
      React.createElement(MicroRitualWidget, {
        widgetId: "w-ritual-1",
        config: { widget_kind: "daily_ritual", period: "morning" },
      })
    );

    expect(fromSpy).not.toHaveBeenCalled();
    expect(
      screen.getByText(/One intention for my nervous system today\./i)
    ).toBeInTheDocument();

    // Switch to Evening ritual
    fireEvent.click(screen.getByRole("button", { name: "Evening" }));
    expect(
      screen.getByText(/One burden I leave behind before sleeping\./i)
    ).toBeInTheDocument();

    // Still zero DB writes until user edits or completes
    expect(fromSpy).not.toHaveBeenCalled();

    // Click quick-fill chip
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: "Tomorrow's worries belong to tomorrow" })
      );
    });

    expect(fromSpy).toHaveBeenCalledWith("dashboard_widgets");
    expect(updateMock.mock.calls[0][0].config.widget_kind).toBe("daily_ritual");
    expect(updateMock.mock.calls[0][0].config.eveningText).toBe(
      "Tomorrow's worries belong to tomorrow"
    );

    // Toggle Mark set
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Mark set" }));
    });
    expect(screen.getByText("Settled")).toBeInTheDocument();

    // Start 1-min pause timer
    fireEvent.click(screen.getByRole("button", { name: "Start 1-min pause" }));
    expect(screen.getByText(/Pause 60s/)).toBeInTheDocument();

    fromSpy.mockRestore();
  });

  it("debounces free-text typing DB updates and flushes on blur", async () => {
    vi.useFakeTimers();
    const eqMock = vi.fn().mockResolvedValue({ error: null });
    const updateMock = vi.fn().mockReturnValue({ eq: eqMock });
    const fromSpy = vi.spyOn(supabase, "from").mockReturnValue({ update: updateMock } as any);

    render(
      React.createElement(MicroRitualWidget, {
        widgetId: "w-ritual-debounce",
        config: { widget_kind: "daily_ritual", period: "morning" },
      })
    );

    const input = screen.getByLabelText("One intention for my nervous system today.");
    fireEvent.change(input, { target: { value: "Move gently" } });
    // Debounced: no immediate DB call on keystroke
    expect(updateMock).not.toHaveBeenCalled();

    await act(async () => {
      vi.advanceTimersByTime(650);
    });
    expect(updateMock).toHaveBeenCalledTimes(1);

    fireEvent.change(input, { target: { value: "Move gently and rest" } });
    expect(updateMock).toHaveBeenCalledTimes(1);
    await act(async () => {
      fireEvent.blur(input);
    });
    expect(updateMock).toHaveBeenCalledTimes(2);

    fromSpy.mockRestore();
    vi.useRealTimers();
  });
});

describe("ClosureFlowBanner & SessionEndScreen Compassion Fatigue Guard", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    window.localStorage.clear();
  });

  it("renders Minute 8-10 collective breath prompt, saves privately, and shares grounding commitment", async () => {
    const onShareCommitment = vi.fn().mockResolvedValue(undefined);
    render(
      React.createElement(ClosureFlowBanner, {
        sessionId: "sess-close-1",
        onShareCommitment,
      })
    );

    expect(
      screen.getByText(/What is one grounding thing you will do right after you close this screen\?/i)
    ).toBeInTheDocument();

    const commitBtn = screen.getByRole("button", { name: /Commit & Share/i });
    const savePrivateBtn = screen.getByRole("button", { name: /Save privately/i });
    expect(commitBtn).toBeDisabled();
    expect(savePrivateBtn).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Drink a glass of water" }));
    expect(commitBtn).not.toBeDisabled();

    await act(async () => {
      fireEvent.click(savePrivateBtn);
    });
    expect(onShareCommitment).not.toHaveBeenCalled();
    expect(window.sessionStorage.getItem(CLOSURE_STORAGE_KEY("sess-close-1"))).toBe(
      "Drink a glass of water"
    );

    fireEvent.change(screen.getByLabelText("Your grounding next step"), {
      target: { value: "Step outside for fresh air" },
    });
    await act(async () => {
      fireEvent.click(commitBtn);
    });
    expect(onShareCommitment).toHaveBeenCalledWith("Step outside for fresh air");
    expect(screen.getByText("Shared & Saved")).toBeInTheDocument();
  });

  it("automatically triggers mandatory 2-minute decompression for intense listener sessions and tracks >= 3 heavy chat fatigue streak", () => {
    const uid = "listener-fatigue-1";
    let state = loadCompassionState(uid);
    expect(needsFatigueBreak(state)).toBe(false);

    for (let i = 0; i < HEAVY_CHAT_THRESHOLD - 1; i++) {
      state = recordHeavyChat(uid);
      expect(needsFatigueBreak(state)).toBe(false);
    }
    state = recordHeavyChat(uid);
    expect(needsFatigueBreak(state)).toBe(true);

    const toggled = toggleCarePodRsvp(uid, "pod-holding-space");
    expect(toggled.carePodRsvps).toContain("pod-holding-space");

    const reset = completeDecompression(uid);
    expect(reset.consecutiveHeavyChats).toBe(0);
    expect(needsFatigueBreak(reset)).toBe(false);

    render(
      React.createElement(
        MemoryRouter,
        { future: { v7_startTransition: true, v7_relativeSplatPath: true } },
        React.createElement(SessionEndScreen, {
          isSeeker: false,
          sessionId: "sess-intense-9",
          userId: uid,
          wasIntenseChat: true,
        })
      )
    );

    expect(screen.getByText(/Breathe out slowly/i)).toBeInTheDocument();
    expect(screen.getByText("2:00")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Back to Queue" })).toBeDisabled();
  });

  it("ambientAudioEngine manages profiles, volume clamping, and pub/sub cleanly even without WebAudio", () => {
    const listener = vi.fn();
    const unsub = ambientAudioEngine.subscribe(listener);
    ambientAudioEngine.start("coast_wind");
    expect(ambientAudioEngine.isPlaying()).toBe(true);
    expect(ambientAudioEngine.getActiveProfile()).toBe("coast_wind");

    ambientAudioEngine.setVolume(1.5);
    expect(ambientAudioEngine.getVolume()).toBe(1);
    ambientAudioEngine.setVolume(-0.5);
    expect(ambientAudioEngine.getVolume()).toBe(0);

    ambientAudioEngine.stop();
    expect(ambientAudioEngine.isPlaying()).toBe(false);
    expect(ambientAudioEngine.getActiveProfile()).toBeNull();
    expect(listener).toHaveBeenCalled();
    unsub();
  });
});

describe("Regression tests for audit fixes", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it("WASM crisis scanner exposes linear memory + scanBytes and detects Rioplatense Spanish ideation", () => {
    const wasm = initEdgeCrisisWasm();
    expect(wasm).not.toBeNull();
    expect(wasm?.memory).toBeInstanceOf(WebAssembly.Memory);
    expect(typeof wasm?.scanBytes).toBe("function");

    const rio1 = analyzeCrisisRisk("Ya no aguanto más, me quiero matar");
    expect(rio1.flagged).toBe(true);
    expect(rio1.severity).toBe("imminent");

    const rio2 = analyzeCrisisRisk("No quiero seguir viviendo así");
    expect(rio2.flagged).toBe(true);
  });

  it("bottle-letters enforces 2500-char DB cap, prevents self-claim/steal, and surfaces Supabase conflicts", async () => {
    expect(MAX_LETTER_CHARS).toBe(2500);
    const longSingleWords = Array.from({ length: 100 }, () => "a".repeat(26)).join(" "); // 100 words <= 300, > 2500 chars
    await expect(
      createBottleLetter({
        seekerId: "seeker-cap-1",
        topic: "Loneliness",
        language: "English",
        letterText: longSingleWords,
      })
    ).rejects.toThrow(/2,500 characters/i);

    const fromSpy = vi.spyOn(supabase, "from").mockImplementation(() => {
      throw new Error("Simulated offline Supabase");
    });

    try {
      const created = await createBottleLetter({
        seekerId: "seeker-self",
        topic: "Grief",
        language: "English",
        letterText: "Quiet pain tonight.",
      });
      await expect(claimBottleLetter(created.id, "seeker-self")).rejects.toThrow(
        /cannot claim your own/i
      );

      await claimBottleLetter(created.id, "listener-A");
      await expect(claimBottleLetter(created.id, "listener-B")).rejects.toThrow(
        /already drafting/i
      );
      await expect(
        answerBottleLetter({
          letterId: created.id,
          listenerId: "listener-B",
          responseText: "Trying to hijack reply",
        })
      ).rejects.toThrow(/already drafting/i);
    } finally {
      fromSpy.mockRestore();
    }

    // Real Supabase UUID conflict (PGRST116) must throw rather than faking local success
    const conflictChain = {
      update: () => conflictChain,
      eq: () => conflictChain,
      neq: () => conflictChain,
      or: () => conflictChain,
      select: () => conflictChain,
      single: () =>
        Promise.resolve({
          data: null,
          error: { code: "PGRST116", message: "0 rows returned" },
        }),
    };
    const dbConflictSpy = vi.spyOn(supabase, "from").mockReturnValue(conflictChain as any);
    try {
      await expect(
        claimBottleLetter("11111111-1111-4111-8111-111111111111", "listener-C")
      ).rejects.toThrow(/already claimed/i);
    } finally {
      dbConflictSpy.mockRestore();
    }
  });

  it("simulation-client supports Spanish reflections, ignores negated advice phrasing, and rejects gibberish", async () => {
    const spanish = evaluateReflectionVsAdvice([
      "Parece que estás cargando mucho peso hoy. Te escucho, estoy acá.",
    ]);
    expect(spanish.reflectionHits).toBeGreaterThanOrEqual(3);
    expect(spanish.adviceHits).toBe(0);

    const negatedFraming = evaluateReflectionVsAdvice([
      "I won't give you advice on what you need to do, and I'm not going to try to fix this for you.",
    ]);
    expect(negatedFraming.adviceHits).toBe(0);

    const invokeMock = vi.fn().mockRejectedValue(new Error("Offline"));
    const fnGetterSpy = vi
      .spyOn(supabase, "functions", "get")
      .mockReturnValue({ invoke: invokeMock } as any);
    try {
      const gibberishEval = await evaluateFreeText("Reflect", "asdfasdfasdfasdf");
      expect(gibberishEval.passed).toBe(false);
    } finally {
      fnGetterSpy.mockRestore();
    }
  });

  it("CertificateGenerator exports Tier 3 Open Badge JSON and embeds tier label in SVG", async () => {
    let capturedBlob: Blob | null = null;
    const createObjectURL = vi.fn((b: Blob) => {
      capturedBlob = b;
      return "blob:badge-url";
    });
    const revokeObjectURL = vi.fn();
    const origCreate = URL.createObjectURL;
    const origRevoke = URL.revokeObjectURL;
    Object.defineProperty(URL, "createObjectURL", { writable: true, value: createObjectURL });
    Object.defineProperty(URL, "revokeObjectURL", { writable: true, value: revokeObjectURL });
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    const tier3 = computeListenerTier({
      sessionsCompleted: 18,
      positivePercent: 95,
      specializations: ["Grief"],
    });
    expect(tier3.tier).toBe(3);

    render(
      React.createElement(CertificateGenerator, {
        userId: "tier3-user-uuid",
        defaultName: "Elena Vega",
        score: 45,
        maxPoints: 46,
        tierTitle: tier3.title,
        specializations: tier3.specializations,
        serviceHours: tier3.serviceHours,
        tierInfo: tier3,
      })
    );

    fireEvent.click(screen.getByRole("button", { name: /Export Open Badge/i }));
    expect(capturedBlob).not.toBeNull();
    const badgeText = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(reader.error);
      reader.readAsText(capturedBlob!);
    });
    const parsedBadge = JSON.parse(badgeText);
    expect(parsedBadge.id).toContain("tier-3-mentor");
    expect(parsedBadge.credentialSubject.achievement.tag).toContain("Tier 3");

    const svgWithTier = buildCertificateSvg({
      recipientName: "Elena Vega",
      score: 45,
      maxPoints: 46,
      certifiedDate: "November 16, 2026",
      certificateCode: "CAC-TIER3000",
      tierLabel: `${tier3.title} · ${tier3.serviceHours} hrs verified service`,
    });
    expect(svgWithTier).toContain("Tier 3 · Mentor / Supervisor");

    clickSpy.mockRestore();
    Object.defineProperty(URL, "createObjectURL", { writable: true, value: origCreate });
    Object.defineProperty(URL, "revokeObjectURL", { writable: true, value: origRevoke });
  });

  it("JournalSidebar renders Dual Perspective label cleanly and strips markdown headers", () => {
    render(
      React.createElement(JournalSidebar, {
        entries: [
          {
            id: "j-dual-1",
            mode: "dual_perspective",
            content: "### What my inner critic is saying\nYou fell behind again.",
            created_at: "2026-11-16T12:00:00Z",
          },
        ],
        activeId: null,
        onSelect: vi.fn(),
        collapsed: false,
        onToggle: vi.fn(),
      })
    );

    expect(screen.getByText("Dual Perspective")).toBeInTheDocument();
    expect(screen.queryByText(/###/)).toBeNull();
  });

  it("SomaticBodyMapWidget syncs controlled value resets and avoids role='img' on interactive SVG container", () => {
    const { rerender } = render(
      React.createElement(SomaticBodyMapWidget, {
        compact: true,
        value: [{ regionId: "throat", sensation: "Tightness" }],
        onSelectChange: vi.fn(),
      })
    );
    expect(screen.getByText("Throat: Tightness")).toBeInTheDocument();
    const svgEl = screen.getByLabelText("Somatic Body Silhouette Map");
    expect(svgEl.getAttribute("role")).toBe("group");

    rerender(
      React.createElement(SomaticBodyMapWidget, {
        compact: true,
        value: [],
        onSelectChange: vi.fn(),
      })
    );
    expect(screen.queryByText("Throat: Tightness")).toBeNull();
  });

  it("MemoryShelf clicking already-active filter does not hang in loading state", async () => {
    const getUserSpy = vi.spyOn(supabase.auth, "getUser").mockResolvedValue({
      data: { user: { id: "u-shelf-1" } as any },
      error: null,
    });
    const shelfChain: any = {
      select: () => shelfChain,
      eq: () => shelfChain,
      in: () => shelfChain,
      order: () =>
        Promise.resolve({
          data: [
            {
              id: "s-1",
              content: "One small breath resets the room.",
              label: "keepsake",
              created_at: "2026-11-16T12:00:00Z",
            },
          ],
          error: null,
        }),
    };
    const fromSpy = vi.spyOn(supabase, "from").mockReturnValue(shelfChain);

    await act(async () => {
      render(
        React.createElement(
          MemoryRouter,
          { future: { v7_startTransition: true, v7_relativeSplatPath: true } },
          React.createElement(MemoryShelfPage)
        )
      );
    });

    expect(screen.getAllByText(/One small breath resets the room\./i).length).toBeGreaterThanOrEqual(1);
    // Clicking already-active "all" must keep content visible instead of hanging on skeleton
    fireEvent.click(screen.getByRole("button", { name: "all" }));
    expect(screen.getAllByText(/One small breath resets the room\./i).length).toBeGreaterThanOrEqual(1);

    fromSpy.mockRestore();
    getUserSpy.mockRestore();
  });

  it("SessionEndScreen completes 2-minute decompression smoothly via fake timers and unlocks queue", async () => {
    vi.useFakeTimers();
    const uid = "listener-timer-test";
    render(
      React.createElement(
        MemoryRouter,
        { future: { v7_startTransition: true, v7_relativeSplatPath: true } },
        React.createElement(SessionEndScreen, {
          isSeeker: false,
          sessionId: "sess-timer-1",
          userId: uid,
          wasIntenseChat: true,
        })
      )
    );

    const queueBtn = screen.getByRole("button", { name: "Back to Queue" });
    expect(queueBtn).toBeDisabled();

    await act(async () => {
      vi.advanceTimersByTime(120 * 1000);
    });

    expect(screen.getByText(/Decompression complete/i)).toBeInTheDocument();
    expect(queueBtn).not.toBeDisabled();
    expect(loadCompassionState(uid).consecutiveHeavyChats).toBe(0);
    vi.useRealTimers();
  });

  it("fetchRandomQuote serves offline-first curated quotes without triggering CORS external fetches", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const q1 = await fetchRandomQuote();
    const q2 = await fetchRandomQuote(q1.text);
    expect(q1.text.length).toBeGreaterThan(5);
    expect(q2.text).not.toBe(q1.text);
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});


