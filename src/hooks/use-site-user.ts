import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface SiteUser {
  id: string;
  username: string;
  avatarUrl: string | null;
}

async function loadUser(id: string, email: string | undefined): Promise<SiteUser> {
  const [{ data: p }, { data: lp }, { data: sp }] = await Promise.all([
    supabase.from("profiles").select("username, avatar_url").eq("id", id).maybeSingle(),
    supabase.from("listener_profiles").select("username, avatar_url").eq("user_id", id).maybeSingle(),
    supabase.from("seeker_profiles").select("username").eq("user_id", id).maybeSingle(),
  ]);
  const username = p?.username || lp?.username || sp?.username || email?.split("@")[0] || "friend";
  return { id, username, avatarUrl: p?.avatar_url || lp?.avatar_url || null };
}

/** Current signed-in user (with chosen handle) or null. Never exposes real names. */
export function useSiteUser() {
  const [user, setUser] = useState<SiteUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const apply = async (id: string | undefined, email: string | undefined) => {
      if (!id) {
        if (!cancelled) { setUser(null); setReady(true); }
        return;
      }
      const u = await loadUser(id, email);
      if (!cancelled) { setUser(u); setReady(true); }
    };
    supabase.auth.getSession().then(({ data }) => apply(data.session?.user.id, data.session?.user.email));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => {
      setTimeout(() => apply(s?.user.id, s?.user.email), 0);
    });
    return () => { cancelled = true; subscription.unsubscribe(); };
  }, []);

  return { user, ready };
}
