import Link from "next/link";

import { Reveal } from "@/components/site/reveal";
import { SectionHeading } from "@/components/site/section-heading";

const genres = [
  "Jazz",
  "Soul",
  "Blues",
  "Lo-fi",
  "Indie",
  "Classic Rock",
  "Ambient",
  "Retro Bollywood",
  "Folk",
  "Funk",
];

export function DiscoverSection() {
  return (
    <section
      id="discover"
      aria-labelledby="discover-heading"
      className="scroll-mt-20 border-t border-gold/10 bg-ink py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeading
            id="discover-heading"
            eyebrow="01 — Discover"
            title="Discover Music"
            description="Turn the dial and let new sounds find you. Radio-Jockey surfaces songs, artists and eras across genres, so every listen feels like a happy accident rather than an algorithm."
          />
        </Reveal>

        <Reveal delay={0.1} className="mt-10">
          <ul className="flex flex-wrap gap-3">
            {genres.map((genre) => (
              <li key={genre}>
                <Link
                  href={`/explore?genre=${encodeURIComponent(genre.toLowerCase())}`}
                  className="inline-block rounded-full border border-gold/30 bg-ink-2 px-5 py-2 text-sm text-cream transition-colors hover:border-amber hover:bg-walnut/50 hover:text-amber focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                >
                  {genre}
                </Link>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
