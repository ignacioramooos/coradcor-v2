import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

const getStoredTheme = (userId?: string | null): "light" | "dark" => {
  try {
    if (userId) {
      const userTheme = window.localStorage.getItem(`cac_theme_${userId}`);
      if (userTheme === "dark" || userTheme === "light") return userTheme;
    }
    const globalTheme = window.localStorage.getItem("cac_theme");
    if (globalTheme === "dark" || globalTheme === "light") return globalTheme;
  } catch {
    // ignore storage errors
  }
  return "light";
};

async function applyThemeForUser(userId: string) {
  const fallbackTheme = getStoredTheme(userId);
  document.documentElement.setAttribute("data-theme", fallbackTheme);

  try {
    // Select * so PostgREST does not return 400 if optional appearance columns
    // have not been migrated on the remote table yet.
    const { data: lp } = await (supabase as any)
      .from("listener_profiles")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();

    if (lp) {
      const resolved = lp.theme === "dark" || lp.theme === "light" ? lp.theme : fallbackTheme;
      document.documentElement.setAttribute("data-theme", resolved);
      return;
    }

    const { data: sp } = await (supabase as any)
      .from("seeker_profiles")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();

    if (sp) {
      const resolved = sp.theme === "dark" || sp.theme === "light" ? sp.theme : fallbackTheme;
      document.documentElement.setAttribute("data-theme", resolved);
    }
  } catch {
    document.documentElement.setAttribute("data-theme", fallbackTheme);
  }
}

export function useThemeInit() {
  useEffect(() => {
    const apply = async () => {
      try {
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) {
          document.documentElement.setAttribute("data-theme", getStoredTheme());
        } else if (session?.user?.id) {
          await applyThemeForUser(session.user.id);
        } else {
          document.documentElement.setAttribute("data-theme", getStoredTheme());
        }
      } catch {
        document.documentElement.setAttribute("data-theme", getStoredTheme());
      }
    };
    apply();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      if (!session) {
        document.documentElement.setAttribute("data-theme", getStoredTheme());
      } else {
        applyThemeForUser(session.user.id);
      }
    });
    return () => subscription.unsubscribe();
  }, []);
}

