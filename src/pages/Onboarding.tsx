import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { createProfileForRole, type AppRole } from "@/lib/profiles";
import { EchoLogo } from "@/components/echo/EchoLogo";

const Onboarding = () => {
  const navigate = useNavigate();
  const [loadingRole, setLoadingRole] = useState<AppRole | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const checkUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) navigate("/login", { replace: true });
    };
    checkUser();
  }, [navigate]);

  const chooseRole = async (role: AppRole) => {
    setLoadingRole(role);
    setError("");

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      navigate("/login", { replace: true });
      return;
    }

    try {
      await createProfileForRole(user, role, user.user_metadata || {});
      navigate(role === "listener" ? "/dashboard/listener" : "/dashboard/seeker", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not finish account setup.");
      setLoadingRole(null);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="sticky top-0 z-20 border-b border-border/70 bg-background/85 backdrop-blur px-4 py-3 sm:px-6">
        <div className="mx-auto w-full max-w-[720px] flex items-center justify-between">
          <EchoLogo />
        </div>
      </header>
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="echo-paper echo-rise w-full max-w-[540px] rounded-[18px] border border-border/70 p-6 sm:p-8 echo-card-shadow">
          <h1 className="font-display italic text-[36px] leading-tight text-foreground">
            Choose your room
          </h1>
          <p className="font-body text-[12px] text-muted-foreground mt-2 leading-6">
            Select how you want to use Cor ad Cor so we can prepare the right space for you.
          </p>

          <div className="grid sm:grid-cols-2 gap-3.5 mt-6">
            <button
              type="button"
              onClick={() => chooseRole("seeker")}
              disabled={!!loadingRole}
              className="group rounded-[var(--radius)] border border-border/80 bg-card/60 p-5 text-left echo-fade hover:border-primary/60 hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 flex flex-col justify-between"
            >
              <div>
                <span className="inline-flex items-center gap-1.5 font-display italic text-[24px] text-foreground">
                  <span aria-hidden="true" className="text-[12px] text-primary">●</span>
                  Seeker
                </span>
                <span className="block font-body text-[12px] text-muted-foreground mt-2 leading-5">
                  Write privately, reflect, and request a trained Listener whenever you want to be heard.
                </span>
              </div>
              <span className="mt-4 inline-block font-body text-[11px] text-foreground/80 group-hover:text-primary echo-fade">
                Open Seeker room →
              </span>
            </button>
            <button
              type="button"
              onClick={() => chooseRole("listener")}
              disabled={!!loadingRole}
              className="group rounded-[var(--radius)] border border-border/80 bg-card/60 p-5 text-left echo-fade hover:border-primary/60 hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 flex flex-col justify-between"
            >
              <div>
                <span className="inline-flex items-center gap-1.5 font-display italic text-[24px] text-foreground">
                  <span aria-hidden="true" className="text-[12px] text-primary">●</span>
                  Listener
                </span>
                <span className="block font-body text-[12px] text-muted-foreground mt-2 leading-5">
                  Complete the 9-stage Active Listening Formation and hold space in the waiting queue.
                </span>
              </div>
              <span className="mt-4 inline-block font-body text-[11px] text-foreground/80 group-hover:text-primary echo-fade">
                Start Formation path →
              </span>
            </button>
          </div>

          {loadingRole && (
            <p className="font-body text-[11px] text-muted-foreground mt-4">Preparing your {loadingRole} space…</p>
          )}
          {error && (
            <p role="alert" className="font-body text-[11px] text-destructive mt-4">
              ⚠ {error}
            </p>
          )}
        </div>
      </main>
    </div>
  );
};

export default Onboarding;

