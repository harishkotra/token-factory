"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Text, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { roomIndex, roomX } from "@/lib/rooms";
import { getIdleDemoCandidates } from "@/lib/llm-simulator";
import { useFactoryStore } from "@/store/factory-store";
import type { RoomId, TokenCube } from "@/lib/types";
import { RoomShell } from "../RoomShell";
import { TokenCubeMesh } from "../TokenCubeMesh";

/** Only mount detailed content for active room ± neighbors — cuts flicker/cost. */
function roomVisible(active: RoomId, id: RoomId): boolean {
  const a = roomIndex(active);
  const b = roomIndex(id);
  return Math.abs(a - b) <= 1;
}

function Gear({ position, speed = 1 }: { position: [number, number, number]; speed?: number }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.z += dt * speed;
  });
  return (
    <mesh ref={ref} position={position}>
      <torusGeometry args={[0.55, 0.12, 8, 16]} />
      <meshStandardMaterial
        color="#94a3b8"
        metalness={0.9}
        roughness={0.2}
        emissive="#38bdf8"
        emissiveIntensity={0.35}
      />
    </mesh>
  );
}

function AttentionBeams() {
  const group = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!group.current) return;
    group.current.children.forEach((child, i) => {
      const m = child as THREE.Mesh;
      m.scale.y = 1 + Math.sin(state.clock.elapsedTime * 3 + i) * 0.35;
    });
  });
  return (
    <group ref={group} position={[0, 1.6, 0]}>
      {Array.from({ length: 6 }).map((_, i) => (
        <mesh
          key={i}
          position={[(i - 2.5) * 0.75, 0, -0.8 + (i % 3) * 0.4]}
          rotation={[0, 0, (i - 2.5) * 0.12]}
        >
          <boxGeometry args={[0.07, 2.4, 0.07]} />
          <meshStandardMaterial
            color="#a78bfa"
            emissive="#a78bfa"
            emissiveIntensity={1.4}
            transparent
            opacity={0.75}
          />
        </mesh>
      ))}
    </group>
  );
}

function Thermostat({ temp }: { temp: number }) {
  const h = Math.min(2.8, 0.35 + temp * 0.5);
  return (
    <group position={[3.2, 0, -2.2]}>
      <mesh position={[0, 1.4, 0]}>
        <cylinderGeometry args={[0.42, 0.42, 2.8, 20]} />
        <meshStandardMaterial color="#1e293b" metalness={0.75} />
      </mesh>
      <mesh position={[0, h / 2 + 0.15, 0]}>
        <cylinderGeometry args={[0.24, 0.24, h, 16]} />
        <meshStandardMaterial
          color={temp < 0.5 ? "#38bdf8" : temp < 1.5 ? "#fbbf24" : "#f43f5e"}
          emissive={temp < 0.5 ? "#38bdf8" : temp < 1.5 ? "#fbbf24" : "#f43f5e"}
          emissiveIntensity={1.6}
        />
      </mesh>
      <Text position={[0, 3.1, 0]} fontSize={0.22} color="#e2e8f0" anchorX="center">
        {`T=${temp.toFixed(2)}`}
      </Text>
    </group>
  );
}

function LaserGate({ active }: { active: boolean }) {
  return (
    <group>
      <mesh position={[-3.2, 1.4, 0]}>
        <boxGeometry args={[0.28, 2.8, 0.28]} />
        <meshStandardMaterial color="#475569" metalness={0.85} />
      </mesh>
      <mesh position={[3.2, 1.4, 0]}>
        <boxGeometry args={[0.28, 2.8, 0.28]} />
        <meshStandardMaterial color="#475569" metalness={0.85} />
      </mesh>
      <mesh position={[0, 1.1, 0]}>
        <boxGeometry args={[5.8, 0.06, 0.06]} />
        <meshStandardMaterial
          color="#f43f5e"
          emissive="#f43f5e"
          emissiveIntensity={active ? 3.5 : 0.6}
          transparent
          opacity={active ? 1 : 0.35}
        />
      </mesh>
      <mesh position={[0, 0.04, 2.4]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.4, 24]} />
        <meshStandardMaterial color="#7c2d12" emissive="#ea580c" emissiveIntensity={1} />
      </mesh>
    </group>
  );
}

function ProbabilityBucket({ fill }: { fill: number }) {
  const f = Math.max(0.08, fill || 0.45);
  return (
    <group position={[3.4, 0, -2]}>
      <mesh position={[0, 1, 0]}>
        <cylinderGeometry args={[0.95, 0.95, 2, 24, 1, true]} />
        <meshStandardMaterial color="#334155" transparent opacity={0.4} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, f, 0]}>
        <cylinderGeometry args={[0.88, 0.88, f * 2, 24]} />
        <meshStandardMaterial
          color="#22d3ee"
          emissive="#22d3ee"
          emissiveIntensity={1.5}
          transparent
          opacity={0.8}
        />
      </mesh>
      <Text position={[0, 2.3, 0]} fontSize={0.2} color="#67e8f9" anchorX="center">
        {`Bucket ${(f * 100).toFixed(0)}%`}
      </Text>
    </group>
  );
}

function LotteryClaw({ active }: { active: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!ref.current) return;
    ref.current.position.x = Math.sin(state.clock.elapsedTime * (active ? 4 : 1.2)) * 1.4;
    ref.current.position.y = active
      ? 2.1 + Math.sin(state.clock.elapsedTime * 6) * 0.15
      : 2.5;
  });
  return (
    <group ref={ref} position={[0, 2.5, 0]}>
      <mesh>
        <boxGeometry args={[0.12, 1.1, 0.12]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.9} />
      </mesh>
      <mesh position={[0, -0.65, 0]}>
        <coneGeometry args={[0.32, 0.45, 4]} />
        <meshStandardMaterial color="#f472b6" emissive="#f472b6" emissiveIntensity={1.2} />
      </mesh>
    </group>
  );
}

function MemoryCrystals3D() {
  const memories = useFactoryStore((s) => s.memories);
  const retrieved = useFactoryStore((s) => s.retrievedMemories);
  const retrievedIds = useMemo(() => new Set(retrieved.map((m) => m.id)), [retrieved]);
  const list =
    memories.length > 0
      ? memories.slice(0, 12)
      : [
          { id: "p1", summary: "Seed: Phaser…", content: "", timestamp: "", importance: 0.9, type: "semantic" as const },
          { id: "p2", summary: "Seed: Tokens…", content: "", timestamp: "", importance: 0.85, type: "semantic" as const },
          { id: "p3", summary: "Seed: Temperature…", content: "", timestamp: "", importance: 0.8, type: "semantic" as const },
          { id: "p4", summary: "Seed: KV Cache…", content: "", timestamp: "", importance: 0.8, type: "semantic" as const },
        ];

  return (
    <group>
      {list.map((m, i) => {
        const col = i % 4;
        const row = Math.floor(i / 4);
        const glow = retrievedIds.has(m.id);
        return (
          <group key={m.id} position={[(col - 1.5) * 1.7, 1.15 + row * 1.35, 0]}>
            <mesh>
              <octahedronGeometry args={[0.42, 0]} />
              <meshStandardMaterial
                color={glow ? "#fbbf24" : "#a78bfa"}
                emissive={glow ? "#fbbf24" : "#a78bfa"}
                emissiveIntensity={glow ? 2.8 : 1.0}
                metalness={0.55}
                roughness={0.12}
                transparent
                opacity={0.92}
              />
            </mesh>
            <Text
              position={[0, -0.7, 0]}
              fontSize={0.11}
              color="#e2e8f0"
              maxWidth={1.4}
              textAlign="center"
              anchorX="center"
            >
              {m.summary.slice(0, 26)}
            </Text>
          </group>
        );
      })}
    </group>
  );
}

function SpeculativeFactories() {
  const draft = useFactoryStore((s) => s.speculativeDraft);
  const mask = useFactoryStore((s) => s.speculativeMask);
  const preview = draft.length ? draft : ["the", "next", "token"];
  const previewMask = draft.length ? mask : [true, true, false];

  return (
    <group>
      <RoundedBox args={[3.6, 2.2, 2.4]} radius={0.08} position={[-2.8, 1.4, -0.5]}>
        <meshStandardMaterial color="#0f172a" emissive="#22d3ee" emissiveIntensity={0.2} />
      </RoundedBox>
      <Text position={[-2.8, 2.85, 0.8]} fontSize={0.18} color="#22d3ee" anchorX="center">
        Small Draft
      </Text>
      <RoundedBox args={[3.6, 2.8, 2.4]} radius={0.08} position={[2.8, 1.6, -0.5]}>
        <meshStandardMaterial color="#0f172a" emissive="#a78bfa" emissiveIntensity={0.25} />
      </RoundedBox>
      <Text position={[2.8, 3.3, 0.8]} fontSize={0.18} color="#a78bfa" anchorX="center">
        Large Verify
      </Text>
      {preview.map((t, i) => (
        <group key={i} position={[-1.2 + i * 1.2, 1.1, 1.8]}>
          <RoundedBox args={[0.85, 0.65, 0.85]} radius={0.05}>
            <meshStandardMaterial
              color={
                previewMask[i] === false
                  ? "#f43f5e"
                  : previewMask[i]
                    ? "#22c55e"
                    : "#64748b"
              }
              emissive={
                previewMask[i] === false
                  ? "#f43f5e"
                  : previewMask[i]
                    ? "#22c55e"
                    : "#64748b"
              }
              emissiveIntensity={1.3}
            />
          </RoundedBox>
          <Text position={[0, 0.5, 0.45]} fontSize={0.13} color="white" anchorX="center">
            {t}
          </Text>
        </group>
      ))}
    </group>
  );
}

function CandidateRow({
  cubes,
  showLogit,
  showProb,
  z = 0,
}: {
  cubes: TokenCube[];
  showLogit?: boolean;
  showProb?: boolean;
  z?: number;
}) {
  if (!cubes.length) return null;
  return (
    <>
      {cubes.map((c, i) => (
        <TokenCubeMesh
          key={c.id}
          cube={c}
          showLogit={showLogit}
          showProb={showProb}
          position={[(i - (cubes.length - 1) / 2) * 1.35, 0.15, z]}
        />
      ))}
    </>
  );
}

function useDisplayCandidates(want: "logits" | "softmax" | "filter"): TokenCube[] {
  const candidates = useFactoryStore((s) => s.candidates);
  const live = candidates.length > 0;
  return useMemo(() => {
    if (live) return candidates;
    if (want === "logits") return getIdleDemoCandidates("logits");
    const soft = getIdleDemoCandidates("softmax");
    if (want === "filter") {
      // top-k style: keep first 3 alive
      return soft.map((c, i) => ({ ...c, alive: i < 3, intensity: i < 3 ? c.intensity : 0.08 }));
    }
    return soft;
  }, [candidates, live, want]);
}

/** All room content — never empty; active room gets full energy. */
export function AllRooms() {
  const room = useFactoryStore((s) => s.room);
  const contextTokens = useFactoryStore((s) => s.contextTokens);
  const generated = useFactoryStore((s) => s.generated);
  const prompt = useFactoryStore((s) => s.prompt);
  const temp = useFactoryStore((s) => s.params.temperature);
  const bucketFill = useFactoryStore((s) => s.bucketFill);
  const topK = useFactoryStore((s) => s.params.topK);
  const isRunning = useFactoryStore((s) => s.isRunning);

  const logitsCubes = useDisplayCandidates("logits");
  const softCubes = useDisplayCandidates("softmax");
  const filterCubes = useDisplayCandidates("filter");
  const liveCandidates = useFactoryStore((s) => s.candidates);

  const promptTokens = tokenize(prompt);
  const ctx =
    contextTokens.length > 0
      ? contextTokens
      : promptTokens.map((t, i) => ({
          id: `prev-${i}`,
          text: t,
          position: i,
          isMemory: false,
          kind: "prompt" as const,
          cached: false,
        }));

  const genDisplay =
    generated.length > 0
      ? generated
      : promptTokens.slice(0, 3);

  const show = (id: RoomId) => roomVisible(room, id);

  return (
    <>
      <RoomShell x={roomX("tokenizer")} title="TOKENIZER" accent="#22d3ee" active={room === "tokenizer"}>
        {show("tokenizer") && promptTokens.map((t, i) => (
          <TokenCubeMesh
            key={`tok-${i}`}
            cube={{
              id: `tok-${i}`,
              text: t,
              logit: 0,
              probability: 0,
              alive: true,
              selected: false,
              cached: false,
              color: "#22d3ee",
              intensity: 0.7,
            }}
            position={[(i - (promptTokens.length - 1) / 2) * 1.4, 0.15, 0]}
          />
        ))}
      </RoomShell>

      <RoomShell x={roomX("embedding")} title="EMBEDDING" accent="#a78bfa" active={room === "embedding"}>
        {show("embedding") && promptTokens.map((t, i) => (
          <TokenCubeMesh
            key={`emb-${i}`}
            cube={{
              id: `emb-${i}`,
              text: t,
              logit: 0,
              probability: 0,
              alive: true,
              selected: false,
              cached: false,
              color: "#a78bfa",
              intensity: 1,
            }}
            position={[(i - (promptTokens.length - 1) / 2) * 1.4, 0.15, 0]}
          />
        ))}
      </RoomShell>

      <RoomShell
        x={roomX("transformer")}
        title="TRANSFORMER"
        accent="#c084fc"
        width={14}
        active={room === "transformer"}
      >
        {show("transformer") && (
          <>
            <AttentionBeams />
            <Gear position={[-2.8, 2, -1.5]} speed={1.2} />
            <Gear position={[2.8, 2.3, -1.5]} speed={-0.9} />
            <Gear position={[0, 2.8, 1.5]} speed={1.4} />
          </>
        )}
      </RoomShell>

      <RoomShell x={roomX("logits")} title="LOGITS" accent="#fbbf24" active={room === "logits"}>
        {show("logits") && (
          <>
            <CandidateRow cubes={logitsCubes} showLogit z={0.2} />
            {!isRunning && room === "logits" && (
              <Text position={[0, 3.4, 0]} fontSize={0.16} color="#fde68a" anchorX="center">
                Preview · Start Factory for live scores
              </Text>
            )}
          </>
        )}
      </RoomShell>

      <RoomShell x={roomX("softmax")} title="SOFTMAX" accent="#34d399" active={room === "softmax"}>
        {show("softmax") && (
          <>
            <CandidateRow cubes={softCubes} showProb z={0.2} />
            {!isRunning && room === "softmax" && (
              <Text position={[0, 3.4, 0]} fontSize={0.16} color="#6ee7b7" anchorX="center">
                Height = probability · Start for live run
              </Text>
            )}
          </>
        )}
      </RoomShell>

      <RoomShell
        x={roomX("temperature")}
        title="TEMPERATURE"
        accent="#fb7185"
        active={room === "temperature"}
      >
        {show("temperature") && (
          <>
            <Thermostat temp={temp} />
            <CandidateRow cubes={softCubes} showProb z={1.2} />
          </>
        )}
      </RoomShell>

      <RoomShell
        x={roomX("topk")}
        title={`TOP-K · ${topK}`}
        accent="#f43f5e"
        active={room === "topk"}
      >
        {show("topk") && (
          <>
            <LaserGate active={room === "topk"} />
            <CandidateRow
              cubes={liveCandidates.length ? liveCandidates : filterCubes}
              showProb
              z={0}
            />
          </>
        )}
      </RoomShell>

      <RoomShell x={roomX("topp")} title="TOP-P" accent="#2dd4bf" active={room === "topp"}>
        {show("topp") && (
          <>
            <ProbabilityBucket fill={bucketFill > 0 ? bucketFill : 0.72} />
            <CandidateRow cubes={softCubes} showProb z={1.5} />
          </>
        )}
      </RoomShell>

      <RoomShell x={roomX("sampling")} title="SAMPLING" accent="#f472b6" active={room === "sampling"}>
        {show("sampling") && (
          <>
            <LotteryClaw active={room === "sampling" && isRunning} />
            <CandidateRow cubes={softCubes.slice(0, 5)} showProb z={0.3} />
          </>
        )}
      </RoomShell>

      <RoomShell x={roomX("append")} title="APPEND" accent="#60a5fa" active={room === "append"}>
        {show("append") && (
          <>
        <Text position={[0, 3.2, 0]} fontSize={0.26} color="#e2e8f0" anchorX="center" maxWidth={10}>
          {`${prompt} ${generated.join(" ")}`.trim() || prompt}
        </Text>
        {genDisplay.map((t, i) => (
          <TokenCubeMesh
            key={`g-${i}`}
            cube={{
              id: `g-${i}`,
              text: t,
              logit: 0,
              probability: 1,
              alive: true,
              selected: generated.length > 0 && i === generated.length - 1,
              cached: false,
              color: "#60a5fa",
              intensity: 0.9,
            }}
            position={[(i - (genDisplay.length - 1) / 2) * 1.35, 0.15, 0]}
          />
        ))}
          </>
        )}
      </RoomShell>

      <RoomShell
        x={roomX("context")}
        title="CONTEXT"
        accent="#38bdf8"
        width={14}
        active={room === "context"}
      >
        {show("context") && ctx.map((t, i) => {
          const kind = t.kind ?? (t.isMemory ? "memory" : "prompt");
          const color =
            kind === "memory" ? "#fbbf24" : kind === "profile" ? "#c084fc" : "#38bdf8";
          const label = t.text
            .replace(/^\[mem:/, "")
            .replace(/^\[prof:/, "")
            .replace(/\]$/, "");
          return (
            <TokenCubeMesh
              key={t.id}
              cube={{
                id: t.id,
                text: label.slice(0, 10),
                logit: 0,
                probability: 1,
                alive: true,
                selected: false,
                cached: t.cached,
                color,
                intensity: t.cached ? 0.4 : 0.85,
              }}
              position={[(i - (ctx.length - 1) / 2) * 1.15, 0.15, 0]}
              scaleMul={0.8}
            />
          );
        })}
        {show("context") && (
        <Text position={[0, 3.3, 0]} fontSize={0.14} color="#94a3b8" anchorX="center">
          Amber memory · Violet profile · Cyan prompt
        </Text>
        )}
      </RoomShell>

      <RoomShell x={roomX("kvcache")} title="KV CACHE" accent="#22c55e" active={room === "kvcache"}>
        {show("kvcache") && ctx.map((t, i) => (
          <TokenCubeMesh
            key={`kv-${t.id}`}
            cube={{
              id: `kv-${t.id}`,
              text: t.text.slice(0, 8).replace(/^\[mem:/, "").replace(/\]$/, ""),
              logit: 0,
              probability: 1,
              alive: true,
              selected: false,
              cached: t.cached || i < Math.max(0, ctx.length - 1),
              color: t.cached || i < ctx.length - 1 ? "#22c55e" : "#fbbf24",
              intensity: 0.7,
            }}
            position={[(i - (ctx.length - 1) / 2) * 1.15, 0.15, 0]}
            scaleMul={0.8}
          />
        ))}
        {show("kvcache") && (
        <Text position={[0, 3.3, 0]} fontSize={0.16} color="#86efac" anchorX="center">
          Green = Cached · Skip recompute
        </Text>
        )}
      </RoomShell>

      <RoomShell
        x={roomX("speculative")}
        title="SPECULATIVE"
        accent="#e879f9"
        width={14}
        active={room === "speculative"}
      >
        {show("speculative") && <SpeculativeFactories />}
      </RoomShell>

      <RoomShell
        x={roomX("memory")}
        title="MEMORY VAULT"
        accent="#fbbf24"
        width={14}
        depth={11}
        active={room === "memory"}
      >
        {show("memory") && <MemoryCrystals3D />}
      </RoomShell>
    </>
  );
}

function tokenize(text: string): string[] {
  const parts = text.trim().split(/\s+/).filter(Boolean);
  return parts.length ? parts : ["∅"];
}
