import { cn } from "@/lib/utils";

type SectionHeadingProps = {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  className?: string;
};

export function SectionHeading({
  id,
  eyebrow,
  title,
  description,
  className,
}: SectionHeadingProps) {
  return (
    <div className={cn("max-w-2xl", className)}>
      <p className="text-xs font-medium uppercase tracking-[0.25em] text-amber">
        {eyebrow}
      </p>
      <h2
        id={id}
        className="mt-3 font-display text-3xl font-semibold leading-tight text-cream sm:text-4xl lg:text-5xl"
      >
        {title}
      </h2>
      <p className="mt-4 text-base leading-relaxed text-mute sm:text-lg">
        {description}
      </p>
    </div>
  );
}
