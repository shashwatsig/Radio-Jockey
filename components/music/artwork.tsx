import Image from "next/image";

import { cn } from "@/lib/utils";
import type { Track } from "@/data/music";

type ArtworkProps = {
  track: Track;
  sizes: string;
  priority?: boolean;
  className?: string;
};

/** Fills its (relatively positioned) parent. Parent controls the aspect ratio. */
export function Artwork({ track, sizes, priority, className }: ArtworkProps) {
  return (
    <Image
      src={track.artwork}
      alt={`${track.album} by ${track.artist}, album artwork`}
      fill
      sizes={sizes}
      priority={priority}
      // Generated SVG covers don't benefit from the image optimiser.
      unoptimized
      className={cn("object-cover", className)}
    />
  );
}
