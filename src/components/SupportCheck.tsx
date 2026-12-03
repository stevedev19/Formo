"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BUTTON_PRIMARY } from "@/components/ui";
import { isSupported } from "@/lib/support";

/** Checks again without opening the camera, then goes to setup. */
export default function SupportCheck() {
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  return (
    <div className="mt-8">
      <button
        type="button"
        onClick={() => (isSupported() ? router.push("/setup") : setFailed(true))}
        className={BUTTON_PRIMARY}
      >
        Check again
      </button>
      <p role="status" className="mt-3 min-h-6 text-text-muted dark:text-zinc-300">
        {failed && "Still missing. Try opening this page in Chrome."}
      </p>
    </div>
  );
}
