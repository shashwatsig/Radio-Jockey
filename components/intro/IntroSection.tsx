"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import { BrandReveal } from "@/components/intro/BrandReveal";
import { ParticleScene } from "@/components/intro/ParticleScene";
import { bindIntroScrollTrigger, type IntroPhase } from "@/lib/scroll-animation";

function ReducedMotionIntro() {
  return (
    <div
      aria-label="Radio-Jockey Introduction"
      className="relative flex min-h-screen items-center overflow-hidden bg-ink px-4 pb-16 pt-24 sm:px-6 lg:px-8"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_68%_50%,rgba(255,157,50,0.14),transparent_60%)]"
      />
      <div className="relative mx-auto grid w-full max-w-7xl items-center gap-12 lg:grid-cols-2">
        <div className="text-center lg:text-left">
          <p className="text-xs font-medium uppercase tracking-[0.3em] text-gold">
            On Air — Radio-Jockey
          </p>
          <h1 className="mt-4 font-display text-5xl font-semibold tracking-tight text-cream sm:text-6xl">
            Radio-Jockey
          </h1>
          <p className="mt-4 font-display text-xl italic text-gold sm:text-2xl">
            Where every frequency has a feeling.
          </p>
          <p className="mx-auto mt-5 max-w-lg text-base leading-relaxed text-mute lg:mx-0">
            Discover music, tune into your mood, and experience the warmth of
            a vintage wooden radio reimagined.
          </p>
          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row lg:justify-start">
            <Button asChild variant="amber" size="lg" className="group">
              <Link href="/explore">
                Explore Music
                <ArrowRight className="transition-transform duration-300 group-hover:translate-x-1.5" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <a href="#discover">
                Discover More
                <ChevronDown />
              </a>
            </Button>
          </div>
        </div>

        <div className="relative mx-auto flex w-full max-w-xl flex-col items-center gap-6">
          <Image
            src="/images/musical-illustration.jpg"
            alt="Continuous-line musical notes, treble clefs, and central play symbol"
            width={1920}
            height={595}
            className="h-auto w-4/5 rounded-lg opacity-80 invert mix-blend-screen"
          />
          <Image
            src="/images/radio.png"
            alt="Vintage wooden radio with glowing amber display"
            width={1328}
            height={848}
            priority
            className="h-auto w-full drop-shadow-[0_24px_50px_rgba(255,157,50,0.22)]"
          />
        </div>
      </div>
    </div>
  );
}

export function IntroSection() {
  const triggerRef = React.useRef<HTMLDivElement>(null);
  const pinRef = React.useRef<HTMLDivElement>(null);
  const progressBarRef = React.useRef<HTMLDivElement>(null);

  const scrollProgressRef = React.useRef(0);
  const pointerRef = React.useRef({ x: 0, y: 0 });

  const [phase, setPhase] = React.useState<IntroPhase>("music");
  const [showScrollCue, setShowScrollCue] = React.useState(true);
  const [reducedMotion, setReducedMotion] = React.useState(false);

  React.useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  React.useEffect(() => {
    if (reducedMotion) return;
    const triggerEl = triggerRef.current;
    const pinEl = pinRef.current;
    if (!triggerEl || !pinEl) return;

    let cueVisible = true;

    const cleanup = bindIntroScrollTrigger({
      triggerEl,
      pinEl,
      onProgress: (p) => {
        scrollProgressRef.current = p;
        if (progressBarRef.current) {
          progressBarRef.current.style.transform = `scaleX(${p})`;
        }
        const shouldShowCue = p < 0.14;
        if (shouldShowCue !== cueVisible) {
          cueVisible = shouldShowCue;
          setShowScrollCue(shouldShowCue);
        }
      },
      onPhaseChange: (nextPhase) => {
        setPhase(nextPhase);
      },
    });

    return cleanup;
  }, [reducedMotion]);

  const handlePointerMove = React.useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (reducedMotion || e.pointerType === "touch") return;
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
      pointerRef.current.x = nx;
      pointerRef.current.y = ny;
    },
    [reducedMotion],
  );

  if (reducedMotion) {
    return <ReducedMotionIntro />;
  }

  return (
    <div
      ref={triggerRef}
      aria-label="Radio-Jockey 3D Particle Introduction"
      style={{ contain: "none" }}
      className="relative w-full bg-ink"
    >
      <div
        ref={pinRef}
        onPointerMove={handlePointerMove}
        className="relative h-[100dvh] w-full overflow-hidden bg-ink"
      >
        <ParticleScene
          scrollProgressRef={scrollProgressRef}
          pointerRef={pointerRef}
          reducedMotion={false}
        />

        <BrandReveal
          phase={phase}
          showScrollCue={showScrollCue}
          progressBarRef={progressBarRef}
        />
      </div>
    </div>
  );
}
