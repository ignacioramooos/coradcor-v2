import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

async function applyThemeForUser(userId: string) {
  try {
    // Try listener_profiles first
    const { data: lp, error: lpError } = await (supabase as any)
      .from("listener_profiles")
      .select("theme")
      .eq("user_id", userId)
      .maybeSingle();
    
    if (lpError) console.error("Failed to load listener theme:", lpError);
    if (lp) {
      document.documentElement.setAttribute("data-theme", lp.theme || "light");
      return;
    }
    
    // seeker_profiles - for consistency, also check it
    const { data: sp, error: spError } = await (supabase as any)
      .from("seeker_profiles")
      .select("theme")
      .eq("user_id", userId)
      .maybeSingle();
    
    if (spError) console.error("Failed to load seeker theme:", spError);
    if (sp?.theme) {
      document.documentElement.setAttribute("data-theme", sp.theme);
    } else {
      document.documentElement.setAttribute("data-theme", "light");
    }
  } catch (err) {
    console.error("Error applying theme:", err);
    document.documentElement.setAttribute("data-theme", "light");
  }
}

export function useThemeInit() {
  useEffect(() => {
    const apply = async () => {
      try {
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) {
          console.error("Failed to get session for theme:", sessionError);
          document.documentElement.setAttribute("data-theme", "light");
        } else if (session?.user?.id) {
          await applyThemeForUser(session.user.id);
        } else {
          document.documentElement.setAttribute("data-theme", "light");
        }
      } catch (err) {
        console.error("Error in theme init:", err);
        document.documentElement.setAttribute("data-theme", "light");
      }
    };
    apply();

    const { data: { subscription }, error: subError } = supabase.auth.onAuthStateChange((_e, session) => {
      if (subError) {
        console.error("Auth subscription error:", subError);
      }
      if (!session) {
        document.documentElement.setAttribute("data-theme", "light");
      } else {
        applyThemeForUser(session.user.id);
      }
    });
    return () => subscription.unsubscribe();
  }, []);
}
