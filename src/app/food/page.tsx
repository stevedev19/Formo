import { PAGE_TOP } from "@/components/ui";
import type { Metadata } from "next";
import FoodScreen from "@/components/food/FoodScreen";

export const metadata: Metadata = { title: "Food log · Formo" };

export default function FoodPage() {
  return (
    <main className={`mx-auto w-full max-w-[1280px] flex-1 px-4 pb-28 md:pb-16 md:px-6 ${PAGE_TOP}`}>
      <FoodScreen />
    </main>
  );
}
