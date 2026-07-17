"use client";

import { Text } from "@react-three/drei";
import type { ReactNode } from "react";

interface Props {
  x: number;
  title: string;
  accent?: string;
  width?: number;
  depth?: number;
  /** Dim inactive rooms so the active bay pops */
  active?: boolean;
  children?: ReactNode;
}

/** Floor + rails for a factory room. Title is subtle floor plaque — HUD owns the big label. */
export function RoomShell({
  x,
  title,
  accent = "#22d3ee",
  width = 12,
  depth = 10,
  active = true,
  children,
}: Props) {
  const dim = active ? 1 : 0.35;
  const floorEmissive = active ? 0.08 : 0.02;
  const railEmissive = active ? 0.55 : 0.12;

  return (
    <group position={[x, 0, 0]}>
      {/* Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[width, depth]} />
        <meshStandardMaterial
          color="#0b1220"
          metalness={0.75}
          roughness={0.3}
          emissive={accent}
          emissiveIntensity={floorEmissive}
          transparent
          opacity={0.95 * dim + 0.05}
        />
      </mesh>
      {active && (
        <gridHelper
          args={[width, 12, accent, "#1e293b"]}
          position={[0, 0.015, 0]}
        />
      )}
      {/* Back rim light strip */}
      <mesh position={[0, 0.08, -depth / 2 + 0.15]}>
        <boxGeometry args={[width * 0.92, 0.12, 0.12]} />
        <meshStandardMaterial
          color={accent}
          emissive={accent}
          emissiveIntensity={railEmissive}
          transparent
          opacity={dim}
        />
      </mesh>
      <mesh position={[0, 0.08, depth / 2 - 0.15]}>
        <boxGeometry args={[width * 0.92, 0.08, 0.08]} />
        <meshStandardMaterial
          color={accent}
          emissive={accent}
          emissiveIntensity={railEmissive * 0.5}
          transparent
          opacity={dim * 0.8}
        />
      </mesh>
      {/* Small floor plaque — not competing with HUD */}
      <Text
        position={[0, 0.12, depth / 2 - 0.9]}
        rotation={[-Math.PI / 2, 0, 0]}
        fontSize={0.28}
        color={accent}
        anchorX="center"
        anchorY="middle"
        fillOpacity={active ? 0.9 : 0.35}
        outlineWidth={0.01}
        outlineColor="#020617"
      >
        {title}
      </Text>
      <group visible={true}>
        {/* Soft dim for inactive content */}
        <group scale={active ? 1 : 0.98}>
          {children}
        </group>
      </group>
      {active && (
        <pointLight
          position={[0, 4, 2]}
          intensity={1.4}
          color={accent}
          distance={14}
          decay={2}
        />
      )}
    </group>
  );
}
