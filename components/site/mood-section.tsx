import Link from "next/link";
import { Coffee, Crosshair, Heart, Hourglass, Zap } from "lucide-react";

import { Reveal } from "@/components/site/reveal";
import { SectionHeading } from "@/components/site/section-heading";

const moods = [
  { name: "Chill", icon: Coffee, blurb: "Slow, warm and unhurried." },
  { name: "Focus", icon: Crosshair, blurb: "Steady rhythms, zero noise." },
  { name: "Romantic", icon: Heart, blurb: "Candlelight and soft strings." },
  { name: "Energy", icon: Zap, blurb: "Turn it up and move." },
  { name: "Nostalgia", icon: Hourglass, blurb: "Golden-era favourites." },
];

export function MoodSection() {
  return (
    <section
      aria-labelledby="mood-heading"
      className="border-t border-gold/10 bg-ink-2 py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeading
            id="mood-heading"
            eyebrow="02 — Mood"
            title="Tune Into Your Mood"
            description="Start with how you feel, not what you know. Pick a mood and the station finds its frequency."
          />
        </Reveal>

        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {moods.map((mood, i) => (
            <li key={mood.name}>
              <Reveal delay={i * 0.08} className="h-full">
                <Link
                  href={`/explore?mood=${mood.name.toLowerCase()}`}
                  className="group flex h-full flex-col rounded-xl border border-gold/20 bg-ink p-6 transition-all duration-300 hover:-translate-y-1 hover:border-amber/60 hover:shadow-[0_10px_40px_-12px_rgba(255,157,50,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                >
                  <span className="inline-flex size-11 items-center justify-center rounded-full bg-walnut/60 text-amber transition-colors group-hover:bg-amber group-hover:text-ink">
                    <mood.icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="mt-5 font-display text-xl font-semibold text-cream">
                    {mood.name}
                  </span>
                  <span className="mt-1.5 text-sm leading-relaxed text-mute">
                    {mood.blurb}
                  </span>
                </Link>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
