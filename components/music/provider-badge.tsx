import { providerMeta, type ProviderId } from "@/lib/music/types";
import { cn } from "@/lib/utils";

const tone: Record<ProviderId, string> = {
  jamendo: "border-amber/50 text-amber",
  audius: "border-gold/50 text-gold",
  youtube: "border-cream/40 text-cream",
  spotify: "border-emerald-400/50 text-emerald-300",
};

/** Small source label shown on every card and in the player. */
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
        tone[provider],
        className,
      )}
    >
      {providerMeta[provider].label}
    </span>
  );
}
