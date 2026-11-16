import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

interface AppearanceState {
  bgUrl: string | null;
  bgIntensity: number;
  loading: boolean;
}

/**
 * Loads the current user's appearance settings (background image + intensity)
 * from whichever profile table they belong to (listener_profiles or seeker_profiles),
 * falling back to localStorage when optional appearance columns are not present.
 */
export function useAppearance(): AppearanceState {
  const [bgUrl, setBgUrl] = useState<string | null>(null);
  const [bgIntensity, setBgIntensity] = useState(20);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user) {
          setLoading(false);
          return;
        }

        let localBgUrl: string | null = null;
        let localIntensity = 20;
        try {
          localBgUrl = window.localStorage.getItem(`cac_bg_url_${user.id}`);
          const rawIntensity = window.localStorage.getItem(`cac_bg_intensity_${user.id}`);
          if (rawIntensity && !Number.isNaN(Number(rawIntensity))) {
            localIntensity = Number(rawIntensity);
          }
        } catch {
          // ignore
        }

        const { data: lp } = await (supabase as any)
          .from("listener_profiles")
          .select("*")
          .eq("user_id", user.id)
          .maybeSingle();

        if (lp) {
          setBgUrl(lp.chat_bg_url || localBgUrl || null);
          setBgIntensity(lp.chat_bg_intensity ?? localIntensity);
          setLoading(false);
          return;
        }

        const { data: sp } = await (supabase as any)
          .from("seeker_profiles")
          .select("*")
          .eq("user_id", user.id)
          .maybeSingle();

        if (sp) {
          setBgUrl(sp.chat_bg_url || localBgUrl || null);
          setBgIntensity(sp.chat_bg_intensity ?? localIntensity);
        } else {
          setBgUrl(localBgUrl);
          setBgIntensity(localIntensity);
        }
        setLoading(false);
      } catch {
        setLoading(false);
      }
    };
    load();
  }, []);

  return { bgUrl, bgIntensity, loading };
}

