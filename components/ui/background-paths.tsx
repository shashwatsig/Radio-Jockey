import * as React from "react";

import { cn } from "@/lib/utils";

const PATH_COUNT = 30;

function StaticPaths({ position }: { position: 1 | -1 }) {
  const paths = Array.from({ length: PATH_COUNT }, (_, i) => ({
    id: i,
    d: `M-${380 - i * 5 * position} -${189 + i * 6}C-${
      380 - i * 5 * position
    } -${189 + i * 6} -${312 - i * 5 * position} ${216 - i * 6} ${
      152 - i * 5 * position
    } ${343 - i * 6}C${616 - i * 5 * position} ${470 - i * 6} ${
      684 - i * 5 * position
    } ${875 - i * 6} ${684 - i * 5 * position} ${875 - i * 6}`,
    color: i % 3 === 0 ? "#FF9D32" : "#D6A45C",
    width: 0.5 + i * 0.025,
    opacity: 0.08 + i * 0.006,
  }));

  return (
    <div className="pointer-events-none absolute inset-0">
      <svg
        className="h-full w-full"
        viewBox="0 0 696 316"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        {paths.map((path) => (
          <path
            key={path.id}
            d={path.d}
            stroke={path.color}
            strokeWidth={path.width}
            strokeOpacity={path.opacity}
          />
        ))}
      </svg>
    </div>
  );
}

type BackgroundPathsProps = {
  children?: React.ReactNode;
  className?: string;
};

function BackgroundPaths({ children, className }: BackgroundPathsProps) {
  return (
    <div className={cn("relative isolate overflow-hidden bg-ink", className)}>
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        <StaticPaths position={1} />
        <StaticPaths position={-1} />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(9,8,7,0.55)_70%,#090807_100%)]" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-ink" />
      </div>
      {children}
    </div>
  );
}

export { BackgroundPaths, StaticPaths as FloatingPaths };
