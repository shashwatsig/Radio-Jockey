"use client";

import Image from "next/image";

type RadioShowcaseProps = {
  src: string;
};

export function RadioShowcase({ src }: RadioShowcaseProps) {
  return (
    <div className="relative mx-auto w-full max-w-[560px] lg:max-w-none">
      <div
        aria-hidden="true"
        className="absolute left-1/2 top-1/2 -z-10 aspect-square w-[85%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(255,157,50,0.38),rgba(165,107,54,0.14)_60%,transparent)] blur-2xl"
      />
      <Image
        src={src}
        alt="A vintage wooden radio with a glowing amber dial"
        width={900}
        height={700}
        priority
        sizes="(min-width: 1024px) 50vw, 100vw"
        className="h-auto w-full drop-shadow-[0_30px_50px_rgba(0,0,0,0.6)]"
      />
    </div>
  );
}
