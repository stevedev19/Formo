"use client";

import { useEffect } from "react";
import { BUTTON_PRIMARY } from "@/components/ui";
import { reportError } from "@/lib/monitoring/errors";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportError(error, "ui");
  }, [error]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-canvas px-6 text-center text-ink">
      <h1 className="text-3xl font-extrabold tracking-tight">Something went wrong.</h1>
      <p className="max-w-md text-lg leading-normal text-zinc-600">
        The workout screen hit an unexpected error. Your camera has been released.
      </p>
      <button type="button" onClick={reset} className={BUTTON_PRIMARY}>
        Try again
      </button>
    </main>
  );
}
