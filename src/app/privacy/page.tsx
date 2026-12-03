import type { ReactNode } from "react";
import Link from "next/link";
import { BUTTON_PRIMARY, H1, PAGE_TOP } from "@/components/ui";

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="text-xl font-bold tracking-tight">{title}</h2>
      <div className="mt-2 space-y-3 text-lg leading-normal text-text-muted dark:text-zinc-300">{children}</div>
    </section>
  );
}

// Keep in sync with docs/privacy.md.
export default function PrivacyPage() {
  return (
    <main className={`mx-auto w-full max-w-2xl flex-1 px-4 pb-16 md:px-6 ${PAGE_TOP}`}>
      <h1 className={`${H1}`}>Privacy</h1>
      <p className="mt-3 text-lg font-semibold">Formo gives movement feedback, not medical advice.</p>

      <Part title="Your workout video stays in your browser">
        <p>
          During a workout, your camera is read on your device to find your joints. Workout video, images
          and body positions are never uploaded or saved. The camera turns off when you end the workout or leave the page.
        </p>
      </Part>
      <Part title="What is stored">
        <p>
          When a workout ends, this browser tab keeps the exercise, reps, average form, best depth and
          duration so it can show your summary. Closing the tab removes it. There are no accounts.
        </p>
        <p>
          If you calibrate, the tab also keeps your resting knee and elbow angles until you close it. They are
          never sent.
        </p>
        <p>
          Your food log, and your body weight if you enter it, stay in this browser until you remove them or
          clear this site&rsquo;s data. They are never sent to us or to analytics.
        </p>
        <p>
          One cookie remembers that you have seen the introduction on your phone, so it isn&rsquo;t shown again. It holds
          nothing else.
        </p>
      </Part>
      <Part title="What is sent">
        <p>
          Our workout analytics only receive event names and counts, such as &ldquo;workout ended, 10
          reps&rdquo;, with the exercise name, duration and average form score.
        </p>
        <p>
          The analytics tool also adds standard details when a page loads: the page address, browser,
          operating system, screen size and a random ID. Like any web request, it shows your IP address.
        </p>
        <p>
          If the app hits an error, an error report may be sent with the error message, where it
          happened, your browser type and recent clicks and page requests. A small sample of visits
          also sends page speed timings. Neither includes video or body positions.
        </p>
        <p>Analytics and error reports are only sent when the site&rsquo;s operator has turned them on.</p>
      </Part>
      <Part title="Food photos">
        <p>
          The food scanner is the one feature that sends a picture, and only when you press &ldquo;Analyze
          photo&rdquo;. The photo is made smaller, its location and other details are removed, and it goes
          through our server to Anthropic&rsquo;s AI to guess the foods. We don&rsquo;t save it. Anthropic may keep
          it for a limited time under its own policies. Keep people and private papers out of the picture.
        </p>
        <p>To prevent abuse, our server briefly remembers how many scans came from your IP address.</p>
      </Part>
      <Part title="Food search">
        <p>
          When you search for a food, the search words go through our server to the USDA FoodData Central
          database, without your name, log or body weight. We remove them from error and speed reports. Our
          hosting provider may keep them briefly in its request logs. Analytics only learn that a food was
          logged or the log was viewed, never which food or how much.
        </p>
      </Part>
      <Part title="What is downloaded">
        <p>
          The pose detection files are downloaded from Google and jsDelivr when you start the camera.
          Those services see a normal download request, never your video.
        </p>
      </Part>

      <Link href="/" className={`${BUTTON_PRIMARY} mt-10 inline-block`}>
        Back to home
      </Link>
    </main>
  );
}
