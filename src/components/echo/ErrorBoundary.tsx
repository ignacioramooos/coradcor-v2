import { Component, ErrorInfo, ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

/**
 * Root-level error boundary. Catches any uncaught render-tree error
 * and shows a calm, branded fallback instead of a blank white screen.
 *
 * Production resilience layer — pairs with Suspense's RouteFallback.
 */
class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Surface to dev tools; in production this hooks into logging downstream.
    // eslint-disable-next-line no-console
    console.error("[ErrorBoundary]", error, info.componentStack);
  }

  private handleReset = () => {
    this.setState({ error: null });
  };

  private handleHome = () => {
    window.location.href = "/";
  };

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
        <div className="echo-paper w-full max-w-md rounded-[20px] border border-border px-7 py-8 text-center">
          <p className="font-body text-[10px] uppercase tracking-[0.32em] text-muted-foreground">
            Something interrupted us
          </p>
          <h1 className="mt-3 font-display text-[34px] italic leading-tight text-foreground">
            A quiet pause.
          </h1>
          <p className="mt-3 font-body text-[13px] leading-relaxed text-muted-foreground">
            Cor ad Cor hit an unexpected error. Nothing you wrote is lost —
            try again, or return to the room.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={this.handleReset}
              className="rounded-full bg-primary px-5 py-2 font-body text-[12px] uppercase tracking-[0.22em] text-primary-foreground echo-fade"
            >
              Try again
            </button>
            <button
              type="button"
              onClick={this.handleHome}
              className="rounded-full border border-foreground/20 bg-background px-5 py-2 font-body text-[12px] uppercase tracking-[0.22em] text-foreground echo-fade"
            >
              Return home
            </button>
          </div>
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;
