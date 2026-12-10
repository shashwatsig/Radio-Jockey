import * as THREE from "three";

export interface ParticleAttributeData {
  count: number;
  positions: Float32Array; // Scene 1: Musical illustration (vec3)
  targets: Float32Array; // Scene 3: Vintage radio (vec3)
  controls: Float32Array; // Scene 2: Curved 3D Bezier midpoint (vec3)
  musicColors: Float32Array; // Scene 1 warm golden/amber colors (vec3)
  radioColors: Float32Array; // Scene 3 walnut/gold/amber colors (vec3)
  /**
   * Meta attributes per particle (vec4):
   * x: stage (0..6) for progressive radio assembly
   * y: disintegrateOrder (0..1) for staggered Scene 2 dissolve
   * z: displayMask (0..1) — 1.0 if inside the digital display / amber EQ zone
   * w: focalMask (0..1) — 1.0 if part of central play focal point or knob/gold highlight
   */
  meta: Float32Array;
  seeds: Float32Array; // Random [0..1] per particle for flicker & organic motion
  sizes: Float32Array; // Base point size multiplier per particle
}

export type DeviceTier = "desktop" | "tablet" | "mobile";

export const MUSICAL_IMAGE_SRC = "/images/musical-illustration.jpg";
export const RADIO_IMAGE_SRC = "/images/radio.png";

// Palette constants matching globals.css
const COLOR_WALNUT = new THREE.Color("#542B17");
const COLOR_WOOD_HIGHLIGHT = new THREE.Color("#A56B36");
const COLOR_GOLD = new THREE.Color("#D6A45C");
const COLOR_AMBER = new THREE.Color("#FF9D32");
const COLOR_BRIGHT = new THREE.Color("#FFD18A");

/** Deterministic PRNG (Mulberry32) so particle buffers stay reproducible */
function createRng(seed: number) {
  let a = seed >>> 0;
  return function next(): number {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getDeviceTier(viewportWidth: number): DeviceTier {
  if (viewportWidth < 640) return "mobile";
  if (viewportWidth < 1024) return "tablet";
  return "desktop";
}

export function getAdaptiveParticleCount(
  tier: DeviceTier,
  reducedMotion = false,
): number {
  if (reducedMotion) return tier === "mobile" ? 2800 : 5000;
  if (tier === "mobile") return 6800;
  if (tier === "tablet") return 11500;
  return 16500;
}

export function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

interface SampledPoint {
  x: number;
  y: number;
  z: number;
  r: number;
  g: number;
  b: number;
  stage: number;
  order: number;
  displayMask: number;
  focalMask: number;
  size: number;
}

/**
 * Sample the black-and-white continuous-line musical illustration into 3D space.
 * Preserves the exact proportions and layout:
 * left note -> left treble clef -> central play symbol -> right treble clef -> right note
 * connected by the horizontal baseline.
 */
export function sampleMusicalFromImage(
  img: HTMLImageElement,
  count: number,
): SampledPoint[] {
  const rng = createRng(20261203);
  const w = Math.min(960, img.naturalWidth || 960);
  const h = Math.round((w * (img.naturalHeight || 595)) / (img.naturalWidth || 1920));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return buildFallbackMusicalPoints(count);

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);

  interface Candidate {
    nx: number;
    ny: number;
    weight: number;
    region: "line" | "note" | "clef" | "play";
  }

  const candidates: Candidate[] = [];
  let totalWeight = 0;

  for (let y = 1; y < h - 1; y++) {
    const ny = y / h;
    for (let x = 1; x < w - 1; x++) {
      const idx = (y * w + x) * 4;
      const luma = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      if (luma > 180) continue;

      const darkness = (255 - luma) / 255;
      const nx = x / w;

      let region: Candidate["region"] = "line";
      let regionBoost = 1.0;

      if (nx >= 0.39 && nx <= 0.59 && ny < 0.78) {
        region = "play";
        regionBoost = 1.55; // Focal point density boost
      } else if ((nx >= 0.255 && nx <= 0.365) || (nx >= 0.60 && nx <= 0.71)) {
        region = "clef";
        regionBoost = 1.1;
      } else if ((nx >= 0.135 && nx <= 0.245) || (nx >= 0.765 && nx <= 0.875)) {
        region = "note";
        regionBoost = 1.25;
      } else {
        region = "line";
        regionBoost = 1.85; // Keep thin horizontal connecting line crisp & unbroken
      }

      const weight = darkness * regionBoost;
      candidates.push({ nx, ny, weight, region });
      totalWeight += weight;
    }
  }

  if (candidates.length < 50) {
    return buildFallbackMusicalPoints(count);
  }

  // Build CDF for weighted importance sampling
  const cdf = new Float64Array(candidates.length);
  let acc = 0;
  for (let i = 0; i < candidates.length; i++) {
    acc += candidates[i].weight / totalWeight;
    cdf[i] = acc;
  }

  const worldWidth = 8.4;
  const worldHeight = worldWidth * (h / w);
  const points: SampledPoint[] = new Array(count);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const u = rng();
    // Binary search CDF
    let lo = 0;
    let hi = candidates.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (cdf[mid] < u) lo = mid + 1;
      else hi = mid;
    }
    const c = candidates[lo];

    // Layer role: 72% crisp core contour, 18% rear echo depth layer, 10% glowing aura
    const layerRoll = rng();
    const isEcho = layerRoll > 0.72 && layerRoll <= 0.9;
    const isHalo = layerRoll > 0.9;

    const jitterXY = isHalo ? 0.065 : isEcho ? 0.022 : 0.011;
    const wx = (c.nx - 0.5) * worldWidth + (rng() - 0.5) * jitterXY;
    const wy = (0.5 - c.ny) * worldHeight + (rng() - 0.5) * jitterXY;

    // Multi-layer 3D depth per musical element
    let baseZ = -0.14;
    let focalMask = 0.0;
    let disintegrateOrder = 0.15;

    if (c.region === "play") {
      // Central circular play symbol stands forward as the 3D focal point
      const dx = c.nx - 0.49;
      const dy = c.ny - 0.47;
      const dist = Math.hypot(dx, dy);
      const isInnerTriangle = dist < 0.095;
      baseZ = isInnerTriangle ? 0.58 : 0.36;
      focalMask = 1.0;
      disintegrateOrder = 0.62 + rng() * 0.35; // Central play dissolves last
    } else if (c.region === "clef") {
      baseZ = 0.18 + Math.cos((c.ny - 0.48) * 7.5) * 0.2;
      focalMask = 0.55;
      disintegrateOrder = 0.32 + rng() * 0.34;
    } else if (c.region === "note") {
      baseZ = 0.08 + Math.sin(wx * 0.9) * 0.12;
      focalMask = 0.35;
      disintegrateOrder = 0.05 + rng() * 0.3; // Outer notes dissolve first
    } else {
      baseZ = -0.16 + Math.sin(wx * 1.1) * 0.05;
      focalMask = 0.15;
      disintegrateOrder = 0.08 + Math.abs(c.nx - 0.5) * 0.5 + rng() * 0.15;
    }

    const wz = isEcho
      ? baseZ - 0.32 - rng() * 0.18
      : isHalo
        ? baseZ + (rng() - 0.5) * 0.65
        : baseZ + (rng() - 0.5) * 0.06;

    // Warm gold -> amber -> bright highlight palette
    const tone = rng();
    if (c.region === "play" && tone > 0.35) {
      tmpColor.copy(COLOR_AMBER).lerp(COLOR_BRIGHT, (tone - 0.35) / 0.65);
    } else if (isEcho) {
      tmpColor.copy(COLOR_WOOD_HIGHLIGHT).lerp(COLOR_GOLD, tone * 0.6);
    } else {
      tmpColor.copy(COLOR_GOLD).lerp(COLOR_AMBER, tone * 0.85);
      if (tone > 0.88) tmpColor.lerp(COLOR_BRIGHT, 0.7);
    }

    points[i] = {
      x: wx,
      y: wy,
      z: wz,
      r: tmpColor.r,
      g: tmpColor.g,
      b: tmpColor.b,
      stage: 0,
      order: Math.min(1, Math.max(0, disintegrateOrder)),
      displayMask: 0,
      focalMask,
      size: isHalo ? 0.65 + rng() * 0.5 : isEcho ? 0.75 + rng() * 0.35 : 0.9 + rng() * 0.55,
    };
  }

  return points;
}

/**
 * Sample the transparent vintage wooden radio PNG into true 3D coordinates,
 * preserving its silhouette, curved walnut cabinet depth, metallic gold borders,
 * digital display, left/right knobs, speaker grille, and bottom playback controls.
 *
 * Stage indices (0..6) match the exact Scene 3 build order:
 * 0: Outer wooden radio body
 * 1: Inner golden metallic borders
 * 2: Digital display
 * 3: Left and right circular knobs
 * 4: Central speaker / grille & slider
 * 5: Bottom playback controls
 * 6: Fine decorative details
 */
export function sampleRadioFromImage(
  img: HTMLImageElement,
  count: number,
): SampledPoint[] {
  const rng = createRng(771199);
  const w = 664;
  const h = Math.round((w * (img.naturalHeight || 848)) / (img.naturalWidth || 1328));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return buildFallbackRadioPoints(count);

  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);

  interface RadioCandidate {
    nx: number;
    ny: number;
    r: number;
    g: number;
    b: number;
    edge: number;
    luma: number;
    weight: number;
    stage: number;
    z: number;
    displayMask: number;
    focalMask: number;
  }

  const candidates: RadioCandidate[] = [];
  let totalWeight = 0;

  const getLuma = (px: number, py: number) => {
    const i = (py * w + px) * 4;
    if (data[i + 3] < 90) return 0;
    return (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
  };

  for (let y = 1; y < h - 1; y++) {
    const ny = y / h;
    for (let x = 1; x < w - 1; x++) {
      const idx = (y * w + x) * 4;
      const alpha = data[idx + 3];
      if (alpha < 110) continue;

      const nx = x / w;
      const r = data[idx] / 255;
      const g = data[idx + 1] / 255;
      const b = data[idx + 2] / 255;
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;

      // Sobel edge magnitude + alpha silhouette edge
      const gx =
        getLuma(x + 1, y - 1) +
        2 * getLuma(x + 1, y) +
        getLuma(x + 1, y + 1) -
        (getLuma(x - 1, y - 1) + 2 * getLuma(x - 1, y) + getLuma(x - 1, y + 1));
      const gy =
        getLuma(x - 1, y + 1) +
        2 * getLuma(x, y + 1) +
        getLuma(x + 1, y + 1) -
        (getLuma(x - 1, y - 1) + 2 * getLuma(x, y - 1) + getLuma(x + 1, y - 1));
      const edge = Math.min(1, Math.hypot(gx, gy) * 1.4);

      const isSilhouetteEdge =
        data[(y * w + (x - 2)) * 4 + 3] < 90 ||
        data[(y * w + (x + 2)) * 4 + 3] < 90 ||
        data[((Math.max(0, y - 2)) * w + x) * 4 + 3] < 90 ||
        data[((Math.min(h - 1, y + 2)) * w + x) * 4 + 3] < 90;

      // Classify pixel into the exact 7 components of radio.png
      const leftKnobDist = Math.hypot((nx - 0.168) * 1.56, ny - 0.708);
      const rightKnobDist = Math.hypot((nx - 0.832) * 1.56, ny - 0.708);
      const inLeftKnob = leftKnobDist < 0.125;
      const inRightKnob = rightKnobDist < 0.125;
      const inKnobCore = leftKnobDist < 0.085 || rightKnobDist < 0.085;

      const inOuterWood =
        nx < 0.085 ||
        nx > 0.915 ||
        ny < 0.135 ||
        ny > 0.895 ||
        isSilhouetteEdge;

      const inDisplay = nx >= 0.125 && nx <= 0.875 && ny >= 0.175 && ny <= 0.502;
      const inUpperBay = nx >= 0.088 && nx <= 0.912 && ny >= 0.138 && ny <= 0.525;
      const inDivider = ny >= 0.522 && ny <= 0.562 && nx >= 0.07 && nx <= 0.93;
      const inSlider = nx >= 0.27 && nx <= 0.73 && ny >= 0.625 && ny <= 0.685;
      const inPlayback = nx >= 0.345 && nx <= 0.655 && ny >= 0.715 && ny <= 0.835;
      const inFeet = ny > 0.905;

      const isGoldish = r > 0.52 && g > 0.34 && r - b > 0.2;
      const isAmberGlow = r > 0.68 && g > 0.28 && b < 0.25;

      let stage = 6;
      let z = 0.42;
      let displayMask = 0;
      let focalMask = 0;
      let weight = 0.25 + edge * 1.9 + luma * 0.85;

      if (inFeet) {
        stage = 0;
        z = 0.18;
        weight *= 1.4;
      } else if (inOuterWood && !isGoldish) {
        stage = 0;
        // Curved front cabinet bevel
        const edgeDist = Math.min(nx, 1 - nx, ny, 1 - ny);
        z = 0.25 + Math.min(1, edgeDist / 0.08) * 0.28;
        weight = isSilhouetteEdge ? 2.4 : 0.48 + edge * 1.4 + luma * 0.45;
      } else if (
        inDivider ||
        (isGoldish && (nx < 0.12 || nx > 0.88 || ny < 0.17 || ny > 0.865))
      ) {
        stage = 1; // Inner golden metallic borders
        z = 0.64;
        focalMask = 0.85;
        weight = 1.1 + edge * 2.2 + luma * 0.9;
      } else if (inDisplay) {
        stage = 2; // Digital display
        z = 0.48 + (isAmberGlow ? 0.06 : 0.0);
        displayMask = 1.0;
        focalMask = isAmberGlow ? 0.9 : 0.25;
        weight = isAmberGlow ? 1.85 + edge * 1.2 : 0.2 + edge * 1.5 + luma * 0.4;
      } else if (inLeftKnob || inRightKnob) {
        const kd = Math.min(leftKnobDist, rightKnobDist);
        if (kd < 0.095) {
          stage = 3; // Left & right circular knobs
          // 3D cylindrical knob relief
          const cap = kd < 0.058 ? 0.94 : 0.72 + (0.095 - kd) * 4.5;
          z = cap;
          focalMask = inKnobCore ? 0.95 : 0.6;
          weight = 1.1 + edge * 2.3 + luma * 0.95;
        } else {
          stage = 6; // Knob tick marks & labels
          z = 0.62;
          focalMask = 0.75;
          weight = 0.8 + edge * 2.0 + luma * 0.9;
        }
      } else if (inUpperBay || inSlider) {
        stage = 4; // Central woven speaker grille & frequency slider
        z = inSlider ? 0.68 : 0.54;
        focalMask = inSlider && isAmberGlow ? 0.9 : 0.3;
        weight = inSlider ? 1.25 + edge * 1.8 : 0.55 + edge * 1.3 + luma * 0.5;
      } else if (inPlayback) {
        stage = 5; // Bottom playback controls (<< || >>)
        z = 0.72 + (isAmberGlow ? 0.06 : 0.0);
        focalMask = isAmberGlow ? 1.0 : 0.65;
        weight = 1.15 + edge * 2.4 + luma * 0.85;
      } else {
        stage = 6; // Fine decorative details & lower panel lines
        z = 0.56;
        weight = 0.3 + edge * 1.6 + luma * 0.45;
      }

      if (weight <= 0.05) continue;

      candidates.push({
        nx,
        ny,
        r,
        g,
        b,
        edge,
        luma,
        weight,
        stage,
        z,
        displayMask,
        focalMask,
      });
      totalWeight += weight;
    }
  }

  if (candidates.length < 100) {
    return buildFallbackRadioPoints(count);
  }

  const cdf = new Float64Array(candidates.length);
  let acc = 0;
  for (let i = 0; i < candidates.length; i++) {
    acc += candidates[i].weight / totalWeight;
    cdf[i] = acc;
  }

  const radioWidth = 6.2;
  const radioHeight = radioWidth * (h / w);
  const points: SampledPoint[] = new Array(count);
  const tmpColor = new THREE.Color();

  // Reserve ~13% of particles for true 3D wooden cabinet side-walls & rear depth frame
  const frontCount = Math.floor(count * 0.87);

  for (let i = 0; i < frontCount; i++) {
    const u = rng();
    let lo = 0;
    let hi = candidates.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (cdf[mid] < u) lo = mid + 1;
      else hi = mid;
    }
    const c = candidates[lo];

    const wx = (c.nx - 0.5) * radioWidth + (rng() - 0.5) * 0.012;
    const wy = (0.5 - c.ny) * radioHeight + (rng() - 0.5) * 0.012;
    const wz = c.z + (rng() - 0.5) * 0.025;

    // Color harmonized with Radio-Jockey palette while preserving image tones
    tmpColor.setRGB(c.r, c.g, c.b);
    if (c.stage === 0) {
      tmpColor.lerp(COLOR_WALNUT, 0.35);
      if (c.luma > 0.35) tmpColor.lerp(COLOR_WOOD_HIGHLIGHT, 0.45);
    } else if (c.stage === 1) {
      tmpColor.lerp(COLOR_GOLD, 0.55);
      if (c.luma > 0.7) tmpColor.lerp(COLOR_BRIGHT, 0.45);
    } else if (c.displayMask > 0.5) {
      if (c.luma > 0.42) tmpColor.lerp(COLOR_AMBER, 0.55);
      else tmpColor.lerp(COLOR_WOOD_HIGHLIGHT, 0.35);
    } else if (c.stage === 3 || c.stage === 5) {
      tmpColor.lerp(c.luma > 0.55 ? COLOR_BRIGHT : COLOR_GOLD, 0.4);
    } else {
      tmpColor.lerp(COLOR_GOLD, 0.25);
    }

    // Clamp brightness up slightly so dark wood remains visible against #090807
    const minLuma = c.stage === 0 ? 0.18 : 0.14;
    const curLuma = 0.299 * tmpColor.r + 0.587 * tmpColor.g + 0.114 * tmpColor.b;
    if (curLuma < minLuma) {
      tmpColor.lerp(COLOR_WOOD_HIGHLIGHT, 0.55);
    }

    points[i] = {
      x: wx,
      y: wy,
      z: wz,
      r: tmpColor.r,
      g: tmpColor.g,
      b: tmpColor.b,
      stage: c.stage,
      order: rng(),
      displayMask: c.displayMask,
      focalMask: c.focalMask,
      size: c.stage === 1 || c.stage === 3 ? 1.05 + rng() * 0.45 : 0.88 + rng() * 0.45,
    };
  }

  // Generate 3D cabinet depth ribs (top arch, left/right side walls, rear frame)
  // by extruding outer silhouette candidates backward into -Z
  const outerCandidates = candidates.filter((c) => c.stage === 0);
  const rimPool = outerCandidates.length > 20 ? outerCandidates : candidates;

  for (let i = frontCount; i < count; i++) {
    const c = rimPool[Math.floor(rng() * rimPool.length)];
    const depthT = rng(); // 0 = front rim, 1 = rear cabinet edge
    const taper = 1.0 - depthT * 0.035;
    const wx = (c.nx - 0.5) * radioWidth * taper + (rng() - 0.5) * 0.015;
    const wy = (0.5 - c.ny) * radioHeight * taper + (rng() - 0.5) * 0.015;
    const wz = 0.24 - depthT * 1.15;

    tmpColor.copy(COLOR_WALNUT).lerp(COLOR_WOOD_HIGHLIGHT, (1 - depthT) * 0.65 + rng() * 0.2);

    points[i] = {
      x: wx,
      y: wy,
      z: wz,
      r: tmpColor.r,
      g: tmpColor.g,
      b: tmpColor.b,
      stage: 0,
      order: rng(),
      displayMask: 0,
      focalMask: depthT > 0.85 ? 0.35 : 0.1,
      size: 0.9 + rng() * 0.4,
    };
  }

  return points;
}

/**
 * Fallback procedural musical contour points used only for the initial <30ms
 * before /images/musical-illustration.jpg finishes decoding.
 */
export function buildFallbackMusicalPoints(count: number): SampledPoint[] {
  const rng = createRng(10101);
  const points: SampledPoint[] = new Array(count);
  const tmp = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const t = i / count;
    let x = 0;
    let y = -0.5;
    let z = 0;
    let focal = 0.2;

    if (t < 0.25) {
      // Connecting horizontal line
      x = (rng() - 0.5) * 7.6;
      y = -0.45 + (rng() - 0.5) * 0.03;
      z = -0.15;
    } else if (t < 0.58) {
      // Central circle & play triangle
      const angle = rng() * Math.PI * 2;
      if (rng() < 0.6) {
        x = Math.cos(angle) * 0.72;
        y = Math.sin(angle) * 0.72 + 0.05;
        z = 0.38;
      } else {
        const edge = Math.floor(rng() * 3);
        const s = rng();
        const verts: [number, number][] = [
          [-0.25, 0.42],
          [-0.25, -0.32],
          [0.4, 0.05],
        ];
        const a = verts[edge];
        const b = verts[(edge + 1) % 3];
        x = a[0] + (b[0] - a[0]) * s;
        y = a[1] + (b[1] - a[1]) * s;
        z = 0.55;
      }
      focal = 1.0;
    } else {
      // Left & right treble clefs + notes
      const side = rng() < 0.5 ? -1 : 1;
      const isClef = rng() < 0.55;
      const theta = rng() * Math.PI * 3.2;
      if (isClef) {
        x = side * 1.65 + Math.sin(theta) * (0.28 - theta * 0.015);
        y = -0.5 + theta * 0.13;
        z = 0.22;
      } else {
        x = side * 2.85 + (rng() - 0.5) * 0.42;
        y = -0.45 + rng() * 0.78;
        z = 0.1;
      }
      focal = 0.45;
    }

    tmp.copy(COLOR_GOLD).lerp(COLOR_AMBER, rng());
    points[i] = {
      x,
      y,
      z,
      r: tmp.r,
      g: tmp.g,
      b: tmp.b,
      stage: 0,
      order: rng(),
      displayMask: 0,
      focalMask: focal,
      size: 0.9 + rng() * 0.4,
    };
  }
  return points;
}

/**
 * Fallback procedural radio silhouette used only before /images/radio.png decodes.
 */
export function buildFallbackRadioPoints(count: number): SampledPoint[] {
  const rng = createRng(20202);
  const points: SampledPoint[] = new Array(count);
  const tmp = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const u = rng();
    const v = rng();
    const wx = (u - 0.5) * 6.0;
    const arch = 1.0 - Math.pow(u * 2 - 1, 2) * 0.12;
    const wy = (0.5 - v) * 3.8 * arch;
    const stage = Math.min(6, Math.floor(rng() * 7));
    tmp.copy(COLOR_WOOD_HIGHLIGHT).lerp(COLOR_GOLD, rng());

    points[i] = {
      x: wx,
      y: wy,
      z: 0.35 + (rng() - 0.5) * 0.4,
      r: tmp.r,
      g: tmp.g,
      b: tmp.b,
      stage,
      order: rng(),
      displayMask: v < 0.5 && Math.abs(u - 0.5) < 0.35 ? 1 : 0,
      focalMask: 0.4,
      size: 0.95,
    };
  }
  return points;
}

/**
 * Pair musical formation points and radio formation points into one shared GPU buffer
 * and compute curved 3D Bezier control points for Scene 2 particle disintegration.
 */
export function buildParticleBuffers(
  musicPoints: SampledPoint[],
  radioPoints: SampledPoint[],
): ParticleAttributeData {
  const count = Math.min(musicPoints.length, radioPoints.length);
  const rng = createRng(994411);

  // Sort both arrays smoothly by spatial sweep (with mild noise) so particles travel
  // along sweeping, coherent ribbons rather than chaotic teleportation.
  const musicIndexed = musicPoints.map((p, idx) => ({
    p,
    key: p.x * 0.85 + p.y * 0.35 + (rng() - 0.5) * 0.9,
    idx,
  }));
  const radioIndexed = radioPoints.map((p, idx) => ({
    p,
    key: p.x * 0.85 + p.y * 0.35 + (rng() - 0.5) * 0.9,
    idx,
  }));

  musicIndexed.sort((a, b) => a.key - b.key);
  radioIndexed.sort((a, b) => a.key - b.key);

  const positions = new Float32Array(count * 3);
  const targets = new Float32Array(count * 3);
  const controls = new Float32Array(count * 3);
  const musicColors = new Float32Array(count * 3);
  const radioColors = new Float32Array(count * 3);
  const meta = new Float32Array(count * 4);
  const seeds = new Float32Array(count);
  const sizes = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const m = musicIndexed[i].p;
    const rad = radioIndexed[i].p;
    const i3 = i * 3;
    const i4 = i * 4;

    positions[i3] = m.x;
    positions[i3 + 1] = m.y;
    positions[i3 + 2] = m.z;

    targets[i3] = rad.x;
    targets[i3 + 1] = rad.y;
    targets[i3 + 2] = rad.z;

    // Curved 3D Bezier control point for Scene 2 disintegration & flight:
    // Swirls radially outward + sends ~45% forward toward camera and ~55% deep backward
    const midX = (m.x + rad.x) * 0.5;
    const midY = (m.y + rad.y) * 0.5;
    const angle = Math.atan2(midY, midX) + (rng() - 0.5) * 1.4;
    const swirl = 1.15 + rng() * 2.1;
    const towardCamera = rng() < 0.45;
    const zArc = towardCamera ? 1.4 + rng() * 2.2 : -(1.3 + rng() * 2.8);

    controls[i3] = midX + Math.cos(angle) * swirl * 0.9;
    controls[i3 + 1] = midY + Math.sin(angle) * swirl * 0.75 + (rng() - 0.45) * 1.1;
    controls[i3 + 2] = (m.z + rad.z) * 0.5 + zArc;

    musicColors[i3] = m.r;
    musicColors[i3 + 1] = m.g;
    musicColors[i3 + 2] = m.b;

    radioColors[i3] = rad.r;
    radioColors[i3 + 1] = rad.g;
    radioColors[i3 + 2] = rad.b;

    meta[i4] = rad.stage;
    meta[i4 + 1] = m.order;
    meta[i4 + 2] = rad.displayMask;
    meta[i4 + 3] = Math.max(m.focalMask, rad.focalMask);

    seeds[i] = rng();
    sizes[i] = (m.size + rad.size) * 0.5;
  }

  return {
    count,
    positions,
    targets,
    controls,
    musicColors,
    radioColors,
    meta,
    seeds,
    sizes,
  };
}
