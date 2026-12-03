"use client";

import * as React from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";

const TRANSITION_VERT = /* glsl */ `
  attribute float aPhase;
  attribute float aSize;

  uniform float uTime;
  uniform float uProgress;
  uniform float uPixelRatio;

  varying float vAlpha;
  varying float vWarmth;

  void main() {
    float p = clamp(uProgress, 0.0, 1.0);
    // Swells subtly during Scene 2 particle disintegration & flight (0.20..0.72)
    float energy = sin(clamp((p - 0.14) / 0.68, 0.0, 1.0) * 3.14159265);

    vec3 pos = position;
    pos.x += sin(uTime * 0.35 + aPhase * 6.28) * (0.28 + energy * 0.55);
    pos.y += cos(uTime * 0.42 + aPhase * 4.7) * (0.22 + energy * 0.45);
    pos.z += sin(uTime * 0.28 + aPhase * 5.1) * (0.35 + energy * 0.75);

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float distScale = 6.5 / max(1.8, -mvPos.z);
    gl_PointSize = clamp(aSize * (1.0 + energy * 0.5) * distScale * uPixelRatio, 1.5, 22.0);

    vAlpha = (0.14 + energy * 0.38) * (0.65 + 0.35 * sin(uTime * 1.4 + aPhase * 12.0));
    vWarmth = fract(aPhase * 1.73);
  }
`;

const TRANSITION_FRAG = /* glsl */ `
  varying float vAlpha;
  varying float vWarmth;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv) * 2.0;
    if (d > 1.0) discard;

    float glow = exp(-d * d * 2.6);
    vec3 gold = vec3(0.839, 0.643, 0.361);   // #D6A45C
    vec3 amber = vec3(1.0, 0.616, 0.196);    // #FF9D32
    vec3 bright = vec3(1.0, 0.82, 0.541);    // #FFD18A

    vec3 col = mix(gold, mix(amber, bright, vWarmth), 0.55);
    gl_FragColor = vec4(col, glow * vAlpha);
  }
`;

export interface ParticleTransitionProps {
  scrollProgressRef: React.MutableRefObject<number>;
  reducedMotion?: boolean;
}

export function ParticleTransition({
  scrollProgressRef,
  reducedMotion = false,
}: ParticleTransitionProps) {
  const { size, gl } = useThree();
  const materialRef = React.useRef<THREE.ShaderMaterial>(null);
  const isMobile = size.width < 640;
  const count = reducedMotion ? 120 : isMobile ? 220 : 480;

  const geometry = React.useMemo(() => {
    const geom = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    const sizes = new Float32Array(count);

    // Deterministic LCG
    let seed = 424242;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (rand() - 0.5) * 14.0;
      positions[i * 3 + 1] = (rand() - 0.5) * 7.5;
      positions[i * 3 + 2] = (rand() - 0.5) * 8.5 - 0.5;
      phases[i] = rand();
      sizes[i] = 2.0 + rand() * 3.2;
    }

    geom.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geom.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
    geom.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    return geom;
  }, [count]);

  const shaderConfig = React.useMemo(
    () => ({
      vertexShader: TRANSITION_VERT,
      fragmentShader: TRANSITION_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uPixelRatio: { value: Math.min(gl.getPixelRatio(), 2) },
      },
    }),
    [gl],
  );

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
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial ref={materialRef} args={[shaderConfig]} />
    </points>
  );
}
