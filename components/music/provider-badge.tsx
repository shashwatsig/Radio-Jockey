import { providerMeta, type ProviderId } from "@/lib/music/types";
import { cn } from "@/lib/utils";

const tone: Record<ProviderId, string> = {
  youtube: "border-cream/30 text-cream/85",
};

/** Small source label shown in track details and queue. */
export function ProviderBadge({
  provider,
  className,
}: {
  provider: ProviderId;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider",
        tone[provider] ?? "border-gold/30 text-gold",
        className,
      )}
    >
      {providerMeta[provider]?.label ?? "YouTube Music"}
    </span>
  );
}
