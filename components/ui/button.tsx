import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-ink disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-cream text-ink hover:bg-cream/90",
        destructive: "bg-red-700 text-white hover:bg-red-700/90",
        outline:
          "border border-gold/40 bg-transparent text-cream hover:border-gold hover:bg-gold/10",
        secondary: "bg-ink-2 text-cream hover:bg-walnut/60",
        ghost: "text-cream hover:bg-gold/10",
        link: "text-gold underline-offset-4 hover:underline",
        amber:
          "bg-gradient-to-b from-amber to-gold text-ink font-semibold shadow-[0_0_24px_-4px_rgba(255,157,50,0.55)] hover:shadow-[0_0_34px_-2px_rgba(255,157,50,0.75)] hover:brightness-105",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 gap-1.5 rounded-md px-3",
        lg: "h-12 rounded-lg px-7 text-base",
        icon: "size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
