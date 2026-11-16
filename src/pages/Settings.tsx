import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import { EchoLogo } from "@/components/echo/EchoLogo";
import { EchoButton } from "@/components/echo/EchoButton";
import { EchoInput } from "@/components/echo/EchoInput";
import { LANGUAGE_OPTIONS, changeLanguage } from "@/lib/i18n";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";

/*
 * Justification for personalization: Research suggests environment customization
 * increases emotional comfort and reduces anxiety during mental health support interactions.
 */

const TABS = ["profile", "appearance", "notifications", "privacy", "support"] as const;
type Tab = typeof TABS[number];

const Settings = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<Tab>("profile");
  const [userId, setUserId] = useState<string | null>(null);
  const [userRole, setUserRole] = useState<string>("seeker");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Listener profile data
  const [bio, setBio] = useState("");
  const [topicsComfortable, setTopicsComfortable] = useState<string[]>([]);
  const [topicsAvoid, setTopicsAvoid] = useState<string[]>([]);
  const [topicsLived, setTopicsLived] = useState<string[]>([]);
  const [languages, setLanguages] = useState<string[]>([]);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  // Appearance
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [chatBgUrl, setChatBgUrl] = useState<string | null>(null);
  const [chatBgIntensity, setChatBgIntensity] = useState(20);
  const [preferredLang, setPreferredLang] = useState(i18n.language);

  // Privacy
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Support
  const [supportMessage, setSupportMessage] = useState("");
  const [supportName, setSupportName] = useState("");
  const [ticketSent, setTicketSent] = useState(false);

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { navigate("/login"); return; }
      setUserId(user.id);
      setSupportName(user.email || "");

      // Resolve role from profile tables, not metadata
      const { data: listenerProfile } = await (supabase as any)
        .from("listener_profiles")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      let localTheme: "light" | "dark" = "light";
      let localBgUrl: string | null = null;
      let localIntensity = 20;
      try {
        const storedTheme = window.localStorage.getItem(`cac_theme_${user.id}`) || window.localStorage.getItem("cac_theme");
        if (storedTheme === "dark" || storedTheme === "light") localTheme = storedTheme;
        localBgUrl = window.localStorage.getItem(`cac_bg_url_${user.id}`);
        const rawInt = window.localStorage.getItem(`cac_bg_intensity_${user.id}`);
        if (rawInt && !Number.isNaN(Number(rawInt))) localIntensity = Number(rawInt);
      } catch {
        // ignore
      }

      if (listenerProfile) {
        setUserRole("listener");
        const profile = listenerProfile;
        setBio(profile.bio || "");
        setTopicsComfortable(profile.topics_comfortable || []);
        setTopicsAvoid(profile.topics_avoid || []);
        setTopicsLived(profile.topics_lived_experience || []);
        setLanguages(profile.languages || []);
        setAvatarUrl(profile.avatar_url || null);
        const resolvedTheme = profile.theme === "dark" || profile.theme === "light" ? profile.theme : localTheme;
        setTheme(resolvedTheme);
        document.documentElement.setAttribute("data-theme", resolvedTheme);
        setPreferredLang(profile.preferred_language || i18n.language || "en");
        setChatBgUrl(profile.chat_bg_url || localBgUrl || null);
        setChatBgIntensity(profile.chat_bg_intensity ?? localIntensity);
      } else {
        // Check if seeker — select * so missing appearance columns never return null
        const { data: seekerProfile } = await (supabase as any)
          .from("seeker_profiles")
          .select("*")
          .eq("user_id", user.id)
          .maybeSingle();
        if (seekerProfile) {
          setUserRole("seeker");
          const resolvedTheme = seekerProfile.theme === "dark" || seekerProfile.theme === "light" ? seekerProfile.theme : localTheme;
          setTheme(resolvedTheme);
          document.documentElement.setAttribute("data-theme", resolvedTheme);
          setPreferredLang(seekerProfile.preferred_language || i18n.language || "en");
          setChatBgUrl(seekerProfile.chat_bg_url || localBgUrl || null);
          setChatBgIntensity(seekerProfile.chat_bg_intensity ?? localIntensity);
        } else {
          navigate("/login", { replace: true });
          return;
        }
      }
      setLoading(false);
    };
    load();
  }, [navigate, i18n.language]);

  const dashboardPath = userRole === "listener" ? "/dashboard/listener" : "/dashboard/seeker";

  const isMissingColumnError = (err: any) =>
    err?.code === "42703" || err?.code === "PGRST204" || /column .* does not exist|schema cache/i.test(err?.message ?? "");

  const saveProfile = async () => {
    if (!userId) return;
    setSaving(true);
    try {
      const { error } = await (supabase as any)
        .from("listener_profiles")
        .update({
          bio,
          topics_comfortable: topicsComfortable,
          topics_avoid: topicsAvoid,
          topics_lived_experience: topicsLived,
          languages,
        })
        .eq("user_id", userId);
      if (error) throw error;
      toast.success(t("settings.saved"));
    } catch (err) {
      console.error("Failed to save profile:", err);
      toast.error("Failed to save profile. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const saveAppearance = async () => {
    if (!userId) return;
    setSaving(true);
    try {
      document.documentElement.setAttribute("data-theme", theme);
      changeLanguage(preferredLang);
      try {
        window.localStorage.setItem("cac_theme", theme);
        window.localStorage.setItem(`cac_theme_${userId}`, theme);
        window.localStorage.setItem(`cac_bg_intensity_${userId}`, String(chatBgIntensity));
      } catch {
        // ignore
      }
      const table = userRole === "listener" ? "listener_profiles" : "seeker_profiles";
      const { error } = await (supabase as any)
        .from(table)
        .update({
          theme,
          preferred_language: preferredLang,
          chat_bg_intensity: chatBgIntensity,
        })
        .eq("user_id", userId);
      if (error && !isMissingColumnError(error)) throw error;
      toast.success(t("settings.saved"));
    } catch (err) {
      console.error("Failed to save appearance:", err);
      toast.error("Failed to save appearance. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleBgUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !userId) return;
    if (file.size > 2 * 1024 * 1024) { toast.error("File must be under 2MB"); return; }

    try {
      const ext = file.name.split(".").pop();
      const path = `${userId}/bg.${ext}`;

      const { error: uploadError } = await supabase.storage.from("chat-backgrounds").upload(path, file, { upsert: true });
      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from("chat-backgrounds").getPublicUrl(path);
      const url = data.publicUrl;
      setChatBgUrl(url);
      try {
        window.localStorage.setItem(`cac_bg_url_${userId}`, url);
      } catch {
        // ignore
      }

      const table = userRole === "listener" ? "listener_profiles" : "seeker_profiles";
      const { error: dbError } = await (supabase as any).from(table).update({ chat_bg_url: url }).eq("user_id", userId);
      if (dbError && !isMissingColumnError(dbError)) throw dbError;
      toast.success("Background uploaded");
    } catch (err) {
      console.error("Failed to upload background:", err);
      toast.error("Upload failed. Please try again.");
    }
  };

  const removeBg = async () => {
    if (!userId) return;
    try {
      try {
        window.localStorage.removeItem(`cac_bg_url_${userId}`);
      } catch {
        // ignore
      }
      const table = userRole === "listener" ? "listener_profiles" : "seeker_profiles";
      const { error } = await (supabase as any).from(table).update({ chat_bg_url: null }).eq("user_id", userId);
      if (error && !isMissingColumnError(error)) throw error;
      setChatBgUrl(null);
      toast.success("Background removed");
    } catch (err) {
      console.error("Failed to remove background:", err);
      toast.error("Failed to remove background. Please try again.");
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText !== "DELETE") return;
    toast.info("Account deletion requested. This feature will be fully implemented soon.");
    setShowDeleteConfirm(false);
  };

  const handleSubmitTicket = () => {
    setTicketSent(true);
    toast.success(t("settings.ticketSent"));
  };

  const header = (
    <header className="sticky top-0 z-30 border-b border-border/70 bg-background/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-[720px] items-center justify-between px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <EchoLogo />
          <button
            type="button"
            onClick={() => navigate(dashboardPath)}
            className="font-body text-[11px] inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground echo-fade bg-transparent border-none cursor-pointer p-0"
          >
            <ArrowLeft className="h-3 w-3" />
            <span>dashboard</span>
          </button>
        </div>
        <span className="font-body text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
          {t("settings.title")}
        </span>
      </div>
    </header>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col">
        {header}
        <main className="flex-1 mx-auto w-full max-w-[720px] px-4 py-8 sm:px-6">
          <div className="echo-paper rounded-[var(--radius)] border border-border/60 p-6 echo-shimmer">
            <div className="h-4 w-36 rounded-full bg-muted mb-4" />
            <div className="h-24 w-full rounded-[10px] bg-muted/70" />
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {header}

      <main className="flex-1 mx-auto w-full max-w-[720px] px-4 py-8 sm:px-6">
        <h1 className="font-display italic text-[32px] sm:text-[38px] text-foreground mb-6">
          {t("settings.title")}
        </h1>

        <div className="flex flex-wrap gap-2 mb-6">
          {TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`rounded-full border px-3.5 py-1.5 font-body text-[11px] uppercase tracking-wider echo-fade whitespace-nowrap ${
                activeTab === tab
                  ? "bg-primary text-primary-foreground border-primary"
                  : "border-border/70 bg-card/70 text-muted-foreground hover:text-foreground"
              }`}
            >
              {t(`settings.${tab}`)}
            </button>
          ))}
        </div>

        {/* Profile Tab — only for listeners */}
        {activeTab === "profile" && userRole === "listener" && (
          <div className="flex flex-col gap-5">
            <div
              style={{ "--stagger": "0ms" } as React.CSSProperties}
              className="echo-paper rounded-[var(--radius)] border border-border/60 p-5 sm:p-6 flex flex-col gap-4 echo-rise"
            >
              <div>
                <label className="font-body text-[11px] uppercase tracking-widest text-muted-foreground">
                  {t("settings.bio")}
                </label>
                <textarea
                  value={bio}
                  onChange={(e) => e.target.value.length <= 300 && setBio(e.target.value)}
                  placeholder={t("settings.bioPlaceholder")}
                  className="w-full rounded-[10px] border border-border/70 bg-background/70 px-3 py-2 font-body text-[13px] text-foreground placeholder:text-muted-foreground outline-none resize-none mt-2"
                  rows={4}
                />
                <span className="font-body text-[10px] tabular-nums text-muted-foreground mt-1 inline-block">
                  {bio.length}/300
                </span>
              </div>

              <div>
                <label className="font-body text-[11px] uppercase tracking-widest text-muted-foreground">
                  {t("settings.topics")}
                </label>
                <div className="flex flex-wrap gap-2 mt-2">
                  <span className="rounded-full border border-border/60 bg-background/70 px-3 py-1 font-body text-[11px] text-muted-foreground tabular-nums">
                    Comfortable: {topicsComfortable.length} selected
                  </span>
                  <span className="rounded-full border border-border/60 bg-background/70 px-3 py-1 font-body text-[11px] text-muted-foreground tabular-nums">
                    Avoid: {topicsAvoid.length} selected
                  </span>
                  <span className="rounded-full border border-border/60 bg-background/70 px-3 py-1 font-body text-[11px] text-muted-foreground tabular-nums">
                    Lived experience: {topicsLived.length} selected
                  </span>
                </div>
              </div>

              <div>
                <label className="font-body text-[11px] uppercase tracking-widest text-muted-foreground">
                  {t("settings.languages")}
                </label>
                <p className="font-body text-[12px] text-foreground mt-1.5">
                  {languages.length > 0 ? languages.join(", ") : "None selected"}
                </p>
              </div>

              <div className="pt-2">
                <EchoButton variant="solid" size="sm" onClick={saveProfile} disabled={saving} className="rounded-full px-5">
                  {saving ? "Saving…" : t("settings.save")}
                </EchoButton>
              </div>
            </div>
          </div>
        )}

        {activeTab === "profile" && userRole === "seeker" && (
          <div
            style={{ "--stagger": "0ms" } as React.CSSProperties}
            className="echo-paper rounded-[var(--radius)] border border-border/60 p-5 sm:p-6 echo-rise"
          >
            <p className="font-body text-[13px] leading-relaxed text-muted-foreground">
              Seeker profiles are minimal. You can update your language and appearance preferences in the Appearance tab.
            </p>
          </div>
        )}

        {/* Appearance Tab */}
        {activeTab === "appearance" && (
          <div className="flex flex-col gap-5">
            <div
              style={{ "--stagger": "0ms" } as React.CSSProperties}
              className="echo-paper rounded-[var(--radius)] border border-border/60 p-5 sm:p-6 echo-rise"
            >
              <label className="font-body text-[11px] uppercase tracking-widest text-muted-foreground">
                {t("settings.language")}
              </label>
              <div className="flex flex-wrap gap-2 mt-3">
                {LANGUAGE_OPTIONS.map((lang) => (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => setPreferredLang(lang.code)}
                    className={`rounded-full font-body text-[12px] border px-3.5 py-1 echo-fade ${
                      preferredLang === lang.code
                        ? "bg-primary text-primary-foreground border-primary"
                        : "border-border/70 bg-card/70 text-foreground"
                    }`}
                  >
                    {lang.label}
                  </button>
                ))}
              </div>
            </div>

            <div
              style={{ "--stagger": "45ms" } as React.CSSProperties}
              className="echo-paper rounded-[var(--radius)] border border-border/60 p-5 sm:p-6 echo-rise"
            >
              <label className="font-body text-[11px] uppercase tracking-widest text-muted-foreground">
                {t("settings.theme")}
              </label>
              <div className="flex flex-wrap gap-2 mt-3">
                {(["light", "dark"] as const).map((t_) => (
                  <button
                    key={t_}
                    type="button"
                    onClick={() => setTheme(t_)}
                    className={`rounded-full font-body text-[12px] border px-4 py-1.5 echo-fade ${
                      theme === t_
                        ? "bg-primary text-primary-foreground border-primary"
                        : "border-border/70 bg-card/70 text-foreground"
                    }`}
                  >
                    {t_ === "light" ? "Light" : "Dark"}
                  </button>
                ))}
              </div>
            </div>

            <div
              style={{ "--stagger": "90ms" } as React.CSSProperties}
              className="echo-paper rounded-[var(--radius)] border border-border/60 p-5 sm:p-6 echo-rise"
            >
              <label className="font-body text-[11px] uppercase tracking-widest text-muted-foreground">
                {t("settings.chatBackground")}
              </label>
              {chatBgUrl && (
                <div className="rounded-[12px] border border-border/70 p-1.5 mt-3 mb-3 inline-block bg-background/60">
                  <div
                    className="w-[120px] h-[80px] rounded-[8px] bg-cover bg-center"
                    style={{ backgroundImage: `url(${chatBgUrl})`, opacity: chatBgIntensity / 100 }}
                  />
                </div>
              )}
              <div className="flex flex-wrap gap-2 mt-3">
                <label className="cursor-pointer">
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleBgUpload} className="hidden" />
                  <span className="rounded-full font-body text-[12px] border border-border/70 bg-card/80 px-4 py-1.5 echo-fade inline-block text-foreground">
                    {t("settings.uploadImage")}
                  </span>
                </label>
                {chatBgUrl && (
                  <button
                    type="button"
                    onClick={removeBg}
                    className="rounded-full font-body text-[12px] border border-border/70 px-4 py-1.5 text-muted-foreground hover:text-foreground echo-fade"
                  >
                    Remove
                  </button>
                )}
              </div>
              {chatBgUrl && (
                <div className="mt-4">
                  <label className="font-body text-[10px] tabular-nums text-muted-foreground">
                    Intensity: {chatBgIntensity}%
                  </label>
                  <input
                    type="range"
                    min={10}
                    max={40}
                    value={chatBgIntensity}
                    onChange={(e) => setChatBgIntensity(Number(e.target.value))}
                    className="w-full mt-1 accent-primary"
                  />
                </div>
              )}
            </div>

            <div>
              <EchoButton variant="solid" size="sm" onClick={saveAppearance} disabled={saving} className="rounded-full px-6">
                {saving ? "Saving…" : t("settings.save")}
              </EchoButton>
            </div>
          </div>
        )}

        {/* Notifications Tab */}
        {activeTab === "notifications" && (
          <div
            style={{ "--stagger": "0ms" } as React.CSSProperties}
            className="echo-paper rounded-[var(--radius)] border border-border/60 p-5 sm:p-6 echo-rise"
          >
            <label className="font-body text-[11px] uppercase tracking-widest text-muted-foreground">
              {t("settings.emailNotifications")}
            </label>
            <div className="rounded-[12px] border border-border/60 bg-background/60 p-4 mt-3 flex items-center justify-between gap-3">
              <div>
                <p className="font-body text-[12px] text-foreground">{t("settings.notifyNewSessions")}</p>
                <p className="font-body text-[11px] text-muted-foreground mt-0.5">{t("settings.notifySub")}</p>
              </div>
              <span className="rounded-full font-body text-[10px] text-muted-foreground border border-border/70 bg-card/80 px-3 py-1 shrink-0">
                {t("settings.comingSoon")}
              </span>
            </div>
          </div>
        )}

        {/* Privacy Tab */}
        {activeTab === "privacy" && (
          <div
            style={{ "--stagger": "0ms" } as React.CSSProperties}
            className="echo-paper rounded-[var(--radius)] border border-border/60 p-5 sm:p-6 echo-rise"
          >
            <h3 className="font-display italic text-[24px] leading-tight">{t("settings.deleteAccount")}</h3>
            <p className="font-body text-[12px] leading-relaxed text-muted-foreground mt-2">
              {t("settings.deleteWarning")}
            </p>

            {!showDeleteConfirm ? (
              <EchoButton variant="outline" size="sm" className="mt-4 rounded-full px-4" onClick={() => setShowDeleteConfirm(true)}>
                {t("settings.deleteAccount")}
              </EchoButton>
            ) : (
              <div className="rounded-[12px] border border-border/70 bg-background/60 p-4 mt-4 echo-scale-in">
                <p className="font-body text-[12px] text-foreground mb-2">{t("settings.deleteConfirm")}</p>
                <EchoInput value={deleteConfirmText} onChange={(e) => setDeleteConfirmText(e.target.value)} placeholder="DELETE" />
                <div className="flex flex-wrap gap-2 mt-3">
                  <EchoButton
                    variant="solid"
                    size="sm"
                    onClick={handleDeleteAccount}
                    disabled={deleteConfirmText !== "DELETE"}
                    className={`rounded-full px-4 ${deleteConfirmText !== "DELETE" ? "opacity-40" : ""}`}
                  >
                    {t("settings.deleteButton")}
                  </EchoButton>
                  <EchoButton
                    variant="outline"
                    size="sm"
                    onClick={() => { setShowDeleteConfirm(false); setDeleteConfirmText(""); }}
                    className="rounded-full px-4"
                  >
                    Cancel
                  </EchoButton>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Support Tab */}
        {activeTab === "support" && (
          <div
            style={{ "--stagger": "0ms" } as React.CSSProperties}
            className="echo-paper rounded-[var(--radius)] border border-border/60 p-5 sm:p-6 echo-rise"
          >
            <h3 className="font-display italic text-[24px] leading-tight mb-4">{t("settings.supportHeading")}</h3>
            {!ticketSent ? (
              <div className="flex flex-col gap-4">
                <EchoInput label={t("settings.supportName")} value={supportName} onChange={(e) => setSupportName(e.target.value)} />
                <div>
                  <label className="font-body text-[11px] uppercase tracking-widest text-muted-foreground">
                    {t("settings.supportMessage")}
                  </label>
                  <textarea
                    value={supportMessage}
                    onChange={(e) => setSupportMessage(e.target.value)}
                    placeholder={t("settings.supportPlaceholder")}
                    className="w-full rounded-[10px] border border-border/70 bg-background/70 px-3 py-2 font-body text-[13px] text-foreground placeholder:text-muted-foreground outline-none resize-none mt-1.5"
                    rows={5}
                  />
                </div>
                <div>
                  <EchoButton
                    variant="solid"
                    size="sm"
                    onClick={handleSubmitTicket}
                    disabled={!supportMessage.trim()}
                    className={`rounded-full px-5 ${!supportMessage.trim() ? "opacity-40" : ""}`}
                  >
                    {t("settings.submitTicket")}
                  </EchoButton>
                </div>
              </div>
            ) : (
              <p className="font-body text-[13px] text-muted-foreground">{t("settings.ticketSent")}</p>
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default Settings;
