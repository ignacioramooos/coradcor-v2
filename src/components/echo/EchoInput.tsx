import React from "react";
import { cn } from "@/lib/utils";

interface EchoInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
}

const EchoInput = React.forwardRef<HTMLInputElement, EchoInputProps>(
  ({ label, hint, error, className = "", id, ...props }, ref) => {
    const inputId = id || label?.toLowerCase().replace(/\s+/g, "-");

    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="font-body text-[11px] uppercase tracking-[0.2em] text-muted-foreground"
          >
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          className={cn(
            "w-full rounded-[10px] border bg-card px-3 py-2.5 font-body text-[14px] text-foreground placeholder:text-muted-foreground outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/20",
            error ? "border-destructive" : "border-input",
            className,
          )}
          {...props}
        />
        {hint && !error && (
          <span className="font-body text-[11px] text-muted-foreground">{hint}</span>
        )}
        {error && (
          <span className="font-body text-[11px] text-destructive">⚠ {error}</span>
        )}
      </div>
    );
  }
);

EchoInput.displayName = "EchoInput";
export { EchoInput };
