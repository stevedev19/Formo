import type { Metadata } from "next";
import FoodScreen from "@/components/food/FoodScreen";

export const metadata: Metadata = { title: "Food log · FitVision AI" };

export default function FoodPage() {
  return (
    <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 pb-16 pt-4 md:px-6">
      <FoodScreen />
    </main>
  );
}
