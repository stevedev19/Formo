import { Suspense } from "react";
import { notFound } from "next/navigation";
import AppWorkoutDetail from "@/components/app/AppWorkoutDetail";
import { EXERCISE_IDS } from "@/lib/exercises/registry";

type Props = PageProps<"/app/workouts/[exercise]">;

export const generateStaticParams = () => EXERCISE_IDS.map((exercise) => ({ exercise }));

async function Detail({ params }: Pick<Props, "params">) {
  const { exercise } = await params;
  const id = EXERCISE_IDS.find((e) => e === exercise);
  if (!id) notFound();
  return <AppWorkoutDetail exercise={id} />;
}

/** The URL is read inside Suspense so the app screen around it appears at once. */
export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<div className="min-h-svh" />}>
      <Detail params={params} />
    </Suspense>
  );
}
