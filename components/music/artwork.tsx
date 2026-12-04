"use client";

import * as React from "react";
import Image from "next/image";
import { Music2 } from "lucide-react";

import { cn } from "@/lib/utils";
import type { Track } from "@/lib/music/types";

type ArtworkProps = {
  track: Track;
  sizes: string;
  priority?: boolean;
  className?: string;
};

/** Fills its (relatively positioned) parent. Parent controls the aspect ratio. */
export function Artwork({ track, sizes, priority, className }: ArtworkProps) {
  const [failedSrc, setFailedSrc] = React.useState<string | null>(null);
  const src = track.artwork;

  if (!src || failedSrc === src) {
    // Honest placeholder instead of a fake cover.
    return (
      <span
        role="img"
        aria-label={`${track.title} by ${track.artist}, no artwork available`}
        className={cn(
          "absolute inset-0 flex items-center justify-center bg-gradient-to-br from-walnut to-ink-2 text-gold/60",
          className,
        )}
      >
        <Music2 className="size-1/3" aria-hidden="true" />
      </span>
    );
  }

  return (
    <Image
      src={src}
      alt={`${track.album ?? track.title} by ${track.artist}, artwork`}
      fill
      sizes={sizes}
      priority={priority}
      // Artwork hosts differ per provider (and per Audius node), so skip the optimiser.
      unoptimized
      onError={() => setFailedSrc(src)}
      className={cn("object-cover", className)}
    />
  );
}
