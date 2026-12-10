"use client";

import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, ChevronDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { IntroPhase } from "@/lib/scroll-animation";

const EQ_HEIGHTS = [0.35, 0.85, 0.55, 1.0, 0.7, 0.9, 0.45, 0.75];

function AmberEqualizer() {
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-3.5 items-end gap-[2.5px]"
    >
      {EQ_HEIGHTS.map((h, i) => (
        <motion.span
          key={i}
          className="w-[2.5px] rounded-full bg-amber"
          animate={{
            height: [
              `${Math.round(h * 100)}%`,
              `${Math.round((1.0 - h * 0.65) * 100)}%`,
              `${Math.round(h * 100)}%`,
            ],
          }}
          transition={{
            duration: 0.75 + i * 0.08,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      ))}
    </span>
  );
}

export interface BrandRevealProps {
  phase: IntroPhase;
  showScrollCue: boolean;
  progressBarRef: React.RefObject<HTMLDivElement | null>;
}

export function BrandReveal({
  phase,
  showScrollCue,
  progressBarRef,
}: BrandRevealProps) {
  const isRevealed = phase === "reveal";

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between">
      {/* Subtle radial vignette so particles glow cleanly against #090807 */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_45%,rgba(9,8,7,0.65)_100%)]"
      />

      {/* Top spacer for fixed Navbar */}
      <div className="h-16" />

      {/* Scene 4: Radio-Jockey Brand Reveal */}
      <div className="relative mx-auto flex w-full max-w-7xl flex-1 items-end px-5 pb-14 sm:px-8 lg:items-center lg:pb-0">
        <AnimatePresence>
          {isRevealed && (
            <motion.div
              key="brand-reveal"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-auto relative w-full max-w-lg rounded-2xl bg-gradient-to-t from-ink/90 via-ink/70 to-transparent p-4 text-center backdrop-blur-[2px] sm:p-6 lg:bg-none lg:p-0 lg:text-left lg:backdrop-blur-none"
            >
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.08, duration: 0.5 }}
                className="inline-flex items-center gap-2.5 rounded-full border border-gold/30 bg-ink-2/85 px-3.5 py-1.5 backdrop-blur-md"
              >
                <span className="size-2 rounded-full bg-amber shadow-[0_0_10px_2px_rgba(255,157,50,0.8)]" />
                <span className="text-[11px] font-medium uppercase tracking-[0.26em] text-gold">
                  On Air
                </span>
                <AmberEqualizer />
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.16, duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                className="mt-5 font-display text-4xl font-semibold tracking-tight text-cream sm:text-6xl lg:text-7xl"
              >
                <span className="bg-gradient-to-r from-cream via-gold to-amber bg-clip-text text-transparent">
                  Radio-Jockey
                </span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.26, duration: 0.6 }}
                className="mt-3 font-display text-lg italic text-cream/90 sm:text-2xl"
              >
                Where every frequency has a feeling.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.36, duration: 0.6 }}
                className="mt-7 flex flex-col items-center gap-3 sm:flex-row lg:justify-start"
              >
                <Button asChild variant="amber" size="lg" className="group shadow-[0_0_32px_-4px_rgba(255,157,50,0.65)]">
                  <Link href="/explore">
                    Explore Music
                    <ArrowRight className="transition-transform duration-300 group-hover:translate-x-1.5" />
                  </Link>
                </Button>
                <Button asChild variant="ghost" size="lg" className="text-mute hover:text-cream">
                  <a href="#discover">
                    Discover More
                    <ChevronDown />
                  </a>
                </Button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom HUD: Scroll cue (0-14%) + unobtrusive frequency hairline + Skip Intro */}
      <div className="relative px-5 pb-5 sm:px-8">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <div className="w-24" />

          <AnimatePresence>
            {showScrollCue && (
              <motion.div
                key="scroll-cue"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                transition={{ duration: 0.45 }}
                className="flex flex-col items-center gap-1.5 text-center"
              >
                <span className="text-[11px] font-medium uppercase tracking-[0.28em] text-gold/85">
                  Scroll to tune the frequency
                </span>
                <motion.span
                  animate={{ y: [0, 5, 0] }}
                  transition={{ duration: 1.7, repeat: Infinity, ease: "easeInOut" }}
                  className="text-amber"
                >
                  <ChevronDown className="size-4" aria-hidden="true" />
                </motion.span>
              </motion.div>
            )}
          </AnimatePresence>

          <a
            href="#discover"
            className="pointer-events-auto rounded-full border border-gold/20 bg-ink/70 px-3 py-1 text-[11px] tracking-wider text-mute backdrop-blur-sm transition-colors hover:border-amber/50 hover:text-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            Skip intro
          </a>
        </div>

        {/* Fine frequency progress bar along the bottom edge */}
        <div className="mx-auto mt-3 h-[2px] max-w-7xl overflow-hidden rounded-full bg-gold/10">
          <div
            ref={progressBarRef}
            className="h-full origin-left scale-x-0 bg-gradient-to-r from-wood via-gold to-amber"
          />
        </div>
      </div>
    </div>
  );
}
