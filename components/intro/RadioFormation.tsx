"use client";

import * as React from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";

import { smoothstep } from "@/lib/scroll-animation";

const BACKLIGHT_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const BACKLIGHT_FRAG = /* glsl */ `
  uniform float uIntensity;
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    vec2 centered = (vUv - 0.5) * 2.0;
    float r = length(vec2(centered.x * 0.85, centered.y * 1.15));
    float falloff = exp(-r * r * 2.4);
    float pulse = 0.92 + 0.08 * sin(uTime * 2.4);

    vec3 amber = vec3(1.0, 0.616, 0.196);   // #FF9D32
    vec3 highlight = vec3(1.0, 0.82, 0.541); // #FFD18A
    vec3 col = mix(amber, highlight, exp(-r * r * 5.0) * 0.45);

    float alpha = falloff * uIntensity * pulse * 0.34;
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

const EQ_BAR_COUNT = 28;

export interface RadioFormationProps {
  scrollProgressRef: React.MutableRefObject<number>;
  reducedMotion?: boolean;
}

export function RadioFormation({
  scrollProgressRef,
  reducedMotion = false,
}: RadioFormationProps) {
  const eqRef = React.useRef<THREE.InstancedMesh>(null);
  const screenGlowMatRef = React.useRef<THREE.ShaderMaterial>(null);
  const floorGlowMatRef = React.useRef<THREE.ShaderMaterial>(null);
  const eqMatRef = React.useRef<THREE.MeshBasicMaterial>(null);
  const dummy = React.useMemo(() => new THREE.Object3D(), []);

  // Soft radial amber screen glow shader config
  const glowShaderConfig = React.useMemo(
    () => ({
      vertexShader: BACKLIGHT_VERT,
      fragmentShader: BACKLIGHT_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uIntensity: { value: 0 },
        uTime: { value: 0 },
      },
    }),
    [],
  );

  const eqGeo = React.useMemo(() => new THREE.BoxGeometry(0.068, 1, 0.03), []);
  const glowPlaneGeo = React.useMemo(() => new THREE.PlaneGeometry(5.2, 2.0), []);

  React.useEffect(() => {
    const sMat = screenGlowMatRef.current;
    const fMat = floorGlowMatRef.current;
    const eMat = eqMatRef.current;
    return () => {
      sMat?.dispose();
      fMat?.dispose();
      eMat?.dispose();
      eqGeo.dispose();
      glowPlaneGeo.dispose();
    };
  }, [eqGeo, glowPlaneGeo]);

  useFrame((state) => {
    const p = scrollProgressRef.current;
    const t = reducedMotion ? 0 : state.clock.elapsedTime;

    // Digital display illuminates smoothly across 86% -> 98%
    const glow = smoothstep(0.86, 0.98, p);
    if (screenGlowMatRef.current) {
      screenGlowMatRef.current.uniforms.uIntensity.value = glow;
      screenGlowMatRef.current.uniforms.uTime.value = t;
    }
    if (floorGlowMatRef.current) {
      floorGlowMatRef.current.uniforms.uIntensity.value = glow;
      floorGlowMatRef.current.uniforms.uTime.value = t;
    }

    const eqMesh = eqRef.current;
    const eqMat = eqMatRef.current;
    if (!eqMesh || !eqMat) return;

    eqMat.opacity = glow * 0.78;
    eqMesh.visible = glow > 0.01;
    if (!eqMesh.visible) return;

    // Equalizer sits inside the lower-right/center of the radio's digital display
    const startX = -0.82;
    const endX = 1.98;
    const baseY = 0.09;

    for (let i = 0; i < EQ_BAR_COUNT; i++) {
      const ratio = i / (EQ_BAR_COUNT - 1);
      const x = startX + ratio * (endX - startX);

      // Symmetrical musical spectrum envelope + live harmonic bounce
      const envelope = 0.45 + 0.55 * Math.sin(ratio * Math.PI);
      const wave1 = 0.5 + 0.5 * Math.sin(t * 4.2 + i * 0.55);
      const wave2 = 0.5 + 0.5 * Math.cos(t * 6.5 - i * 0.9);
      const height = (0.08 + (0.28 * wave1 + 0.16 * wave2) * envelope) * glow;

      dummy.position.set(x, baseY + height * 0.5, 0.54);
      dummy.scale.set(1, Math.max(0.001, height), 1);
      dummy.updateMatrix();
      eqMesh.setMatrixAt(i, dummy.matrix);
    }
    eqMesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      {/* Amber digital display backlight */}
      <mesh position={[0, 0.64, 0.43]} geometry={glowPlaneGeo}>
        <shaderMaterial ref={screenGlowMatRef} args={[glowShaderConfig]} />
      </mesh>
      {/* Warm under-cabinet ambient glow */}
      <mesh
        position={[0, -2.05, 0.0]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[1.25, 0.75, 1]}
        geometry={glowPlaneGeo}
      >
        <shaderMaterial ref={floorGlowMatRef} args={[glowShaderConfig]} />
      </mesh>
      {/* 3D Animated Audio Equalizer inside digital display */}
      <instancedMesh
        ref={eqRef}
        args={[eqGeo, undefined, EQ_BAR_COUNT]}
        frustumCulled={false}
      >
        <meshBasicMaterial
          ref={eqMatRef}
          color="#FF9D32"
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </instancedMesh>
    </group>
  );
}
