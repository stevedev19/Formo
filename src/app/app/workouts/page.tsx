import type { Metadata } from "next";
import AppWorkouts from "@/components/app/AppWorkouts";

export const metadata: Metadata = { title: "Workouts · Formo" };

export default function Page() {
  return <AppWorkouts />;
}
