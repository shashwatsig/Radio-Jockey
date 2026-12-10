import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/site/reveal";
import { SectionHeading } from "@/components/site/section-heading";

const ticks = Array.from({ length: 41 }, (_, i) => i);

function FrequencyDial() {
  return (
    <div
      aria-hidden="true"
      className="relative overflow-hidden rounded-2xl border border-gold/30 bg-gradient-to-b from-walnut/70 to-ink-2 p-6 shadow-[0_0_60px_-20px_rgba(255,157,50,0.5)] sm:p-8"
    >
      <div className="rounded-lg border border-gold/30 bg-ink px-4 pb-4 pt-6">
        <div className="relative flex h-14 items-end justify-between">
          {ticks.map((t) => (
            <span
              key={t}
              className="w-px bg-gold/60"
              style={{ height: t % 5 === 0 ? "100%" : "45%" }}
            />
          ))}
          <span className="absolute inset-y-[-8px] left-[62%] w-0.5 rounded bg-amber shadow-[0_0_12px_3px_rgba(255,157,50,0.7)]" />
        </div>
        <div className="mt-3 flex justify-between text-xs text-mute">
          <span>88</span>
          <span>96</span>
          <span>104</span>
          <span>108 FM</span>
        </div>
      </div>
      <div className="mt-6 flex justify-center gap-8">
        {[0, 1].map((k) => (
          <span
            key={k}
            className="relative size-14 rounded-full border-2 border-gold bg-walnut shadow-inner"
          >
            <span className="absolute left-1/2 top-1.5 h-4 w-0.5 -translate-x-1/2 rounded bg-ink" />
          </span>
        ))}
      </div>
    </div>
  );
}

export function ExperienceSection() {
  return (
    <section
      aria-labelledby="experience-heading"
      className="border-t border-gold/10 bg-ink py-20 sm:py-28"
    >
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
        <Reveal>
          <SectionHeading
            id="experience-heading"
            eyebrow="03 — Experience"
            title="Experience The Radio"
            description="Meet the Radio-Jockey player: a vintage wooden radio you actually tune. Turn the knobs, glide across the dial, and let the music arrive the way it used to."
          />
          <Button asChild variant="amber" size="lg" className="group mt-8">
            <Link href="/explore">
              Explore the Experience
              <ArrowRight className="transition-transform duration-300 group-hover:translate-x-1.5" />
            </Link>
          </Button>
        </Reveal>

        <Reveal delay={0.15}>
          <FrequencyDial />
        </Reveal>
      </div>
    </section>
  );
}
