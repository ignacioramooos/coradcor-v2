import { ReactNode } from "react";
import { Link } from "react-router-dom";
import { EchoLogo } from "@/components/echo/EchoLogo";

const AuthShell = ({ children }: { children: ReactNode }) => (
  <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
    <div
      className="echo-paper w-full rounded-[18px] border border-border/70 echo-card-shadow"
      style={{ maxWidth: 420 }}
    >
      <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-border/60">
        <EchoLogo />
        <Link
          to="/"
          className="font-body text-[11px] uppercase tracking-[0.22em] text-muted-foreground hover:text-foreground no-underline echo-fade"
        >
          ← Home
        </Link>
      </div>
      <div className="px-6 py-6 sm:px-7 sm:py-7">{children}</div>
    </div>
  </div>
);

export { AuthShell };
