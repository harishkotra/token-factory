"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface Props {
  fromX: number;
  toX: number;
  z?: number;
  y?: number;
  speed?: number;
}

/** Animated conveyor belt between rooms. */
export function Conveyor({ fromX, toX, z = 0, y = 0.2, speed = 1 }: Props) {
  const belt = useRef<THREE.Mesh>(null);
  const length = toX - fromX;
  const mid = (fromX + toX) / 2;

  useFrame((state) => {
    if (!belt.current) return;
    const mat = belt.current.material as THREE.MeshStandardMaterial;
    if (mat.map) {
      mat.map.offset.x = -state.clock.elapsedTime * 0.3 * speed;
    }
  });

  return (
    <group>
      <mesh ref={belt} position={[mid, y, z]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[length, 1.2]} />
        <meshStandardMaterial
          color="#334155"
          metalness={0.6}
          roughness={0.4}
          emissive="#0ea5e9"
          emissiveIntensity={0.08}
        />
      </mesh>
      {/* Rails */}
      <mesh position={[mid, y + 0.08, z - 0.65]}>
        <boxGeometry args={[length, 0.08, 0.08]} />
        <meshStandardMaterial color="#64748b" metalness={0.8} />
      </mesh>
      <mesh position={[mid, y + 0.08, z + 0.65]}>
        <boxGeometry args={[length, 0.08, 0.08]} />
        <meshStandardMaterial color="#64748b" metalness={0.8} />
      </mesh>
    </group>
  );
}
