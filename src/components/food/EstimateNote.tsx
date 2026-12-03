/** Required on every page that shows calories. */
export default function EstimateNote({ className = "" }: { className?: string }) {
  return (
    <p className={`text-sm leading-normal text-text-muted dark:text-zinc-400 ${className}`}>
      Estimates only. Not medical or nutrition advice.
    </p>
  );
}
