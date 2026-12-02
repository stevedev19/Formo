import WorkoutScreen from "@/components/WorkoutScreen";

export default function WorkoutPage() {
  return (
    <main className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col md:h-[max(696px,min(728px,calc(100dvh-72px)))] md:flex-none md:px-6 md:pb-6 short:h-[calc(100dvh-48px)] short:flex-none short:pb-2">
      <WorkoutScreen />
    </main>
  );
}
