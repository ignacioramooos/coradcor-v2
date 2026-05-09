import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  component: Index,
});

function Index() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="text-center">
        <h1 className="text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
          Cor ad Cor v2
        </h1>
        <p className="mt-4 text-base text-muted-foreground">
          Welcome.
        </p>
      </div>
    </main>
  );
}
