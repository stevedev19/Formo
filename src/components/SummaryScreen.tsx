"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePlan } from "@/components/PlanProvider";
import SessionSummary from "@/components/SessionSummary";
import StatusCard from "@/components/StatusCard";
import { BUTTON_PRIMARY } from "@/components/ui";
import { unlockAudio } from "@/lib/audio/beep";
import { parseLastSession, readRawLastSession } from "@/lib/session/lastSession";

// Re-read whenever the page is shown; nothing else changes it while it's open.
const subscribe = () => () => {};

export default function SummaryScreen() {
  const router = useRouter();
  const { selectExercise, requestStart } = usePlan();
  // undefined = not read yet (server render and hydration).
  const raw = useSyncExternalStore<string | null | undefined>(subscribe, readRawLastSession, () => undefined);

  if (raw === undefined) return <StatusCard heading="h1" title="Loading your session…" />;

  const session = parseLastSession(raw);
  if (!session) {
    return (
      <StatusCard
        heading="h1"
        title="No session yet"
        action={<Link href="/setup" className={`${BUTTON_PRIMARY} inline-block`}>Set up a workout</Link>}
      >
        Finish a workout in this tab and your results will show here.
      </StatusCard>
    );
  }

  return (
    <SessionSummary
      session={session}
      onRestart={() => {
        selectExercise(session.exerciseId);
        unlockAudio();
        requestStart();
        router.push("/workout");
      }}
    />
  );
}
