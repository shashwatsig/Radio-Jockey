import { AlertTriangle } from "lucide-react";

import { providerMeta, type ProviderStatus } from "@/lib/music/types";

/** Tells the listener which sources are missing from the results and why. */
export function ProviderNotices({ providers }: { providers: ProviderStatus[] }) {
  const failed = providers.filter((p) => p.state === "error");
  if (failed.length === 0) return null;
  return (
    <ul className="mt-4 space-y-2" aria-label="Source problems">
      {failed.map((p) => (
        <li
          key={p.id}
          className="flex items-start gap-2 rounded-lg border border-amber/30 bg-walnut/30 px-3 py-2 text-sm text-mute"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber" aria-hidden="true" />
          <span>
            <span className="text-cream">{providerMeta[p.id].label}</span> couldn&rsquo;t be
            searched right now
            {p.state === "error" ? ` — ${p.message}.` : "."} Results from other sources are still
            shown.
          </span>
        </li>
      ))}
    </ul>
  );
}
