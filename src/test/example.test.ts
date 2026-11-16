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

    fireEvent.click(toggleBtns[0]);
    expect(pwdInputs[0].type).toBe("text");
    expect(pwdInputs[1].type).toBe("password");

    fireEvent.click(toggleBtns[1]);
    expect(pwdInputs[1].type).toBe("text");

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
            eq: () => Promise.resolve({ data: [{ session_id: "sess-active-1" }, { session_id: "sess-ended-2" }], error: null }),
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
          }),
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

    expect(screen.getByText("← dashboard")).toBeInTheDocument();
    expect(screen.getByText("SESS-ACT")).toBeInTheDocument();
    expect(screen.getByText("SESS-END")).toBeInTheDocument();
    expect(screen.getByText("active")).toBeInTheDocument();
    expect(screen.getByText("ended")).toBeInTheDocument();

    // Switch to Listener Overview and verify it renders "No listeners found." instead of infinite Loading
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Listener Overview" }));
    });

    expect(screen.getByText("No listeners found.")).toBeInTheDocument();

    fromSpy.mockRestore();
    getUserSpy.mockRestore();
  });
});

