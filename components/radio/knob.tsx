"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

type KnobProps = {
  label: string;
  /** 0 to 1. */
  value: number;
  onChange: (value: number) => void;
  /** Spoken value, e.g. "80 percent" or "1:23 of 3:20". */
  valueText?: string;
  disabled?: boolean;
  className?: string;
};

const SWEEP = 270; // degrees from fully left to fully right

/**
 * A real rotary control: drag up/down or left/right, use arrow keys, Home/End,
 * or the mouse wheel. Exposed to assistive tech as a slider.
 */
export function Knob({ label, value, onChange, valueText, disabled, className }: KnobProps) {
  const drag = React.useRef<{ y: number; x: number; start: number } | null>(null);
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  const angle = -SWEEP / 2 + clamp(value) * SWEEP;

  return (
    <div className={cn("flex flex-col items-center gap-2", className)}>
      <div
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(clamp(value) * 100)}
        aria-valuetext={valueText}
        aria-disabled={disabled}
        onPointerDown={(e) => {
          if (disabled) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { y: e.clientY, x: e.clientX, start: value };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          // Up or right turns it up. 160px of travel covers the full range.
          const delta = (d.y - e.clientY + (e.clientX - d.x)) / 160;
          onChange(clamp(d.start + delta));
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        onWheel={(e) => !disabled && onChange(clamp(value - Math.sign(e.deltaY) * 0.05))}
        onKeyDown={(e) => {
          if (disabled) return;
          const step = e.shiftKey ? 0.1 : 0.02;
          const next =
            e.key === "ArrowUp" || e.key === "ArrowRight"
              ? value + step
              : e.key === "ArrowDown" || e.key === "ArrowLeft"
                ? value - step
                : e.key === "Home"
                  ? 0
                  : e.key === "End"
                    ? 1
                    : null;
          if (next !== null) {
            e.preventDefault();
            onChange(clamp(next));
          }
        }}
        className={cn(
          "relative size-16 touch-none select-none rounded-full outline-none focus-visible:ring-2 focus-visible:ring-amber sm:size-20",
          disabled ? "cursor-not-allowed opacity-50" : "cursor-grab active:cursor-grabbing",
        )}
        style={{
          background:
            "radial-gradient(circle at 30% 25%, #f1d9a0, #d6a45c 38%, #8a5a26 75%, #4a2d12)",
          boxShadow:
            "0 8px 14px -4px rgba(0,0,0,.85), inset 0 2px 3px rgba(255,255,255,.35), inset 0 -4px 6px rgba(0,0,0,.45)",
        }}
      >
        {/* knurled edge */}
        <span
          aria-hidden="true"
          className="absolute inset-1 rounded-full"
          style={{
            background:
              "repeating-conic-gradient(rgba(0,0,0,.18) 0 4deg, transparent 4deg 12deg)",
          }}
        />
        <span
          aria-hidden="true"
          className="absolute inset-0 transition-transform duration-75"
          style={{ transform: `rotate(${angle}deg)` }}
        >
          <span className="absolute left-1/2 top-1.5 h-[30%] w-1 -translate-x-1/2 rounded-full bg-ink shadow-[0_0_0_1px_rgba(255,157,50,.5)]" />
        </span>
      </div>
      <span className="text-[10px] font-medium uppercase tracking-[0.25em] text-gold/80">
        {label}
      </span>
    </div>
  );
}
