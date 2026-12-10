import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export type IntroPhase =
  | "music"
  | "dissolve"
  | "flight"
  | "assemble"
  | "reveal";

export const SCROLL_STAGES = {
  MUSIC_END: 0.2,
  DISSOLVE_END: 0.4,
  FLIGHT_END: 0.65,
  ASSEMBLE_END: 0.9,
  REVEAL_END: 1.0,
} as const;

export function getIntroPhase(progress: number): IntroPhase {
  if (progress < SCROLL_STAGES.MUSIC_END) return "music";
  if (progress < SCROLL_STAGES.DISSOLVE_END) return "dissolve";
  if (progress < SCROLL_STAGES.FLIGHT_END) return "flight";
  if (progress < SCROLL_STAGES.ASSEMBLE_END) return "assemble";
  return "reveal";
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export interface CameraPose {
  x: number;
  y: number;
  z: number;
  lookX: number;
  lookY: number;
  lookZ: number;
}

/**
 * Compute cinematic camera pose from normalized scroll progress [0..1]
 * and viewport aspect ratio so both the wide musical illustration and the
 * 3D vintage radio remain comfortably framed on desktop, tablet, and mobile.
 */
export function computeCinematicCameraPose(
  progress: number,
  aspect: number,
  pointerX: number,
  pointerY: number,
): CameraPose {
  // Ensure the 8.4-unit musical illustration fits horizontally even on portrait phones
  const baseZ = aspect < 0.85 ? 11.4 : aspect < 1.2 ? 9.2 : 7.6;
  const radioZ = aspect < 0.85 ? 9.8 : aspect < 1.2 ? 7.6 : 6.7;

  // Stage weights
  const dissolveW = smoothstep(0.18, 0.45, progress);
  const flightPeak = Math.sin(smoothstep(0.25, 0.82, progress) * Math.PI);
  const assembleW = smoothstep(0.62, 0.92, progress);
  const revealW = smoothstep(0.88, 1.0, progress);

  // Scene 1: Front-facing clear view of musical illustration
  // Scene 2: Pull back slightly + gentle orbital arc
  // Scene 3: Subtle 3D 3/4 angle showing wooden cabinet depth & protruding knobs
  // Scene 4: Settle slightly offset on wide screens so BrandReveal sits in open space
  const isWide = aspect >= 1.1;

  const orbitX =
    flightPeak * 0.85 +
    assembleW * (isWide ? 1.15 : 0.45) -
    revealW * (isWide ? 0.42 : 0.25);

  const orbitY =
    flightPeak * 0.42 +
    assembleW * 0.34 -
    revealW * (isWide ? 0.14 : 0.28);

  const z =
    lerp(baseZ, radioZ, assembleW) +
    dissolveW * 0.85 * (1 - assembleW) +
    revealW * (isWide ? 0.45 : 0.9);

  // Shift look target slightly left on desktop during Scene 4 so radio sits right-of-center
  // while BrandReveal typography commands the left/upper stage cleanly
  const lookX = revealW * (isWide ? -1.45 : 0.0);
  const lookY = revealW * (isWide ? 0.05 : -0.82);

  // Subtle interactive parallax
  const parallaxStrength = 0.28 * (1 - flightPeak * 0.35);

  return {
    x: orbitX + pointerX * parallaxStrength,
    y: orbitY + pointerY * (parallaxStrength * 0.75),
    z,
    lookX,
    lookY,
    lookZ: 0,
  };
}

export interface BindIntroScrollOptions {
  triggerEl: HTMLElement;
  pinEl: HTMLElement;
  onProgress: (progress: number) => void;
  onPhaseChange?: (phase: IntroPhase) => void;
}

/**
 * Bind GSAP ScrollTrigger to the pinned intro container.
 * Uses gsap.context for clean React Strict Mode teardown.
 */
export function bindIntroScrollTrigger({
  triggerEl,
  pinEl,
  onProgress,
  onPhaseChange,
}: BindIntroScrollOptions): () => void {
  gsap.registerPlugin(ScrollTrigger);

  let lastPhase: IntroPhase = "music";
  const state = { progress: 0 };

  const ctx = gsap.context(() => {
    gsap.to(state, {
      progress: 1,
      ease: "none",
      scrollTrigger: {
        trigger: triggerEl,
        pin: pinEl,
        start: "top top",
        end: "+=3400",
        scrub: 0.65,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const p = self.progress;
          onProgress(p);
          const nextPhase = getIntroPhase(p);
          if (nextPhase !== lastPhase) {
            lastPhase = nextPhase;
            onPhaseChange?.(nextPhase);
          }
        },
      },
    });
  }, triggerEl);

  return () => {
    ctx.revert();
  };
}
