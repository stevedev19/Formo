import { PAGE_TOP } from "@/components/ui";
import SetupScreen from "@/components/SetupScreen";

export default function SetupPage() {
  return (
    <main className={`mx-auto w-full max-w-[1280px] flex-1 md:px-6 md:pb-6 ${PAGE_TOP}`}>
      <SetupScreen />
    </main>
  );
}
