"use client";

import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import { BackgroundPaths } from "@/components/ui/background-paths";
import { RadioShowcase } from "@/components/site/radio-showcase";

export function Hero({ radioSrc }: { radioSrc: string }) {
  return (
    <BackgroundPaths className="min-h-screen">
      <section
        aria-labelledby="hero-heading"
        className="mx-auto grid min-h-screen max-w-7xl items-center gap-10 px-4 pb-16 pt-28 sm:px-6 lg:grid-cols-2 lg:gap-8 lg:px-8 lg:pt-24"
      >
        <div className="text-center lg:text-left">
          <p className="text-xs font-medium uppercase tracking-[0.3em] text-gold sm:text-sm">
            Music discovery, tuned by feeling
          </p>

          <h1
            id="hero-heading"
            className="mt-5 font-display text-5xl font-semibold leading-[1.05] tracking-tight text-cream sm:text-6xl xl:text-7xl"
          >
            <span className="block">Every Frequency</span>
            <span className="block">
              Has A{" "}
              <span className="bg-gradient-to-r from-gold via-amber to-gold bg-clip-text italic text-transparent">
                Feeling.
              </span>
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-mute sm:text-lg lg:mx-0">
            Discover music, tune into your mood, and experience the magic of
            radio in a whole new way.
          </p>

          <div className="mt-9 flex flex-col items-stretch gap-3 sm:flex-row sm:justify-center lg:justify-start">
            <Button asChild variant="amber" size="lg" className="group">
              <Link href="/explore">
                Explore Music
                <ArrowRight className="transition-transform duration-300 group-hover:translate-x-1.5" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="group">
              <Link href="#discover">
                Discover Radio-Jockey
                <ChevronDown className="transition-transform duration-300 group-hover:translate-y-1" />
              </Link>
            </Button>
          </div>
        </div>

        <RadioShowcase src={radioSrc} />
      </section>
    </BackgroundPaths>
  );
}
