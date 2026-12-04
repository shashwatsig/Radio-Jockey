"use client";

import { Heart } from "lucide-react";

import { useFavorites } from "@/components/providers/music-provider";
import { cn } from "@/lib/utils";
import type { Track } from "@/lib/music/types";

type FavoriteButtonProps = {
  track: Track;
  className?: string;
};

export function FavoriteButton({ track, className }: FavoriteButtonProps) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const favorite = isFavorite(track.id);

  return (
    <button
      type="button"
      aria-pressed={favorite}
      aria-label={
        favorite
          ? `Remove ${track.title} from favorites`
          : `Add ${track.title} to favorites`
      }
      onClick={() => toggleFavorite(track)}
      className={cn(
        "inline-flex size-9 items-center justify-center rounded-full bg-ink/70 text-cream backdrop-blur transition-all outline-none hover:scale-110 hover:text-amber focus-visible:ring-2 focus-visible:ring-gold",
        favorite && "text-amber",
        className,
      )}
    >
      <Heart
        className={cn("size-[18px] transition-colors", favorite && "fill-amber")}
        aria-hidden="true"
      />
    </button>
  );
}
