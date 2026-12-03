import { H1, PAGE_TOP } from "@/components/ui";
import SupportCheck from "@/components/SupportCheck";

export default function NotSupportedPage() {
  return (
    <main className={`mx-auto w-full max-w-2xl flex-1 px-4 pb-16 md:px-6 ${PAGE_TOP}`}>
      <h1 className={`${H1}`}>This browser can&rsquo;t run the coach</h1>
      <p className="mt-3 text-lg leading-normal text-text-muted dark:text-zinc-300">Formo needs:</p>
      <ul className="mt-4 list-disc space-y-2 pl-6 text-lg leading-normal text-text-muted dark:text-zinc-300">
        <li>Camera access, on a secure (https) page.</li>
        <li>WebGL, the graphics feature that runs pose detection. It needs hardware acceleration turned on.</li>
      </ul>
      <p className="mt-4 text-lg leading-normal text-text-muted dark:text-zinc-300">
        We suggest the latest version of Chrome on a computer with a webcam.
      </p>
      <SupportCheck />
    </main>
  );
}
