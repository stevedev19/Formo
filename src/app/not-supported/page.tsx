import SupportCheck from "@/components/SupportCheck";

export default function NotSupportedPage() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-16 pt-6 md:px-6">
      <h1 className="text-4xl font-extrabold tracking-tight">This browser can&rsquo;t run the coach</h1>
      <p className="mt-3 text-lg leading-normal text-zinc-600 dark:text-zinc-300">FitVision AI needs:</p>
      <ul className="mt-4 list-disc space-y-2 pl-6 text-lg leading-normal text-zinc-600 dark:text-zinc-300">
        <li>Camera access, on a secure (https) page.</li>
        <li>WebGL, the graphics feature that runs pose detection. It needs hardware acceleration turned on.</li>
      </ul>
      <p className="mt-4 text-lg leading-normal text-zinc-600 dark:text-zinc-300">
        We suggest the latest version of Chrome on a computer with a webcam.
      </p>
      <SupportCheck />
    </main>
  );
}
