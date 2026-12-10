"use client";

import * as React from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";

import { MusicalFormation } from "@/components/intro/MusicalFormation";
import { ParticleTransition } from "@/components/intro/ParticleTransition";
import { RadioFormation } from "@/components/intro/RadioFormation";
import { computeCinematicCameraPose } from "@/lib/scroll-animation";

interface SceneRigProps {
  scrollProgressRef: React.MutableRefObject<number>;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  reducedMotion: boolean;
}

function SceneRig({
  scrollProgressRef,
  pointerRef,
  reducedMotion,
}: SceneRigProps) {
  const { camera, size } = useThree();
  const lookTarget = React.useRef(new THREE.Vector3(0, 0, 0));
  const desiredPos = React.useRef(new THREE.Vector3(0, 0, 7.6));
  const desiredLook = React.useRef(new THREE.Vector3(0, 0, 0));

  useFrame((_, delta) => {
    const aspect = size.width / Math.max(1, size.height);
    const pose = computeCinematicCameraPose(
      scrollProgressRef.current,
      aspect,
      reducedMotion ? 0 : pointerRef.current.x,
      reducedMotion ? 0 : pointerRef.current.y,
    );

    desiredPos.current.set(pose.x, pose.y, pose.z);
    desiredLook.current.set(pose.lookX, pose.lookY, pose.lookZ);

    const damp = 1 - Math.exp(-6.5 * Math.min(delta, 0.05));
    camera.position.lerp(desiredPos.current, damp);
    lookTarget.current.lerp(desiredLook.current, damp);
    camera.lookAt(lookTarget.current);
  });

  return (
    <>
      <color attach="background" args={["#090807"]} />
      <fogExp2 attach="fog" args={["#090807", 0.032]} />

      <ambientLight intensity={0.45} color="#D6A45C" />
      <pointLight position={[0, 1.5, 4]} intensity={1.8} color="#FF9D32" distance={14} />
      <pointLight position={[-3, -1, 3]} intensity={0.75} color="#A56B36" distance={12} />

      <ParticleTransition
        scrollProgressRef={scrollProgressRef}
        reducedMotion={reducedMotion}
      />
      <MusicalFormation
        scrollProgressRef={scrollProgressRef}
        reducedMotion={reducedMotion}
      />
      <RadioFormation
        scrollProgressRef={scrollProgressRef}
        reducedMotion={reducedMotion}
      />
    </>
  );
}

export interface ParticleSceneProps {
  scrollProgressRef: React.MutableRefObject<number>;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  reducedMotion?: boolean;
}

export function ParticleScene({
  scrollProgressRef,
  pointerRef,
  reducedMotion = false,
}: ParticleSceneProps) {
  const [webglReady, setWebglReady] = React.useState(true);

  if (!webglReady) {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-ink">
        <div className="h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(255,157,50,0.22),transparent_70%)] blur-2xl" />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0, 0, 7.6], fov: 42, near: 0.1, far: 60 }}
        gl={{
          antialias: true,
          alpha: false,
          powerPreference: "high-performance",
        }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener(
            "webglcontextlost",
            (e) => {
              e.preventDefault();
              setWebglReady(false);
            },
            false,
          );
        }}
      >
        <SceneRig
          scrollProgressRef={scrollProgressRef}
          pointerRef={pointerRef}
          reducedMotion={reducedMotion}
        />
      </Canvas>
    </div>
  );
}
