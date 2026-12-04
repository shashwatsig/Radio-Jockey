export function TrackSkeletonGrid({ count = 8 }: { count?: number }) {
  return (
    <ul
      aria-hidden="true"
      className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4"
    >
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className="rounded-xl border border-gold/10 bg-ink-2 p-3">
          <div className="aspect-square animate-pulse rounded-lg bg-walnut/50" />
          <div className="mt-3 h-4 w-3/4 animate-pulse rounded bg-walnut/50" />
          <div className="mt-2 h-3 w-1/2 animate-pulse rounded bg-walnut/40" />
          <div className="mt-4 h-5 w-1/3 animate-pulse rounded-full bg-walnut/40" />
        </li>
      ))}
    </ul>
  );
}
