"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Text, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import type { TokenCube } from "@/lib/types";

interface Props {
  cube: TokenCube;
  position: [number, number, number];
  showProb?: boolean;
  showLogit?: boolean;
  scaleMul?: number;
}

/** Physical token cube with glow intensity from score/probability. */
export function TokenCubeMesh({
  cube,
  position,
  showProb,
  showLogit,
  scaleMul = 1,
}: Props) {
  const group = useRef<THREE.Group>(null);
  const mat = useRef<THREE.MeshStandardMaterial>(null);

  const height = 0.4 + cube.intensity * 1.4;
  const glow = 0.2 + cube.intensity * 2.5;
  const opacity = cube.alive ? 1 : 0.12;

  useFrame((state) => {
    if (!group.current) return;
    const t = state.clock.elapsedTime;
    group.current.position.y =
      position[1] + Math.sin(t * 2 + position[0]) * 0.05;
    if (cube.selected) {
      group.current.rotation.y = t * 1.5;
    }
    if (mat.current) {
      mat.current.emissiveIntensity = glow + (cube.selected ? Math.sin(t * 6) * 0.5 : 0);
    }
  });

  const label = showProb
    ? `${cube.text}\n${(cube.probability * 100).toFixed(0)}%`
    : showLogit
      ? `${cube.text}\n${cube.logit.toFixed(1)}`
      : cube.text;

  return (
    <group ref={group} position={position} scale={scaleMul}>
      <RoundedBox args={[1.1, height, 1.1]} radius={0.08} smoothness={4} position={[0, height / 2, 0]}>
        <meshStandardMaterial
          ref={mat}
          color={cube.color}
          emissive={cube.color}
          emissiveIntensity={glow}
          transparent
          opacity={opacity}
          metalness={0.4}
          roughness={0.25}
        />
      </RoundedBox>
      {cube.cached && (
        <mesh position={[0, height + 0.25, 0]}>
          <boxGeometry args={[0.7, 0.18, 0.05]} />
          <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={1.5} />
        </mesh>
      )}
      <Text
        position={[0, height + 0.45, 0.56]}
        fontSize={0.18}
        color="#e2e8f0"
        anchorX="center"
        anchorY="middle"
        maxWidth={1.4}
        textAlign="center"
        outlineWidth={0.01}
        outlineColor="#020617"
      >
        {label}
      </Text>
      {cube.selected && (
        <pointLight position={[0, height, 0]} intensity={2} color={cube.color} distance={4} />
      )}
    </group>
  );
}
