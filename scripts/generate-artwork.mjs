/* eslint-disable @typescript-eslint/no-unused-vars */
// Generates original, license-free SVG artwork for every track and genre.
// Run: node --experimental-strip-types scripts/generate-artwork.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { tracks } from "../data/music.ts";
import { genres } from "../data/categories.ts";

const OUT = new URL("../public/artwork/", import.meta.url);
mkdirSync(OUT, { recursive: true });

// Warm, vintage palettes per genre: [dark, mid, accent, light]
const palettes = {
  bollywood: ["#2A0E08", "#8C1D18", "#F29A2E", "#FFD98A"],
  "english-pop": ["#3A160A", "#B5451B", "#FF9D32", "#FFE3B0"],
  indie: ["#1D2412", "#4A5A2E", "#D6A45C", "#F2E2B8"],
  "lo-fi": ["#120D09", "#2B2018", "#A56B36", "#F5D9A8"],
  classical: ["#17120E", "#3B2A1A", "#D6A45C", "#FBF0D5"],
  rock: ["#090807", "#2A0F0A", "#D9381E", "#FF9D32"],
  jazz: ["#0B1412", "#1F2F2C", "#C98B3C", "#F4DDA6"],
  retro: ["#2A140C", "#6B2C1A", "#E0B25C", "#F8E7C0"],
};

function hash(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return h >>> 0;
}

function rngFrom(seed) {
  let a = hash(seed);
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f = (n) => Math.round(n * 10) / 10;

const motifs = {
  bollywood(w, h, r, [d, m, a, l]) {
    const cx = w * (0.4 + r() * 0.2), cy = h * (0.4 + r() * 0.2);
    const base = Math.min(w, h);
    let s = "";
    const petals = 10 + Math.floor(r() * 6);
    for (let i = 0; i < petals; i++) {
      s += `<ellipse cx="${f(cx)}" cy="${f(cy - base * 0.26)}" rx="${f(base * 0.06)}" ry="${f(base * 0.2)}" fill="${a}" opacity="0.55" transform="rotate(${f((360 / petals) * i)} ${f(cx)} ${f(cy)})"/>`;
    }
    for (let k = 1; k <= 4; k++) {
      s += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(base * 0.1 * k)}" fill="none" stroke="${l}" stroke-opacity="${0.5 - k * 0.08}" stroke-width="2"/>`;
    }
    s += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(base * 0.07)}" fill="${l}"/>`;
    return s;
  },
  "english-pop"(w, h, r, [d, m, a, l]) {
    let s = "";
    const base = Math.min(w, h);
    for (let i = 0; i < 6; i++) {
      const cx = r() * w, cy = r() * h, rad = base * (0.15 + r() * 0.3);
      s += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(rad)}" fill="${i % 2 ? a : l}" opacity="${f(0.25 + r() * 0.35)}"/>`;
    }
    s += `<circle cx="${f(w * 0.5)}" cy="${f(h * 0.5)}" r="${f(base * 0.22)}" fill="${l}" opacity="0.9"/>`;
    return s;
  },
  indie(w, h, r, [d, m, a, l]) {
    let s = `<circle cx="${f(w * (0.3 + r() * 0.4))}" cy="${f(h * 0.3)}" r="${f(Math.min(w, h) * 0.12)}" fill="${l}" opacity="0.9"/>`;
    const layers = 4;
    for (let k = 0; k < layers; k++) {
      let pts = `0,${h} `;
      const steps = 6;
      const baseY = h * (0.5 + k * 0.12);
      for (let i = 0; i <= steps; i++) {
        pts += `${f((w / steps) * i)},${f(baseY - r() * h * 0.22)} `;
      }
      pts += `${w},${h}`;
      s += `<polygon points="${pts}" fill="${k % 2 ? m : d}" opacity="${f(0.55 + k * 0.12)}"/>`;
    }
    return s;
  },
  "lo-fi"(w, h, r, [d, m, a, l]) {
    const base = Math.min(w, h);
    let s = `<circle cx="${f(w * (0.6 + r() * 0.2))}" cy="${f(h * 0.32)}" r="${f(base * 0.14)}" fill="${l}" opacity="0.92"/>`;
    s += `<circle cx="${f(w * 0.66)}" cy="${f(h * 0.28)}" r="${f(base * 0.12)}" fill="${m}" opacity="0.8"/>`;
    let x = 0;
    while (x < w) {
      const bw = base * (0.06 + r() * 0.08);
      const bh = h * (0.18 + r() * 0.3);
      s += `<rect x="${f(x)}" y="${f(h - bh)}" width="${f(bw)}" height="${f(bh)}" fill="${d}" opacity="0.92"/>`;
      if (r() > 0.4) {
        s += `<rect x="${f(x + bw * 0.25)}" y="${f(h - bh + bh * 0.2)}" width="${f(bw * 0.2)}" height="${f(bw * 0.2)}" fill="${a}"/>`;
      }
      x += bw + base * 0.01;
    }
    return s;
  },
  classical(w, h, r, [d, m, a, l]) {
    let s = "";
    const top = h * (0.3 + r() * 0.1);
    for (let i = 0; i < 5; i++) {
      s += `<line x1="0" x2="${w}" y1="${f(top + i * h * 0.045)}" y2="${f(top + i * h * 0.045)}" stroke="${l}" stroke-opacity="0.55" stroke-width="2"/>`;
    }
    for (let i = 0; i < 4; i++) {
      const cx = w * (0.15 + r() * 0.7);
      s += `<circle cx="${f(cx)}" cy="${f(top + r() * h * 0.18)}" r="${f(h * 0.028)}" fill="${a}"/>`;
    }
    for (let i = 0; i < 5; i++) {
      const rad = Math.min(w, h) * (0.3 + i * 0.12);
      s += `<circle cx="${f(w * 0.5)}" cy="${f(h * 1.05)}" r="${f(rad)}" fill="none" stroke="${a}" stroke-opacity="${f(0.45 - i * 0.07)}" stroke-width="2"/>`;
    }
    return s;
  },
  rock(w, h, r, [d, m, a, l]) {
    let s = "";
    const cx = w * (0.35 + r() * 0.3), cy = h * 1.05;
    for (let i = 0; i < 16; i++) {
      const ang = (-Math.PI * (i + 0.5)) / 16;
      const len = Math.max(w, h) * (0.9 + r() * 0.3);
      const half = 0.05;
      const p = (t) => `${f(cx + Math.cos(ang + t) * len)},${f(cy + Math.sin(ang + t) * len)}`;
      s += `<polygon points="${f(cx)},${f(cy)} ${p(-half)} ${p(half)}" fill="${i % 2 ? a : m}" opacity="0.4"/>`;
    }
    const bx = w * 0.5, by = h * 0.5, sc = Math.min(w, h) / 100;
    s += `<polygon points="${f(bx + 6 * sc)},${f(by - 34 * sc)} ${f(bx - 14 * sc)},${f(by + 4 * sc)} ${f(bx - 1 * sc)},${f(by + 4 * sc)} ${f(bx - 8 * sc)},${f(by + 34 * sc)} ${f(bx + 16 * sc)},${f(by - 8 * sc)} ${f(bx + 3 * sc)},${f(by - 8 * sc)}" fill="${l}"/>`;
    return s;
  },
  jazz(w, h, r, [d, m, a, l]) {
    let s = `<circle cx="${f(w * (0.3 + r() * 0.4))}" cy="${f(h * 0.3)}" r="${f(Math.min(w, h) * 0.16)}" fill="${l}" opacity="0.88"/>`;
    const n = 9;
    const bw = w / n;
    for (let i = 0; i < n; i++) {
      const bh = h * (0.25 + r() * 0.5);
      s += `<rect x="${f(i * bw + bw * 0.12)}" y="${f(h - bh)}" width="${f(bw * 0.76)}" height="${f(bh)}" fill="${i % 3 === 0 ? a : m}" opacity="${f(0.55 + r() * 0.35)}"/>`;
    }
    return s;
  },
  retro(w, h, r, [d, m, a, l]) {
    let s = "";
    const cx = w * 0.5, cy = h * 0.5;
    const rays = 24;
    for (let i = 0; i < rays; i += 2) {
      const a1 = (Math.PI * 2 * i) / rays, a2 = (Math.PI * 2 * (i + 1)) / rays;
      const len = Math.max(w, h);
      s += `<polygon points="${f(cx)},${f(cy)} ${f(cx + Math.cos(a1) * len)},${f(cy + Math.sin(a1) * len)} ${f(cx + Math.cos(a2) * len)},${f(cy + Math.sin(a2) * len)}" fill="${a}" opacity="0.18"/>`;
    }
    const base = Math.min(w, h);
    s += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(base * 0.3)}" fill="${d}"/>`;
    for (let k = 1; k <= 5; k++) {
      s += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(base * (0.06 + k * 0.04))}" fill="none" stroke="${l}" stroke-opacity="0.18" stroke-width="1.5"/>`;
    }
    s += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(base * 0.1)}" fill="${a}"/>`;
    s += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(base * 0.015)}" fill="${d}"/>`;
    return s;
  },
};

function svg(seed, genre, w, h) {
  const [d, m, a, l] = palettes[genre];
  const r = rngFrom(seed);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
<defs>
<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${m}"/><stop offset="1" stop-color="${d}"/></linearGradient>
<radialGradient id="glow" cx="0.3" cy="0.25" r="0.9"><stop offset="0" stop-color="${a}" stop-opacity="0.35"/><stop offset="1" stop-color="${a}" stop-opacity="0"/></radialGradient>
</defs>
<rect width="${w}" height="${h}" fill="url(#bg)"/>
<rect width="${w}" height="${h}" fill="url(#glow)"/>
${motifs[genre](w, h, r, [d, m, a, l])}
</svg>
`;
}

for (const t of tracks) {
  writeFileSync(new URL(`${t.id}.svg`, OUT), svg(t.id, t.genre, 600, 600));
}
for (const g of genres) {
  writeFileSync(new URL(`genre-${g.id}.svg`, OUT), svg(`genre-${g.id}`, g.id, 800, 600));
}
console.log(`Generated ${tracks.length} track covers and ${genres.length} genre backgrounds.`);
