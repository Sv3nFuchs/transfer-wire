import { Loader2 } from "lucide-react";

/** A spinner with a label, shown while data loads. */
export function Loading({ label, className = "" }: { label: string; className?: string }) {
  return (
    <div role="status" className={`flex flex-col items-center gap-3 text-center ${className}`}>
      <Loader2 className="size-6 animate-spin text-accent" aria-hidden="true" />
      <span className="text-sm text-muted-foreground">{label}</span>
    </div>
  );
}
