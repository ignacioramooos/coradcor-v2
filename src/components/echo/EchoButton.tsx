import React from "react";
import { cn } from "@/lib/utils";

interface EchoButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "outline" | "solid" | "ghost";
  size?: "sm" | "md" | "lg";
}

const EchoButton = React.forwardRef<HTMLButtonElement, EchoButtonProps>(
  ({ variant = "outline", size = "md", className = "", children, ...props }, ref) => {
    const base =
      "font-body inline-flex items-center justify-center echo-fade cursor-pointer select-none rounded-[10px] border disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background";
    const sizeClass =
      size === "sm"
        ? "px-3 py-1.5 text-[12px]"
        : size === "lg"
        ? "px-5 py-3 text-[14px]"
        : "px-4 py-2 text-[13px]";
    const variantClass =
      variant === "solid"
        ? "bg-primary text-primary-foreground border-primary hover:opacity-90"
        : variant === "ghost"
        ? "bg-transparent text-foreground border-transparent hover:bg-muted"
        : "bg-card text-foreground border-border hover:bg-muted";

    return (
      <button
        ref={ref}
        className={cn(base, sizeClass, variantClass, className)}
        {...props}
      >
        {children}
      </button>
    );
  }
);

EchoButton.displayName = "EchoButton";
export { EchoButton };
