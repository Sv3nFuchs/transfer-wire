import type { ReactNode } from "react";
import { Football3D } from "@/components/Football3D";

/** A pitch lying in perspective, with a 3D ball that rolls onto the centre spot. Children sit under the message. */
export function EmptyPitch({ message, children }: { message: string; children?: ReactNode }) {
  return (
    <div className="grain relative overflow-hidden rounded-lg border border-border bg-pitch p-6 text-center text-pitch-foreground pitch-stripes">
      <div className="empty-pitch__stage mx-auto" aria-hidden="true">
        <div className="empty-pitch__field">
          <svg viewBox="0 0 300 180" className="size-full" fill="none" stroke="currentColor" strokeWidth="1.5">
            <rect x="10" y="10" width="280" height="160" rx="2" />
            <line x1="150" y1="10" x2="150" y2="170" />
            <circle cx="150" cy="90" r="24" />
            <rect x="10" y="50" width="40" height="80" />
            <rect x="250" y="50" width="40" height="80" />
          </svg>
        </div>
        <div className="empty-pitch__ball">
          <Football3D />
        </div>
      </div>
      <p className="mx-auto mt-5 max-w-md text-base">{message}</p>
      {children ? <div className="mt-4">{children}</div> : null}
    </div>
  );
}
