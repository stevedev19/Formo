import type { Metadata } from "next";
import CalibrationScreen from "@/components/calibration/CalibrationScreen";
import { PAGE_TOP } from "@/components/ui";

export const metadata: Metadata = { title: "Calibration · Formo" };

export default function CalibratePage() {
  return (
    <main className={`w-full flex-1 ${PAGE_TOP}`}>
      <CalibrationScreen />
    </main>
  );
}
