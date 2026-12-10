import Link from "next/link";

import { cn } from "@/lib/utils";

export function RadioIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={cn("size-7", className)}
    >
      <path
        d="M10 7 L6 2 M22 7 L26 2"
        stroke="#D6A45C"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <rect
        x="2.5"
        y="7"
        width="27"
        height="20"
        rx="4"
        fill="#542B17"
        stroke="#D6A45C"
        strokeWidth="1.6"
      />
      <circle cx="11" cy="17" r="5" stroke="#A56B36" strokeWidth="1.4" />
      <path
        d="M8.8 15h4.4M8.8 17h4.4M8.8 19h4.4"
        stroke="#A56B36"
        strokeWidth="1"
        strokeLinecap="round"
      />
      <rect x="18.5" y="12" width="8" height="4" rx="1" fill="#FF9D32" />
      <circle cx="20.5" cy="21.5" r="1.6" fill="#D6A45C" />
      <circle cx="25" cy="21.5" r="1.6" fill="#D6A45C" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label="Radio-Jockey home"
      className={cn(
        "group inline-flex items-center gap-2.5 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-gold",
        className,
      )}
    >
      <RadioIcon className="transition-transform duration-300 group-hover:-rotate-6" />
      <span className="font-display text-xl font-semibold tracking-tight text-cream">
        Radio-<span className="text-gold">Jockey</span>
      </span>
    </Link>
  );
}
