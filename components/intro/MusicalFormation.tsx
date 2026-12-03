"use client";

import * as React from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";

import {
  buildFallbackMusicalPoints,
  buildFallbackRadioPoints,
  buildParticleBuffers,
  getAdaptiveParticleCount,
  getDeviceTier,
  loadHtmlImage,
  MUSICAL_IMAGE_SRC,
  RADIO_IMAGE_SRC,
  sampleMusicalFromImage,
  sampleRadioFromImage,
  type ParticleAttributeData,
} from "@/lib/particle-utils";

const VERTEX_SHADER = /* glsl */ `
  attribute vec3 aTarget;
  attribute vec3 aControl;
  attribute vec3 aMusicColor;
  attribute vec3 aRadioColor;
  attribute vec4 aMeta; // x: stage(0..6), y: dissolveOrder(0..1), z: displayMask, w: focalMask
  attribute float aSeed;
  attribute float aSize;

  uniform float uProgress;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uBasePointSize;
  uniform float uIsMobile;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vDepthBlur;
  varying float vGlow;

  float easeInOutCubic(float t) {
    return t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) * 0.5;
  }

  void main() {
    float p = clamp(uProgress, 0.0, 1.0);

    // 1. Musical formation gentle idle (active in Scene 1, fades smoothly as dissolve begins)
    float idleFade = 1.0 - smoothstep(0.16, 0.34, p);
    float phase = aSeed * 6.2831853;
    vec3 musicPos = position;
    musicPos.x += sin(uTime * 0.75 + phase + position.y * 1.3) * 0.028 * idleFade;
    musicPos.y += cos(uTime * 0.9 + phase + position.x * 0.65) * 0.042 * idleFade;
    musicPos.z += sin(uTime * 0.6 + phase * 1.4) * 0.055 * idleFade;

    // Gentle breathing rotation on the musical sculpture
    float swayAngle = sin(uTime * 0.35) * 0.045 * idleFade;
    float cs = cos(swayAngle);
    float sn = sin(swayAngle);
    musicPos.xz = mat2(cs, -sn, sn, cs) * musicPos.xz;

    // 2. Staggered departure (Scene 2: 0.20..0.40) and staged radio assembly (Scene 3: 0.65..0.90)
    // Order: 0=outer wood, 1=gold borders, 2=display, 3=knobs, 4=speaker, 5=playback, 6=details
    float tStart = 0.18 + aMeta.y * 0.14;
    float stageNorm = aMeta.x / 6.0;
    float tEnd = 0.72 + stageNorm * 0.17 + (aSeed - 0.5) * 0.024;
    float rawMorph = clamp((p - tStart) / max(0.05, tEnd - tStart), 0.0, 1.0);
    float em = easeInOutCubic(rawMorph);

    // Quadratic Bezier curved path through 3D space
    vec3 p01 = mix(musicPos, aControl, em);
    vec3 p12 = mix(aControl, aTarget, em);
    vec3 pos = mix(p01, p12, em);

    // Harmonic energy ribbon swirl during mid-flight (peaks around 40-65%)
    float flightArc = sin(em * 3.14159265);
    float swirlFreq = mix(2.2, 1.4, uIsMobile);
    pos.x += sin(uTime * 1.1 + phase + pos.y * swirlFreq) * 0.22 * flightArc;
    pos.y += cos(uTime * 0.95 + phase + pos.x * 1.4) * 0.18 * flightArc;
    pos.z += sin(uTime * 0.8 + phase * 2.0) * 0.28 * flightArc;

    // Subtle micro-shimmer once radio is assembled (Scene 4)
    float settleWeight = smoothstep(0.86, 0.98, p);
    float eqPulse = 0.0;
    if (aMeta.z > 0.5) {
      eqPulse = (0.5 + 0.5 * sin(uTime * 5.2 + aTarget.x * 4.5 + phase)) * settleWeight;
    }

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    // 3. Color & brightness progression
    float colorMix = smoothstep(0.35, 0.84, em);
    vec3 baseCol = mix(aMusicColor, aRadioColor, colorMix);

    // Warm energy flare during Scene 2 flight
    vec3 amberEnergy = vec3(1.0, 0.616, 0.196); // #FF9D32
    vec3 brightGold = vec3(1.0, 0.82, 0.541);   // #FFD18A
    baseCol = mix(baseCol, amberEnergy, flightArc * 0.35);

    // Scene 1 focal twinkle & Scene 4 digital display illumination
    float twinkle = 0.88 + 0.22 * sin(uTime * 1.8 + phase * 3.0);
    float displayGlow = aMeta.z * settleWeight * (0.42 + 0.55 * eqPulse);
    baseCol = mix(baseCol, brightGold, displayGlow * 0.65);

    float radioDensityBoost = 1.0 + 0.22 * settleWeight;
    vColor = baseCol * twinkle * (1.0 + displayGlow * 0.55);

    // Depth-of-field softening for particles sweeping close to or far from focal plane
    float distFromFocus = abs(-mvPosition.z - 6.8);
    vDepthBlur = clamp(distFromFocus / 4.2, 0.0, 1.0) * (1.0 - settleWeight * 0.65);
    vGlow = clamp(aMeta.w * 0.5 + flightArc * 0.4 + displayGlow, 0.0, 1.0);

    // Point size attenuation
    float sizeMod = mix(1.0, 1.18, flightArc) * mix(1.0, 1.12, radioDensityBoost - 1.0);
    sizeMod *= (1.0 + aMeta.w * 0.18);
    float perspectiveSize = (7.4 / max(1.6, -mvPosition.z));
    gl_PointSize = clamp(
      uBasePointSize * aSize * sizeMod * perspectiveSize * uPixelRatio,
      1.35,
      36.0
    );

    // Slightly softer alpha when densely settled on radio so wood & gold stay crisp
    vAlpha = mix(0.84, 0.72, colorMix) + aMeta.w * 0.12 + displayGlow * 0.18;
    vAlpha *= (1.0 - vDepthBlur * 0.28);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vDepthBlur;
  varying float vGlow;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv) * 2.0;
    if (d > 1.0) discard;

    // Crisp luminous core + soft amber halo (softens slightly with depth blur)
    float coreSharpness = mix(5.4, 2.2, vDepthBlur);
    float core = exp(-d * d * coreSharpness);
    float halo = exp(-d * d * 1.55) * (0.36 + 0.22 * vGlow);
    float intensity = core + halo;

    float alpha = clamp(intensity * vAlpha, 0.0, 1.0);
    if (alpha < 0.01) discard;

    gl_FragColor = vec4(vColor * (0.9 + 0.35 * core), alpha);
  }
`;

export interface MusicalFormationProps {
  scrollProgressRef: React.MutableRefObject<number>;
  reducedMotion?: boolean;
}

export function MusicalFormation({
  scrollProgressRef,
  reducedMotion = false,
}: MusicalFormationProps) {
  const { size, gl } = useThree();
  const pointsRef = React.useRef<THREE.Points>(null);
  const materialRef = React.useRef<THREE.ShaderMaterial>(null);

  const tier = getDeviceTier(size.width);
  const particleCount = React.useMemo(
    () => getAdaptiveParticleCount(tier, reducedMotion),
    [tier, reducedMotion],
  );

  // Pre-allocate reusable BufferGeometry with fallback contour immediately so frame 1 is never empty
  const geometry = React.useMemo(() => {
    const geom = new THREE.BufferGeometry();
    const initial = buildParticleBuffers(
      buildFallbackMusicalPoints(particleCount),
      buildFallbackRadioPoints(particleCount),
    );
    geom.setAttribute("position", new THREE.BufferAttribute(initial.positions, 3));
    geom.setAttribute("aTarget", new THREE.BufferAttribute(initial.targets, 3));
    geom.setAttribute("aControl", new THREE.BufferAttribute(initial.controls, 3));
    geom.setAttribute("aMusicColor", new THREE.BufferAttribute(initial.musicColors, 3));
    geom.setAttribute("aRadioColor", new THREE.BufferAttribute(initial.radioColors, 3));
    geom.setAttribute("aMeta", new THREE.BufferAttribute(initial.meta, 4));
    geom.setAttribute("aSeed", new THREE.BufferAttribute(initial.seeds, 1));
    geom.setAttribute("aSize", new THREE.BufferAttribute(initial.sizes, 1));
    geom.computeBoundingSphere();
    return geom;
  }, [particleCount]);

  // Sample actual reference images (/images/musical-illustration.jpg & /images/radio.png)
  // and update existing GPU buffers in-place without recreating geometry.
  React.useEffect(() => {
    let cancelled = false;

    async function hydrateFromReferenceImages() {
      try {
        const [musicImg, radioImg] = await Promise.all([
          loadHtmlImage(MUSICAL_IMAGE_SRC),
          loadHtmlImage(RADIO_IMAGE_SRC),
        ]);
        if (cancelled) return;

        const musicPts = sampleMusicalFromImage(musicImg, particleCount);
        const radioPts = sampleRadioFromImage(radioImg, particleCount);
        const data: ParticleAttributeData = buildParticleBuffers(musicPts, radioPts);
        if (cancelled) return;

        const geom = pointsRef.current?.geometry;
        if (!geom) return;

        const updateAttr = (name: string, src: Float32Array) => {
          const attr = geom.getAttribute(name) as THREE.BufferAttribute | undefined;
          if (!attr) return;
          const dst = attr.array as Float32Array;
          dst.set(src);
          attr.needsUpdate = true;
        };

        updateAttr("position", data.positions);
        updateAttr("aTarget", data.targets);
        updateAttr("aControl", data.controls);
        updateAttr("aMusicColor", data.musicColors);
        updateAttr("aRadioColor", data.radioColors);
        updateAttr("aMeta", data.meta);
        updateAttr("aSeed", data.seeds);
        updateAttr("aSize", data.sizes);
        geom.computeBoundingSphere();
      } catch {
        // Fallback procedural contours remain active if image decode fails
      }
    }

    hydrateFromReferenceImages();

    return () => {
      cancelled = true;
    };
  }, [geometry, particleCount]);

  const shaderConfig = React.useMemo(
    () => ({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uProgress: { value: 0 },
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(gl.getPixelRatio(), 2) },
        uBasePointSize: { value: tier === "mobile" ? 4.4 : tier === "tablet" ? 3.8 : 3.4 },
        uIsMobile: { value: tier === "mobile" ? 1.0 : 0.0 },
      },
    }),
    [gl, tier],
  );

  // Clean up GPU geometry & material on unmount / count change
  React.useEffect(() => {
    const mat = materialRef.current;
    return () => {
      geometry.dispose();
      mat?.dispose();
    };
  }, [geometry]);

  useFrame((state) => {
    const mat = materialRef.current;
    if (!mat) return;
    mat.uniforms.uProgress.value = scrollProgressRef.current;
    mat.uniforms.uTime.value = reducedMotion ? 0 : state.clock.elapsedTime;
    mat.uniforms.uPixelRatio.value = Math.min(state.gl.getPixelRatio(), 2);
  });

  return (
    <points ref={pointsRef} geometry={geometry} frustumCulled={false}>
      <shaderMaterial ref={materialRef} args={[shaderConfig]} />
    </points>
  );
}
