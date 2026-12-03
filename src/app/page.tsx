import Link from "next/link";
import Welcome from "@/components/Welcome";

export default function WelcomePage() {
  return (
    <>
      <main>
        <Welcome />
      </main>
      <footer className="mx-auto flex w-full max-w-[1280px] flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm text-text-muted md:px-8 dark:text-zinc-300">
        <p>Movement feedback, not medical advice.</p>
        <Link href="/privacy" className="inline-flex min-h-11 items-center rounded px-2 underline underline-offset-4 focus-ring">
          Privacy
        </Link>
      </footer>
    </>
  );
}
