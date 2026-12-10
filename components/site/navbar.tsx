"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Menu, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Logo } from "@/components/site/logo";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "Home" },
  { href: "/explore", label: "Explore" },
  { href: "/radio", label: "Radio" },
  { href: "/favorites", label: "Favorites" },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function Navbar() {
  const pathname = usePathname();
  // The menu is "open" only for the route it was opened on, so it closes
  // automatically on navigation without an effect.
  const [openFor, setOpenFor] = React.useState<string | null>(null);
  const open = openFor === pathname;
  const setOpen = (next: boolean) => setOpenFor(next ? pathname : null);

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-gold/15 bg-ink/65 backdrop-blur-md">
      <nav
        aria-label="Primary"
        className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8"
      >
        <Logo />

        <div className="hidden items-center gap-8 md:flex">
          <ul className="flex items-center gap-7">
            {links.map((link) => {
              const active = isActive(pathname, link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "rounded-sm text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-gold",
                      active ? "text-gold" : "text-mute hover:text-cream",
                    )}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
          <Button asChild variant="amber" size="default" className="group">
            <Link href="/explore">
              Explore Music
              <ArrowRight className="transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </Button>
        </div>

        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </Button>
      </nav>

      <div
        id="mobile-menu"
        hidden={!open}
        className="border-t border-gold/15 bg-ink/95 backdrop-blur-md md:hidden"
      >
        <ul className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-4 sm:px-6">
          {links.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={isActive(pathname, link.href) ? "page" : undefined}
                className={cn(
                  "block rounded-md px-3 py-3 text-base hover:bg-gold/10",
                  isActive(pathname, link.href) ? "text-gold" : "text-cream",
                )}
              >
                {link.label}
              </Link>
            </li>
          ))}
          <li className="pt-2">
            <Button asChild variant="amber" size="lg" className="w-full">
              <Link href="/explore">
                Explore Music
                <ArrowRight />
              </Link>
            </Button>
          </li>
        </ul>
      </div>
    </header>
  );
}
