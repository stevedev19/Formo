"use client";

import { useEffect } from "react";
import { reportError } from "@/lib/monitoring/errors";

/** Last-resort boundary for errors in the root layout itself. */
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    reportError(error, "ui");
  }, [error]);

  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", padding: 32 }}>
        <h1>Something went wrong.</h1>
        <p>Please reload the page.</p>
        <button type="button" onClick={() => window.location.reload()}>
          Reload
        </button>
      </body>
    </html>
  );
}
