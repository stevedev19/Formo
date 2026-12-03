import { notFound } from "next/navigation";

/** Development only: a 404 in production. The import sits inside the check so the build drops its code. */
export default async function EvalPage() {
  if (process.env.NODE_ENV !== "production") {
    const { default: EvalScreen } = await import("@/components/eval/EvalScreen");
    return (
      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-8 md:px-6">
        <EvalScreen />
      </main>
    );
  }
  notFound();
}
