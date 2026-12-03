import { LIMITATIONS, LIMITATIONS_ID } from "@/lib/limitations";

export default function LimitationsNote() {
  return (
    <p id={LIMITATIONS_ID} className="scroll-mt-6 text-sm leading-normal text-text-muted dark:text-zinc-400">
      {LIMITATIONS}
    </p>
  );
}
