"use client";

import * as React from "react";
import { Coffee, Crosshair, Heart, Hourglass, Moon, Zap } from "lucide-react";

import { moods } from "@/data/categories";
import { tracks, type MoodId } from "@/data/music";
import { cn } from "@/lib/utils";

const icons: Record<MoodId, React.ComponentType<{ className?: string }>> = {
  chill: Coffee,
  focus: Crosshair,
  romantic: Heart,
  energetic: Zap,
  nostalgic: Hourglass,
  "late-night": Moon,
};

type MoodPickerProps = {
  selected: MoodId | null;
  onSelect: (mood: MoodId | null) => void;
};

export function MoodPicker({ selected, onSelect }: MoodPickerProps) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-6">
      {moods.map((mood) => {
        const Icon = icons[mood.id];
        const active = selected === mood.id;
        const count = tracks.filter((t) => t.mood.includes(mood.id)).length;
        return (
          <li key={mood.id}>
            <button
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(active ? null : mood.id)}
              className={cn(
                "group flex h-full w-full flex-col rounded-xl border bg-ink p-4 text-left outline-none transition-all duration-300 hover:-translate-y-1 hover:border-amber/60 hover:shadow-[0_10px_40px_-12px_rgba(255,157,50,0.35)] focus-visible:ring-2 focus-visible:ring-gold sm:p-5",
                active ? "border-amber bg-walnut/40" : "border-gold/20",
              )}
            >
              <span
                className={cn(
                  "inline-flex size-10 items-center justify-center rounded-full transition-colors",
                  active
                    ? "bg-amber text-ink"
                    : "bg-walnut/60 text-amber group-hover:bg-amber group-hover:text-ink",
                )}
              >
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span className="mt-4 font-display text-lg font-semibold text-cream">
                {mood.name}
              </span>
              <span className="mt-1 text-sm leading-snug text-mute">{mood.description}</span>
              <span className="mt-3 text-xs text-gold">{count} songs</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
