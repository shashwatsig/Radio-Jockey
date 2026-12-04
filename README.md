# Radio-Jockey

> *"Where every frequency has a feeling."*

Radio-Jockey is a music discovery web application built with Next.js App Router, React, TypeScript, Tailwind CSS, shadcn/ui, Framer Motion, Three.js (`@react-three/fiber`), and GSAP ScrollTrigger.

## Running Locally

From the project root (`d:\radio-jockey-phase2`):

```bash
# Development server (hot reload)
npm run dev
```

Or build and run the production server:

```bash
npm run build
npm run start
```

Then open [http://localhost:3000](http://localhost:3000) in your browser and scroll through the 3D particle introduction.

## Project Structure

- `app/` — Next.js App Router pages (`/`, `/explore`, `/radio`, `/favorites`, `/about`)
- `components/intro/` — Scroll-driven 3D particle engine (`IntroSection`, `ParticleScene`, `MusicalFormation`, `ParticleTransition`, `RadioFormation`, `BrandReveal`)
- `components/site/`, `components/explore/`, `components/radio/`, `components/favorites/` — Landing sections and music discovery UI
- `lib/particle-utils.ts` & `lib/scroll-animation.ts` — Reference image contour sampling, GPU buffer pairing, and GSAP ScrollTrigger timeline
- `public/images/` — Reference images (`musical-illustration.jpg`, transparent `radio.png`, `radio-sketch.jpg`, `radio-original.png`)

## Multi-provider music

Search, trending and playback run on real providers (no hardcoded songs):

| Provider | Discovery | Playback |
|---|---|---|
| Jamendo | search, trending, licences, lyrics (when supplied) | direct stream in the radio player |
| Audius | search, trending | direct stream via the official stream endpoint |
| YouTube | search (Data API), trending | official embedded player |
| Spotify (optional) | search | official embed only |

Copy `.env.example` to `.env.local` and fill in your keys (see comments there). Keys are read only on the server (`lib/music`, `app/api/music`). Providers without keys are skipped.
