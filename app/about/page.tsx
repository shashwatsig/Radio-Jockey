import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";

export const metadata = { title: "About — Radio-Jockey" };

export default function AboutPage() {
  return (
    <section className="mx-auto flex min-h-[80vh] max-w-3xl flex-col justify-center px-4 pt-24 sm:px-6">
      <p className="text-xs font-medium uppercase tracking-[0.3em] text-amber">
        About
      </p>
      <h1 className="mt-4 font-display text-4xl font-semibold text-cream sm:text-5xl">
        Where every frequency has a feeling.
      </h1>
      <p className="mt-6 leading-relaxed text-mute">
        Radio-Jockey is a music discovery platform inspired by the warmth of
        vintage wooden radios. We blend the ritual of tuning a dial with modern
        discovery, so finding your next favourite song feels like a small piece
        of magic.
      </p>
      <Button asChild variant="amber" size="lg" className="group mt-8 self-start">
        <Link href="/explore">
          Explore Music
          <ArrowRight className="transition-transform duration-300 group-hover:translate-x-1.5" />
        </Link>
      </Button>
    </section>
  );
}
