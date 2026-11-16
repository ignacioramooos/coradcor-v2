import { useLocation, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { EchoButton } from "@/components/echo/EchoButton";

const NotFound = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (import.meta.env.DEV) {
      console.warn("404:", location.pathname);
    }
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="echo-paper w-full max-w-[440px] rounded-[var(--radius)] border border-border/70 px-7 py-10 text-center">
        <p className="font-body text-[11px] uppercase tracking-[0.28em] text-muted-foreground">
          Nothing here
        </p>
        <h1 className="mt-5 font-display text-[44px] italic leading-none text-foreground">
          404
        </h1>
        <p className="mt-5 font-display text-[18px] italic leading-[1.4] text-foreground">
          This page hasn't been written yet.
        </p>
        <p className="mt-3 font-body text-[12px] leading-6 text-muted-foreground">
          The path <span className="font-mono text-foreground/80">{location.pathname}</span> doesn't exist —
          maybe a typo, maybe a path that quietly moved.
        </p>
        <div className="mt-7 flex flex-col items-stretch gap-2 sm:flex-row sm:justify-center">
          <EchoButton
            variant="solid"
            size="md"
            onClick={() => navigate("/")}
            className="w-full rounded-full px-6 sm:w-auto"
          >
            Return home
          </EchoButton>
          <EchoButton
            variant="outline"
            size="md"
            onClick={() => navigate("/about")}
            className="w-full rounded-full px-6 sm:w-auto"
          >
            About Cor ad Cor
          </EchoButton>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
