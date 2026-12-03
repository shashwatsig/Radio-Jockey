"use client";

import Image from "next/image";

import { genres } from "@/data/categories";
import { tracks, type GenreId } from "@/data/music";
import { cn } from "@/lib/utils";

type GenreGridProps = {
  selected: GenreId | null;
  onSelect: (genre: GenreId | null) => void;
};

export function GenreGrid({ selected, onSelect }: GenreGridProps) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {genres.map((genre) => {
        const active = selected === genre.id;
        const count = tracks.filter((t) => t.genre === genre.id).length;
        return (
          <li key={genre.id}>
            <button
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(active ? null : genre.id)}
              className={cn(
                "group relative block aspect-[4/3] w-full overflow-hidden rounded-xl border text-left outline-none transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_14px_44px_-16px_rgba(255,157,50,0.5)] focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-ink",
                active
                  ? "border-amber shadow-[0_0_0_1px_#FF9D32,0_14px_44px_-16px_rgba(255,157,50,0.6)]"
                  : "border-gold/20 hover:border-amber/70",
              )}
            >
              <Image
                src={genre.artwork}
                alt=""
                fill
                unoptimized
                sizes="(min-width: 1024px) 25vw, 50vw"
                className="object-cover transition-transform duration-700 group-hover:scale-110"
              />
              <span
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-ink via-ink/55 to-transparent"
              />
              <span className="absolute inset-x-0 bottom-0 flex flex-col gap-1 p-3 sm:p-4">
                <span className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between sm:gap-2">
                  <span className="font-display text-lg font-semibold text-cream sm:text-xl">
                    {genre.name}
                  </span>
                  <span className="text-xs text-gold">{count} songs</span>
                </span>
                <span className="line-clamp-2 text-xs leading-snug text-cream/80 sm:text-sm">
                  {genre.description}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
