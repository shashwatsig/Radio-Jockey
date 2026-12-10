"use client";

import { usePathname, useRouter } from "next/navigation";

import { Artwork } from "@/components/music/artwork";
import { FavoriteButton } from "@/components/music/favorite-button";
import { PlayButton } from "@/components/music/play-button";
import { usePlayer, usePlayerActions } from "@/components/providers/music-provider";
import { formatDuration } from "@/lib/duration";
import type { Track } from "@/lib/music/types";

/** How many items the featured block consumes from the trending feed. */
export const FEATURED_COUNT = 4;

function useOpenOnRadio(track: Track, queue: Track[]) {
  const pathname = usePathname();
  const router = useRouter();
  const player = usePlayer();
  const { playTrack, togglePlay } = usePlayerActions();

  return () => {
    if (track.playback.kind === "unavailable") return;
    const isCurrent = player.track?.id === track.id;
    if (!isCurrent || player.error !== null) {
      playTrack(track, queue);
    } else if (!player.isPlaying) {
      togglePlay();
    }
    if (!pathname.startsWith("/radio")) {
      router.push("/radio");
    }
  };
}

function FeaturedHero({ track, queue }: { track: Track; queue: Track[] }) {
  const openOnRadio = useOpenOnRadio(track, queue);
  const duration = formatDuration(track.duration);

  return (
    <article className="group relative grid grid-cols-1 overflow-hidden rounded-2xl border border-white/[0.06] bg-gradient-to-br from-walnut/35 via-ink-2/70 to-transparent transition-colors duration-300 hover:border-white/[0.12] sm:grid-cols-2">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-20 top-1/2 size-80 -translate-y-1/2 rounded-full bg-amber/15 blur-3xl"
      />
      <button
        type="button"
        onClick={openOnRadio}
        aria-label={`Play ${track.title} by ${track.artist} on Radio`}
        className="relative aspect-square cursor-pointer overflow-hidden text-left outline-none focus-visible:ring-2 focus-visible:ring-gold sm:aspect-auto sm:min-h-[22rem]"
      >
        <Artwork
          track={track}
          priority
          sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw"
          className="transition-transform duration-500 group-hover:scale-105"
        />
      </button>
      <div className="relative flex flex-col justify-center gap-4 p-6 sm:p-8">
        <p className="text-xs font-medium uppercase tracking-[0.25em] text-amber">
          #1 Trending on YouTube Music
        </p>
        <button
          type="button"
          onClick={openOnRadio}
          className="cursor-pointer rounded text-left outline-none focus-visible:ring-2 focus-visible:ring-gold"
        >
          <h3 className="font-display text-3xl font-semibold leading-tight text-cream transition-colors group-hover:text-amber sm:text-4xl">
            {track.title}
          </h3>
          <p className="mt-2 text-base text-mute">
            {track.artist}
            {duration && duration !== "—" ? ` · ${duration}` : ""}
          </p>
        </button>
        <div className="mt-2 flex items-center gap-3">
          <PlayButton track={track} queue={queue} className="size-14" iconClassName="size-6" />
          <span className="text-sm text-cream">Play on Radio</span>
          <FavoriteButton track={track} className="ml-auto bg-white/[0.06]" />
        </div>
      </div>
    </article>
  );
}

function FeaturedRow({ track, queue, rank }: { track: Track; queue: Track[]; rank: number }) {
  const openOnRadio = useOpenOnRadio(track, queue);
  const duration = formatDuration(track.duration);

  return (
    <li className="group flex items-center gap-3.5 rounded-xl border border-transparent bg-transparent p-2.5 transition-all duration-300 hover:border-white/[0.07] hover:bg-white/[0.04]">
      <span className="w-5 shrink-0 text-center text-xs font-semibold tabular-nums text-mute">
        {String(rank).padStart(2, "0")}
      </span>
      <button
        type="button"
        onClick={openOnRadio}
        aria-label={`Play ${track.title} by ${track.artist} on Radio`}
        className="relative size-16 shrink-0 cursor-pointer overflow-hidden rounded-lg bg-ink-2 outline-none focus-visible:ring-2 focus-visible:ring-gold sm:size-[72px]"
      >
        <Artwork track={track} sizes="72px" />
      </button>
      <button
        type="button"
        onClick={openOnRadio}
        className="min-w-0 flex-1 cursor-pointer rounded text-left outline-none focus-visible:ring-2 focus-visible:ring-gold"
      >
        <h3 className="truncate text-[15px] font-semibold text-cream transition-colors group-hover:text-amber">
          {track.title}
        </h3>
        <p className="mt-0.5 truncate text-xs text-mute">
          {track.artist}
          {duration && duration !== "—" ? ` · ${duration}` : ""}
        </p>
      </button>
      <FavoriteButton
        track={track}
        className="bg-transparent opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 sm:aria-[pressed=true]:opacity-100"
      />
      <PlayButton track={track} queue={queue} className="size-10" iconClassName="size-4" />
    </li>
  );
}

export function FeaturedSection({ items }: { items: Track[] }) {
  const picks = items.filter((t) => t.playback.kind !== "unavailable").slice(0, FEATURED_COUNT);
  const [hero, ...rest] = picks;
  if (!hero) return null;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
      <div className="min-w-0 lg:col-span-3">
        <FeaturedHero track={hero} queue={items} />
      </div>
      <ul className="flex min-w-0 flex-col justify-between gap-2 lg:col-span-2">
        {rest.map((track, idx) => (
          <FeaturedRow key={track.id} track={track} queue={items} rank={idx + 2} />
        ))}
      </ul>
    </div>
  );
}
