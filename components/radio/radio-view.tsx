"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Radio } from "lucide-react";

import { Button } from "@/components/ui/button";
import { FavoriteButton } from "@/components/music/favorite-button";
import { ProviderBadge } from "@/components/music/provider-badge";
import { LyricsPanel, LyricsUnavailable } from "@/components/radio/lyrics-panel";
import { QueuePanel } from "@/components/radio/queue-panel";
import { VintageRadio } from "@/components/radio/vintage-radio";
import { usePlayer } from "@/components/providers/music-provider";
import { providerMeta } from "@/lib/music/types";
import { cn } from "@/lib/utils";

type TabId = "details" | "queue" | "lyrics";

export function RadioView() {
  const { track } = usePlayer();
  const [chosen, setChosen] = React.useState<TabId>("details");

  if (!track) {
    return (
      <section className="mx-auto flex min-h-[80vh] max-w-xl flex-col items-center justify-center px-4 pt-24 text-center">
        <span className="inline-flex size-16 items-center justify-center rounded-full bg-walnut/60 text-amber">
          <Radio className="size-8" aria-hidden="true" />
        </span>
        <h1 className="mt-6 font-display text-4xl font-semibold text-cream">The dial is quiet.</h1>
        <p className="mt-3 text-mute">
          Choose a song on the Explore page and it will start playing here.
        </p>
        <Button asChild variant="amber" size="lg" className="mt-8">
          <Link href="/explore">Explore Music</Link>
        </Button>
      </section>
    );
  }

  const tabs: { id: TabId; label: string }[] = [
    { id: "details", label: "Details" },
    { id: "queue", label: "Queue" },
    // Only offered when the provider supplies authorised lyrics for this track.
    ...(track.hasLyrics ? [{ id: "lyrics" as const, label: "Lyrics" }] : []),
  ];
  const tab = tabs.some((t) => t.id === chosen) ? chosen : "details";

  return (
    <section
      aria-labelledby="radio-heading"
      className="mx-auto max-w-5xl px-4 pb-20 pt-28 sm:px-6 lg:px-8"
    >
      <Button asChild variant="ghost" size="sm" className="-ml-3">
        <Link href="/explore">
          <ArrowLeft /> Back to Explore
        </Link>
      </Button>

      <h1 id="radio-heading" className="sr-only">
        Now playing: {track.title} by {track.artist}
      </h1>

      <div className="mt-6">
        <VintageRadio />
      </div>

      <div className="mt-8 overflow-hidden rounded-2xl border border-gold/20 bg-ink-2">
        <div role="tablist" aria-label="Track information" className="flex items-center border-b border-gold/15">
          {tabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              type="button"
              id={`tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls={`panel-${t.id}`}
              onClick={() => setChosen(t.id)}
              className={cn(
                "px-5 py-3 text-sm outline-none transition-colors focus-visible:bg-walnut/40",
                tab === t.id ? "border-b-2 border-amber text-amber" : "text-mute hover:text-cream",
              )}
            >
              {t.label}
            </button>
          ))}
          <div className="ml-auto pr-3">
            <FavoriteButton track={track} className="border border-gold/25" />
          </div>
        </div>

        <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
          {tab === "details" && (
            <div className="space-y-4 p-6">
              <div>
                <p className="font-display text-2xl text-cream">{track.title}</p>
                <p className="text-mute">
                  {track.artist}
                  {track.album ? <span className="italic"> · {track.album}</span> : null}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <ProviderBadge provider={track.provider} />
                <span className="text-gold">
                  Playing via {providerMeta[track.provider].playbackLabel}
                </span>
                {track.license && (
                  <a
                    href={track.license.url ?? undefined}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full border border-gold/20 px-3 py-1 text-mute hover:text-cream"
                  >
                    Licensed {track.license.name}
                  </a>
                )}
              </div>
              {track.sourceUrl && (
                <a
                  href={track.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm text-gold underline-offset-4 hover:underline"
                >
                  {track.provider === "jamendo"
                    ? `${track.artist} on Jamendo`
                    : `View on ${providerMeta[track.provider].label}`}
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
              )}
              {!track.hasLyrics && <LyricsUnavailable />}
            </div>
          )}
          {tab === "queue" && <QueuePanel />}
          {tab === "lyrics" && <LyricsPanel key={track.id} track={track} />}
        </div>
      </div>
    </section>
  );
}
