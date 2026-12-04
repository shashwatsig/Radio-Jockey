"use client";

import * as React from "react";
import { Search, Tag, X } from "lucide-react";

import {
  getSuggestions,
  popularSuggestions,
  type Suggestion,
  type SuggestionKind,
} from "@/lib/search";
import { cn } from "@/lib/utils";

const kindIcon: Record<SuggestionKind, React.ComponentType<{ className?: string }>> = {
  genre: Tag,
};

type SearchBarProps = {
  query: string;
  onQueryChange: (value: string) => void;
  onPick: (suggestion: Suggestion) => void;
  /** Enter pressed with no suggestion highlighted: search right away. */
  onSubmit: () => void;
};

export function SearchBar({ query, onQueryChange, onPick, onSubmit }: SearchBarProps) {
  const id = React.useId();
  const listId = `${id}-list`;
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [open, setOpen] = React.useState(false);
  const [active, setActive] = React.useState(-1);

  const isEmpty = query.trim() === "";
  const suggestions = React.useMemo(
    () => (isEmpty ? popularSuggestions() : getSuggestions(query)),
    [isEmpty, query],
  );
  const expanded = open && suggestions.length > 0;

  function pick(s: Suggestion) {
    onPick(s);
    setOpen(false);
    setActive(-1);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    const n = suggestions.length;
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setOpen(true);
        if (n) setActive((i) => (i + 1) % n);
        break;
      case "ArrowUp":
        e.preventDefault();
        setOpen(true);
        if (n) setActive((i) => (i <= 0 ? n - 1 : i - 1));
        break;
      case "Enter":
        if (expanded && active >= 0) {
          e.preventDefault();
          pick(suggestions[active]);
        } else {
          setOpen(false);
          onSubmit();
        }
        break;
      case "Escape":
        if (expanded) {
          setOpen(false);
          setActive(-1);
        } else if (query) {
          onQueryChange("");
        }
        break;
    }
  }

  return (
    <div
      className="relative mx-auto w-full max-w-2xl"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setOpen(false);
          setActive(-1);
        }
      }}
    >
      <label htmlFor={`${id}-input`} className="sr-only">
        Search songs, artists, albums or genres
      </label>
      <div
        className={cn(
          "flex items-center gap-3 rounded-2xl border bg-ink-2/90 px-4 shadow-[0_0_50px_-20px_rgba(255,157,50,0.55)] backdrop-blur transition-colors",
          open ? "border-amber/70" : "border-gold/30 hover:border-gold/60",
        )}
      >
        <Search className="size-5 shrink-0 text-gold" aria-hidden="true" />
        <input
          ref={inputRef}
          id={`${id}-input`}
          type="text"
          role="combobox"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          aria-expanded={expanded}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${id}-opt-${active}` : undefined}
          placeholder="Search songs, artists, albums or genres…"
          value={query}
          onChange={(e) => {
            onQueryChange(e.target.value);
            setActive(-1);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onKeyDown={onKeyDown}
          className="h-14 min-w-0 flex-1 bg-transparent text-base text-cream placeholder:text-mute/80 focus:outline-none"
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              onQueryChange("");
              setActive(-1);
              inputRef.current?.focus();
            }}
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-mute transition-colors outline-none hover:bg-gold/15 hover:text-cream focus-visible:ring-2 focus-visible:ring-gold"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {expanded && (
        <div className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-gold/25 bg-ink-2 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.9)]">
          <p className="px-4 pb-1 pt-3 text-xs font-medium uppercase tracking-[0.2em] text-mute">
            {isEmpty ? "Popular searches" : "Suggestions"}
          </p>
          <ul id={listId} role="listbox" aria-label="Search suggestions" className="pb-2">
            {suggestions.map((s, i) => {
              const Icon = kindIcon[s.kind];
              return (
                <li
                  key={s.id}
                  id={`${id}-opt-${i}`}
                  role="option"
                  aria-selected={i === active}
                  // mouse-down keeps focus in the input so blur doesn't close the list first
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pick(s)}
                  onMouseEnter={() => setActive(i)}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 px-4 py-2.5",
                    i === active ? "bg-walnut/60 text-amber" : "text-cream",
                  )}
                >
                  <Icon className="size-4 shrink-0 text-gold" aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate">{s.label}</span>
                  <span className="shrink-0 text-xs text-mute">{s.hint}</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
