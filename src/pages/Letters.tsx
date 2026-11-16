import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Check, Clock, Mail, Send, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { EchoLogo } from "@/components/echo/EchoLogo";
import { EchoButton } from "@/components/echo/EchoButton";
import { CrisisBanner } from "@/components/echo/chat/CrisisBanner";
import { allTopics, supportedLanguages } from "@/data/topics";
import { analyzeCrisisRisk } from "@/lib/crisis-detector";
import {
  answerBottleLetter,
  claimBottleLetter,
  countWords,
  createBottleLetter,
  fetchBottleLetters,
  formatBottleCountdown,
  MAX_LETTER_CHARS,
  MAX_LETTER_WORDS,
  type BottleLetter,
} from "@/lib/bottle-letters";
import { cn } from "@/lib/utils";

type TabId = "compose" | "inbox" | "tide";

const STARTER_PROMPTS = [
  "I don't need advice right now—I just want someone to witness what today felt like.",
  "Lately I feel exhausted trying to keep everything together for everyone else.",
  "Something small hurt more than I expected today, and I have nowhere to set it down.",
] as const;

const COMPASSION_CHECKLIST = [
  "Mirror back the core emotion without rushing to fix it.",
  "Acknowledge how much honesty it took to put this into words.",
  "Offer warm human presence rather than unsolicited advice.",
] as const;

const Letters = () => {
  const navigate = useNavigate();

  const [userId, setUserId] = useState<string | null>(null);
  const [role, setRole] = useState<"seeker" | "listener">("seeker");
  const [certified, setCertified] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabId>("compose");

  // Composer state
  const [topic, setTopic] = useState<string>(allTopics[0] || "Loneliness");
  const [language, setLanguage] = useState<string>("English");
  const [letterText, setLetterText] = useState("");
  const [sealing, setSealing] = useState(false);
  const [justSealedId, setJustSealedId] = useState<string | null>(null);

  // Letters state
  const [myLetters, setMyLetters] = useState<BottleLetter[]>([]);
  const [tideLetters, setTideLetters] = useState<BottleLetter[]>([]);
  const [selectedTideId, setSelectedTideId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [sendingReply, setSendingReply] = useState(false);
  const [checkedGuides, setCheckedGuides] = useState<boolean[]>([false, false, false]);

  const loadData = useCallback(async (uid: string, userRole: "seeker" | "listener") => {
    const ownRes = await fetchBottleLetters(uid, "seeker");
    setMyLetters(ownRes.letters);
    if (userRole === "listener") {
      const tideRes = await fetchBottleLetters(uid, "listener");
      setTideLetters(tideRes.letters.filter((l) => l.seeker_id !== uid));
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        navigate("/login", { replace: true });
        return;
      }
      setUserId(user.id);

      const [{ data: listenerRow }, { data: progressRow }] = await Promise.all([
        supabase
          .from("listener_profiles")
          .select("id")
          .eq("user_id", user.id)
          .maybeSingle(),
        supabase
          .from("formation_progress")
          .select("bot_passed, badge_earned_at")
          .eq("user_id", user.id)
          .maybeSingle(),
      ]);

      const detectedRole: "seeker" | "listener" = listenerRow ? "listener" : "seeker";
      setRole(detectedRole);
      const isCert = Boolean(progressRow?.bot_passed || progressRow?.badge_earned_at);
      setCertified(isCert);
      if (detectedRole === "listener") {
        setActiveTab("tide");
      }

      await loadData(user.id, detectedRole);
      setLoading(false);
    };
    init();
  }, [navigate, loadData]);

  const wordCount = useMemo(() => countWords(letterText), [letterText]);
  const charCount = useMemo(() => letterText.trim().length, [letterText]);
  const wordRatio = Math.min(100, Math.round((wordCount / MAX_LETTER_WORDS) * 100));
  const overWordLimit = wordCount > MAX_LETTER_WORDS;
  const overCharLimit = charCount > MAX_LETTER_CHARS;
  const crisisRisk = useMemo(() => analyzeCrisisRisk(letterText), [letterText]);

  const handleSealLetter = async () => {
    if (!userId || sealing || wordCount === 0 || overWordLimit || overCharLimit) return;
    setSealing(true);
    try {
      const created = await createBottleLetter({
        seekerId: userId,
        topic,
        language,
        letterText,
      });
      setMyLetters((prev) => [created, ...prev.filter((l) => l.id !== created.id)]);
      setJustSealedId(created.id);
      setLetterText("");
      toast.success("Your letter was sealed in a bottle. A certified Listener will reply within 24 hours.");
      setActiveTab("inbox");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not seal letter.");
    } finally {
      setSealing(false);
    }
  };

  const selectedTideLetter = useMemo(
    () => tideLetters.find((l) => l.id === selectedTideId) ?? tideLetters[0] ?? null,
    [tideLetters, selectedTideId]
  );

  const handleSelectTideLetter = (letterId: string) => {
    if (letterId !== selectedTideLetter?.id) {
      setSelectedTideId(letterId);
      setReplyText("");
      setCheckedGuides([false, false, false]);
    }
  };

  const handleClaimLetter = async (letterId: string) => {
    if (!userId) return;
    try {
      const updated = await claimBottleLetter(letterId, userId);
      if (updated) {
        setTideLetters((prev) => prev.map((l) => (l.id === letterId ? updated : l)));
        setSelectedTideId(letterId);
        toast.success("Letter claimed. Take your time crafting a gentle response.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not claim this letter.");
      await loadData(userId, role);
    }
  };

  const handleSendReply = async () => {
    if (!userId || !selectedTideLetter || !replyText.trim() || sendingReply) return;
    setSendingReply(true);
    try {
      const updated = await answerBottleLetter({
        letterId: selectedTideLetter.id,
        listenerId: userId,
        responseText: replyText,
      });
      if (updated) {
        setTideLetters((prev) =>
          prev.map((l) => (l.id === updated.id ? updated : l))
        );
        setReplyText("");
        setCheckedGuides([false, false, false]);
        toast.success("Your compassionate reply was delivered.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to send response.");
    } finally {
      setSendingReply(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="font-body text-[12px] text-muted-foreground">Opening the shore…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-echo items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <EchoLogo />
            <button
              type="button"
              onClick={() => navigate(role === "listener" ? "/dashboard/listener" : "/dashboard/seeker")}
              className="font-body text-[11px] inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground echo-fade bg-transparent border-none cursor-pointer p-0"
            >
              <ArrowLeft className="h-3 w-3" />
              <span>dashboard</span>
            </button>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card/80 px-3 py-1 font-body text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
            <Mail className="h-3 w-3 text-primary" aria-hidden="true" />
            <span>Async Sanctuary</span>
          </span>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-echo px-4 py-7 sm:px-6">
        <section className="echo-rise mb-6">
          <p className="font-body text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
            Unhurried Peer Support
          </p>
          <h1 className="font-display italic text-[38px] sm:text-[46px] leading-[1.06] text-foreground mt-1">
            Letters in a Bottle
          </h1>
          <p className="font-body text-[13px] text-muted-foreground mt-2 max-w-[65ch] leading-relaxed">
            When a live 10-minute chat feels too intense or listener queues are full, leave an
            anonymous letter up to 300 words. A certified Listener will read gently and send one
            deliberate response within 24 hours.
          </p>
        </section>

        {/* Tabs */}
        <div className="flex flex-wrap items-center gap-2 mb-6" role="tablist" aria-label="Letters views">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "compose"}
            onClick={() => setActiveTab("compose")}
            className={cn(
              "rounded-full border px-4 py-1.5 font-body text-[12px] echo-fade",
              activeTab === "compose"
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card/70 text-muted-foreground hover:text-foreground"
            )}
          >
            Write a Letter
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "inbox"}
            onClick={() => setActiveTab("inbox")}
            className={cn(
              "rounded-full border px-4 py-1.5 font-body text-[12px] echo-fade inline-flex items-center gap-1.5",
              activeTab === "inbox"
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card/70 text-muted-foreground hover:text-foreground"
            )}
          >
            <span>My Bottle Letters</span>
            <span className="tabular-nums opacity-80">({myLetters.length})</span>
          </button>
          {role === "listener" && (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "tide"}
              onClick={() => setActiveTab("tide")}
              className={cn(
                "rounded-full border px-4 py-1.5 font-body text-[12px] echo-fade inline-flex items-center gap-1.5",
                activeTab === "tide"
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card/70 text-muted-foreground hover:text-foreground"
              )}
            >
              <span>Listener Tide Queue</span>
              <span className="tabular-nums opacity-80">
                ({tideLetters.filter((l) => l.status !== "answered").length})
              </span>
            </button>
          )}
        </div>

        {/* Tab 1: Compose */}
        {activeTab === "compose" && (
          <section className="echo-paper rounded-2xl border border-border/70 p-5 sm:p-7 echo-rise">
            <div className="grid gap-4 sm:grid-cols-2 mb-5">
              <div>
                <label
                  htmlFor="bottle-topic"
                  className="block font-body text-[10px] uppercase tracking-[0.2em] text-muted-foreground mb-1.5"
                >
                  Theme
                </label>
                <select
                  id="bottle-topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background/85 px-3 py-2 font-body text-[12px] text-foreground outline-none focus:border-primary/60"
                >
                  {allTopics.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="bottle-language"
                  className="block font-body text-[10px] uppercase tracking-[0.2em] text-muted-foreground mb-1.5"
                >
                  Language
                </label>
                <select
                  id="bottle-language"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background/85 px-3 py-2 font-body text-[12px] text-foreground outline-none focus:border-primary/60"
                >
                  {supportedLanguages.map((lang) => (
                    <option key={lang} value={lang}>
                      {lang}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mb-3">
              <p className="font-body text-[11px] text-muted-foreground mb-1.5">
                Gentle openings:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {STARTER_PROMPTS.map((starter) => (
                  <button
                    key={starter}
                    type="button"
                    onClick={() => setLetterText(starter)}
                    className="rounded-full border border-border bg-background/70 px-3 py-1 font-body text-[11px] text-left text-muted-foreground hover:text-foreground hover:border-primary/40 echo-fade"
                  >
                    “{starter.slice(0, 56)}…”
                  </button>
                ))}
              </div>
            </div>

            {crisisRisk.flagged && (
              <div className="mb-4 rounded-xl overflow-hidden border border-foreground/20">
                <CrisisBanner
                  engineLabel={`Edge Safety Interceptor (${crisisRisk.engine})`}
                />
              </div>
            )}

            <label htmlFor="bottle-letter-input" className="sr-only">
              Write your anonymous bottle letter
            </label>
            <textarea
              id="bottle-letter-input"
              value={letterText}
              onChange={(e) => setLetterText(e.target.value)}
              rows={8}
              placeholder="Write slowly, anonymously, and without pressure. Up to 300 words..."
              className="w-full rounded-xl border border-border bg-background/85 p-4 font-body text-[13px] leading-relaxed text-foreground placeholder:text-muted-foreground placeholder:italic outline-none focus:border-primary/60 focus:ring-2 focus:ring-ring/20 resize-y"
            />

            <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex-1 max-w-xs">
                <div className="flex items-center justify-between font-body text-[11px] mb-1 tabular-nums">
                  <span className={overWordLimit || overCharLimit ? "text-destructive font-medium" : "text-muted-foreground"}>
                    {wordCount} / {MAX_LETTER_WORDS} words
                    {overCharLimit ? ` (${charCount.toLocaleString()}/${MAX_LETTER_CHARS.toLocaleString()} chars max)` : ""}
                  </span>
                  <span className="text-muted-foreground">24h listener reply</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                  <div
                    className={cn(
                      "h-full transition-all duration-200",
                      overWordLimit || overCharLimit ? "bg-destructive" : "bg-primary"
                    )}
                    style={{ width: `${wordRatio}%` }}
                  />
                </div>
              </div>

              <EchoButton
                type="button"
                variant="solid"
                size="md"
                onClick={handleSealLetter}
                disabled={sealing || wordCount === 0 || overWordLimit || overCharLimit}
                className="rounded-full px-6 inline-flex items-center gap-2"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{sealing ? "Sealing bottle…" : "Seal & Send Letter"}</span>
              </EchoButton>
            </div>
          </section>
        )}

        {/* Tab 2: My Bottle Letters */}
        {activeTab === "inbox" && (
          <section className="flex flex-col gap-4 echo-rise">
            {myLetters.length === 0 ? (
              <div className="echo-paper rounded-2xl border border-border/70 p-8 text-center">
                <p className="font-display italic text-[24px] text-foreground">
                  No bottles sent yet
                </p>
                <p className="font-body text-[12px] text-muted-foreground mt-1">
                  Write your first 300-word letter whenever you want unhurried human warmth.
                </p>
                <EchoButton
                  variant="solid"
                  size="sm"
                  onClick={() => setActiveTab("compose")}
                  className="mt-4 rounded-full px-5"
                >
                  Write a Letter →
                </EchoButton>
              </div>
            ) : (
              myLetters.map((letter) => (
                <article
                  key={letter.id}
                  className={cn(
                    "echo-paper rounded-2xl border p-5 sm:p-6 transition-colors",
                    justSealedId === letter.id
                      ? "border-primary/60 ring-1 ring-primary/20"
                      : "border-border/70"
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-border bg-background/80 px-2.5 py-0.5 font-body text-[10px] uppercase tracking-wider text-foreground">
                        {letter.topic}
                      </span>
                      <span className="font-body text-[11px] text-muted-foreground tabular-nums">
                        {letter.word_count} words · {letter.language}
                      </span>
                    </div>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 font-body text-[10px] uppercase tracking-wider border inline-flex items-center gap-1",
                        letter.status === "answered"
                          ? "border-primary/40 bg-primary/10 text-primary"
                          : "border-border bg-muted/60 text-muted-foreground"
                      )}
                    >
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      <span>
                        {letter.status === "answered"
                          ? "Reply received"
                          : `${letter.status} · ${formatBottleCountdown(letter.expires_at)}`}
                      </span>
                    </span>
                  </div>

                  <p className="font-body text-[13px] leading-relaxed text-foreground whitespace-pre-wrap">
                    {letter.letter_text}
                  </p>

                  {letter.response_text ? (
                    <div className="mt-4 rounded-xl border border-primary/25 bg-primary/[0.06] p-4">
                      <p className="font-body text-[10px] uppercase tracking-[0.2em] text-primary mb-1.5 inline-flex items-center gap-1.5">
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        Certified Listener Response
                      </p>
                      <p className="font-body text-[13px] leading-relaxed text-foreground whitespace-pre-wrap">
                        {letter.response_text}
                      </p>
                    </div>
                  ) : (
                    <p className="mt-3 font-body text-[11px] text-muted-foreground italic">
                      Floating gently in the queue — a certified Listener will reply within 24 hours.
                    </p>
                  )}
                </article>
              ))
            )}
          </section>
        )}

        {/* Tab 3: Certified Listener Tide Queue */}
        {activeTab === "tide" && role === "listener" && (
          <section className="grid gap-5 lg:grid-cols-[1fr_1.3fr] echo-rise">
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display italic text-[22px] text-foreground">
                  Floating Letters ({tideLetters.length})
                </h2>
                {!certified && (
                  <span className="font-body text-[10px] text-muted-foreground">
                    Finish formation to reply
                  </span>
                )}
              </div>

              {tideLetters.length === 0 ? (
                <div className="echo-paper rounded-2xl border border-border/70 p-6 text-center">
                  <p className="font-display italic text-[20px] text-foreground">
                    The shore is quiet
                  </p>
                  <p className="font-body text-[12px] text-muted-foreground mt-1">
                    No open bottle letters are awaiting a reply right now.
                  </p>
                </div>
              ) : (
                tideLetters.map((letter) => {
                  const isSelected = selectedTideLetter?.id === letter.id;
                  return (
                    <button
                      key={letter.id}
                      type="button"
                      onClick={() => handleSelectTideLetter(letter.id)}
                      className={cn(
                        "echo-paper rounded-2xl border p-4 text-left transition-colors echo-fade",
                        isSelected
                          ? "border-primary bg-primary/[0.05]"
                          : "border-border/70 hover:border-primary/40"
                      )}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="font-body text-[10px] uppercase tracking-wider text-primary">
                          {letter.topic} · {letter.language}
                        </span>
                        <span className="font-body text-[10px] text-muted-foreground tabular-nums">
                          {letter.status === "answered"
                            ? "Answered"
                            : formatBottleCountdown(letter.expires_at)}
                        </span>
                      </div>
                      <p className="font-body text-[12px] text-foreground line-clamp-2 leading-relaxed">
                        {letter.letter_text}
                      </p>
                      <p className="font-body text-[10px] text-muted-foreground mt-2 tabular-nums">
                        {letter.word_count} words · Status: {letter.status}
                      </p>
                    </button>
                  );
                })
              )}
            </div>

            {selectedTideLetter ? (
              <div className="echo-paper rounded-2xl border border-border/70 p-5 sm:p-6 h-fit">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 font-body text-[10px] uppercase tracking-wider text-primary">
                    {selectedTideLetter.topic}
                  </span>
                  <span className="font-body text-[11px] text-muted-foreground tabular-nums">
                    {formatBottleCountdown(selectedTideLetter.expires_at)}
                  </span>
                </div>

                <blockquote className="rounded-xl border border-border/70 bg-background/70 p-4 font-body text-[13px] leading-relaxed text-foreground whitespace-pre-wrap">
                  {selectedTideLetter.letter_text}
                </blockquote>

                {selectedTideLetter.status === "answered" && selectedTideLetter.response_text ? (
                  <div className="mt-4 rounded-xl border border-primary/30 bg-primary/[0.06] p-4">
                    <p className="font-body text-[10px] uppercase tracking-wider text-primary mb-1">
                      Sent Response
                    </p>
                    <p className="font-body text-[13px] leading-relaxed text-foreground whitespace-pre-wrap">
                      {selectedTideLetter.response_text}
                    </p>
                  </div>
                ) : selectedTideLetter.status === "claimed" &&
                  selectedTideLetter.listener_id &&
                  selectedTideLetter.listener_id !== userId ? (
                  <div className="mt-4 rounded-xl border border-border bg-muted/40 p-4">
                    <p className="font-body text-[12px] text-muted-foreground">
                      Another certified Listener is currently drafting a gentle response to this letter.
                    </p>
                  </div>
                ) : !certified ? (
                  <div className="mt-4 rounded-xl border border-border bg-muted/40 p-4">
                    <p className="font-body text-[12px] text-foreground">
                      Complete the 9-step Active Listening Formation to respond to bottle letters.
                    </p>
                    <EchoButton
                      size="sm"
                      variant="solid"
                      onClick={() => navigate("/formation")}
                      className="mt-3 rounded-full"
                    >
                      Open Formation →
                    </EchoButton>
                  </div>
                ) : (
                  <div className="mt-4 flex flex-col gap-3">
                    {selectedTideLetter.status === "open" && (
                      <div className="flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-background/60 px-3.5 py-2.5">
                        <span className="font-body text-[11px] text-muted-foreground">
                          Hold this letter softly while you draft so another listener doesn&apos;t double-reply.
                        </span>
                        <EchoButton
                          size="sm"
                          variant="outline"
                          onClick={() => void handleClaimLetter(selectedTideLetter.id)}
                          className="rounded-full shrink-0"
                        >
                          Claim letter
                        </EchoButton>
                      </div>
                    )}

                    <div className="rounded-xl border border-border/60 bg-background/50 p-3">
                      <p className="font-body text-[10px] uppercase tracking-[0.18em] text-muted-foreground mb-2">
                        Compassionate Reply Checklist
                      </p>
                      <div className="flex flex-col gap-1.5">
                        {COMPASSION_CHECKLIST.map((item, idx) => (
                          <button
                            key={item}
                            type="button"
                            onClick={() =>
                              setCheckedGuides((prev) =>
                                prev.map((v, i) => (i === idx ? !v : v))
                              )
                            }
                            className="flex items-center gap-2 text-left font-body text-[11px] text-foreground"
                          >
                            <span
                              className={cn(
                                "h-4 w-4 rounded border flex items-center justify-center shrink-0",
                                checkedGuides[idx]
                                  ? "border-primary bg-primary text-primary-foreground"
                                  : "border-border bg-background"
                              )}
                            >
                              {checkedGuides[idx] && <Check className="h-3 w-3" />}
                            </span>
                            <span>{item}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <label htmlFor="bottle-reply-input" className="sr-only">
                      Compassionate listener reply
                    </label>
                    <textarea
                      id="bottle-reply-input"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      rows={5}
                      placeholder="Write one unhurried, deeply attentive letter back..."
                      className="w-full rounded-xl border border-border bg-background/85 p-3.5 font-body text-[13px] leading-relaxed text-foreground placeholder:text-muted-foreground outline-none focus:border-primary/60 resize-y"
                    />
                    <div className="flex justify-end">
                      <EchoButton
                        variant="solid"
                        size="md"
                        disabled={sendingReply || !replyText.trim()}
                        onClick={handleSendReply}
                        className="rounded-full px-5"
                      >
                        {sendingReply ? "Sending reply…" : "Send Compassionate Reply"}
                      </EchoButton>
                    </div>
                  </div>
                )}
              </div>
            ) : null}
          </section>
        )}
      </main>
    </div>
  );
};

export default Letters;
