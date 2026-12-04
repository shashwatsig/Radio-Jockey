"use client";

import { Loader2, Pause, Play, SkipBack, SkipForward } from "lucide-react";

import { Artwork } from "@/components/music/artwork";
import { Knob } from "@/components/radio/knob";
import {
  usePlayer,
  usePlayerActions,
  usePlayerTime,
} from "@/components/providers/music-provider";
import { formatDuration } from "@/lib/duration";
import { providerMeta } from "@/lib/music/types";
import { cn } from "@/lib/utils";

const wood =
  "linear-gradient(135deg, #6b3a1d 0%, #542b17 38%, #3b1d0e 100%), repeating-linear-gradient(92deg, rgba(0,0,0,.10) 0 2px, transparent 2px 7px)";

function Key({
  label,
  onClick,
  disabled,
  children,
  big,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
  big?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex items-center justify-center rounded-md border border-black/50 text-ink outline-none transition-all active:translate-y-0.5 focus-visible:ring-2 focus-visible:ring-amber disabled:cursor-not-allowed disabled:opacity-40",
        big ? "h-14 w-20" : "h-12 w-14",
      )}
      style={{
        background: "linear-gradient(#f5e6c8, #cfb98c 60%, #a98d5c)",
        boxShadow: "0 5px 0 #5b4220, 0 8px 12px rgba(0,0,0,.6), inset 0 1px 0 rgba(255,255,255,.6)",
      }}
    >
      {children}
    </button>
  );
}

/** Glass dial: a scale with a needle that tracks the playback position. */
function Dial() {
  const { track } = usePlayer();
  const { currentTime, duration } = usePlayerTime();
  const max = duration || track?.duration || 0;
  const progress = track?.playback.kind === "stream" && max ? Math.min(1, currentTime / max) : 0;
  return (
    <div
      aria-hidden="true"
      className="relative h-14 overflow-hidden rounded-md border border-black/60"
      style={{
        background: "linear-gradient(180deg, #3a2410, #1b1008)",
        boxShadow: "inset 0 3px 10px rgba(0,0,0,.8)",
      }}
    >
      <div
        className="absolute inset-x-3 bottom-3 h-4 opacity-80"
        style={{
          backgroundImage:
            "repeating-linear-gradient(90deg, #d6a45c 0 1px, transparent 1px 10px), repeating-linear-gradient(90deg, #d6a45c 0 2px, transparent 2px 50px)",
          backgroundSize: "100% 50%, 100% 100%",
          backgroundRepeat: "no-repeat",
        }}
      />
      <div className="absolute inset-x-3 top-1 flex justify-between text-[9px] tracking-widest text-gold/70">
        {["88", "92", "96", "100", "104", "108"].map((n) => (
          <span key={n}>{n}</span>
        ))}
      </div>
      <span
        className="absolute inset-y-1 w-0.5 bg-amber shadow-[0_0_10px_2px_rgba(255,157,50,.8)] transition-[left] duration-300 ease-linear"
        style={{ left: `calc(0.75rem + (100% - 1.5rem) * ${progress})` }}
      />
    </div>
  );
}

function Display() {
  const player = usePlayer();
  const { currentTime, duration } = usePlayerTime();
  const track = player.track;
  if (!track) return null;
  const max = duration || track.duration || 0;
  const stream = track.playback.kind === "stream";
  return (
    <div
      className="rounded-md border border-black/60 px-4 py-3 font-mono"
      style={{ background: "#120b05", boxShadow: "inset 0 2px 8px rgba(0,0,0,.9)" }}
    >
      <p className="truncate text-base text-amber [text-shadow:0_0_8px_rgba(255,157,50,.6)]">
        {track.title}
      </p>
      <p className="truncate text-xs text-amber/70">{track.artist}</p>
      <p className="mt-2 flex items-center justify-between text-[11px] uppercase tracking-wider text-gold/80">
        <span>Tuned to {providerMeta[track.provider].playbackLabel}</span>
        <span className="tabular-nums">
          {stream ? `${formatDuration(currentTime)} / ${formatDuration(max || null)}` : "embedded"}
        </span>
      </p>
    </div>
  );
}

export function VintageRadio() {
  const player = usePlayer();
  const { togglePlay, next, previous, seek, setVolume } = usePlayerActions();
  const { currentTime, duration } = usePlayerTime();
  const track = player.track;
  if (!track) return null;

  const stream = track.playback.kind === "stream";
  const max = duration || track.duration || 0;
  // Spotify's embed can't be driven from outside; its own controls are in the dock.
  const remote = track.provider !== "spotify";

  return (
    <div
      className="relative rounded-[2rem] border border-black/60 p-4 sm:p-6"
      style={{
        background: wood,
        boxShadow:
          "0 40px 80px -30px rgba(0,0,0,.9), inset 0 2px 0 rgba(255,200,140,.25), inset 0 -6px 14px rgba(0,0,0,.5)",
      }}
    >
      <div className="mb-4 flex items-center justify-between px-2">
        <span className="font-display text-lg italic tracking-wide text-gold">Radio-Jockey</span>
        <span className="flex items-center gap-2 text-[10px] uppercase tracking-[0.3em] text-gold/80">
          On air
          <span
            aria-hidden="true"
            className={cn(
              "size-2.5 rounded-full transition-all",
              player.isPlaying
                ? "bg-amber shadow-[0_0_12px_3px_rgba(255,157,50,.9)]"
                : "bg-black/60",
            )}
          />
        </span>
      </div>

      <div className="grid gap-5 md:grid-cols-[1fr_1.35fr] [&>*]:min-w-0">
        {/* Speaker cloth with the cover as a medallion */}
        <div
          className="relative flex aspect-square items-center justify-center overflow-hidden rounded-2xl border border-black/60"
          style={{
            background:
              "radial-gradient(circle at 50% 50%, #3b2a1a, #1d130b 80%), repeating-radial-gradient(circle, rgba(214,164,92,.12) 0 2px, transparent 2px 9px)",
            boxShadow: "inset 0 6px 18px rgba(0,0,0,.9)",
          }}
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-70"
            style={{
              backgroundImage:
                "radial-gradient(rgba(0,0,0,.65) 1.5px, transparent 1.6px)",
              backgroundSize: "9px 9px",
            }}
          />
          <div
            className={cn(
              "relative size-3/5 overflow-hidden rounded-full border-4 border-gold/70 shadow-[0_0_40px_-6px_rgba(255,157,50,.55)]",
              player.isPlaying && "motion-safe:animate-spin [animation-duration:18s]",
            )}
          >
            <Artwork track={track} priority sizes="(min-width: 768px) 25vw, 60vw" />
            <span
              aria-hidden="true"
              className="absolute left-1/2 top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border border-black/60 bg-ink"
            />
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <Dial />
          <Display />

          <div className="grid grid-cols-2 items-end gap-x-2 gap-y-4 px-1 sm:grid-cols-[auto_1fr_auto]">
            <Knob
              className="justify-self-start"
              label="Volume"
              value={player.muted ? 0 : player.volume}
              onChange={setVolume}
              valueText={`${Math.round((player.muted ? 0 : player.volume) * 100)} percent`}
              disabled={!stream}
            />
            <div className="order-first col-span-2 flex items-end justify-center gap-2 sm:order-none sm:col-span-1 sm:gap-3">
              <Key label="Previous track" onClick={previous} disabled={!player.hasPrevious && !stream}>
                <SkipBack className="size-5 fill-ink" aria-hidden="true" />
              </Key>
              <Key
                label={player.isPlaying ? "Pause" : "Play"}
                onClick={togglePlay}
                disabled={!remote}
                big
              >
                {player.isBuffering && !player.isPlaying ? (
                  <Loader2 className="size-6 animate-spin" aria-hidden="true" />
                ) : player.isPlaying ? (
                  <Pause className="size-6 fill-ink" aria-hidden="true" />
                ) : (
                  <Play className="size-6 translate-x-px fill-ink" aria-hidden="true" />
                )}
              </Key>
              <Key label="Next track" onClick={next} disabled={!player.hasNext}>
                <SkipForward className="size-5 fill-ink" aria-hidden="true" />
              </Key>
            </div>
            <Knob
              className="justify-self-end"
              label="Tuning"
              value={max ? currentTime / max : 0}
              onChange={(v) => seek(v * max)}
              valueText={`${formatDuration(currentTime)} of ${formatDuration(max || null)}`}
              disabled={!stream || !max}
            />
          </div>

          {player.error && (
            <p
              role="alert"
              className="rounded-md border border-amber/40 bg-black/40 px-3 py-2 text-sm text-amber"
            >
              {player.error}
            </p>
          )}
          {!stream && (
            <p className="px-1 text-xs leading-relaxed text-cream/70">
              {remote
                ? `${providerMeta[track.provider].label} plays through its own official player (bottom of the screen). Volume and seeking happen there.`
                : "Spotify plays only in its official embedded player at the bottom of the screen, so use its controls to play and pause."}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
