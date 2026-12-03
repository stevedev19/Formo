import { PAGE_TOP } from "@/components/ui";
import SummaryScreen from "@/components/SummaryScreen";

export default function SummaryPage() {
  return (
    <main className={`mx-auto w-full max-w-[1280px] flex-1 px-4 pb-28 md:pb-10 md:px-6 ${PAGE_TOP}`}>
      <SummaryScreen />
    </main>
  );
}
