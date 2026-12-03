import Link from "next/link";

import { Logo } from "@/components/site/logo";

export function Footer() {
  return (
    <footer className="border-t border-gold/15 bg-ink">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <div className="flex flex-col gap-2">
          <Logo />
          <p className="font-display text-sm italic text-mute">
            Where every frequency has a feeling.
          </p>
        </div>
        <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-mute">
          <li>
            <Link href="/" className="hover:text-cream">
              Home
            </Link>
          </li>
          <li>
            <Link href="/explore" className="hover:text-cream">
              Explore
            </Link>
          </li>
          <li>
            <Link href="/radio" className="hover:text-cream">
              Radio
            </Link>
          </li>
          <li>
            <Link href="/favorites" className="hover:text-cream">
              Favorites
            </Link>
          </li>
          <li>
            <Link href="/about" className="hover:text-cream">
              About
            </Link>
          </li>
        </ul>
      </div>
    </footer>
  );
}
