"use client";

import { Suspense, useEffect, useRef } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import {
  Environment,
  PerspectiveCamera,
  ContactShadows,
  OrbitControls,
} from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import * as THREE from "three";
import { getRoom, ROOM_SPACING, ROOMS } from "@/lib/rooms";
import { useFactoryStore } from "@/store/factory-store";
import { Conveyor } from "./Conveyor";
import { Particles } from "./Particles";
import { AllRooms } from "./rooms/RoomContents";

/**
 * Camera + zoom: OrbitControls fully owns the camera.
 * Room changes and stageZoom only update target + distance (no fighting every frame).
 */
function CameraController({
  controlsRef,
}: {
  controlsRef: React.MutableRefObject<OrbitControlsImpl | null>;
}) {
  const room = useFactoryStore((s) => s.room);
  const stageZoom = useFactoryStore((s) => s.stageZoom);
  const cinematic = useFactoryStore((s) => s.cinematic);
  const { camera } = useThree();

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls || cinematic) return;

    const meta = getRoom(room);
    const look = new THREE.Vector3(...meta.lookAt);
    const baseCam = new THREE.Vector3(...meta.camera);
    const baseDist = Math.max(4, baseCam.distanceTo(look));
    // stageZoom: 1 = default, lower = closer (zoom in), higher = farther (zoom out)
    const dist = THREE.MathUtils.clamp(baseDist * stageZoom, 3.5, 32);

    const dir = baseCam.clone().sub(look).normalize();
    const pos = look.clone().add(dir.multiplyScalar(dist));

    camera.position.copy(pos);
    controls.target.copy(look);
    controls.minDistance = 3.5;
    controls.maxDistance = 32;
    controls.update();
  }, [room, stageZoom, cinematic, camera, controlsRef]);

  // Cinematic fly-through
  useEffect(() => {
    if (!cinematic) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const controls = controlsRef.current;
      if (!controls) return;
      const t = ((now - start) / 1000) * 0.12;
      const x = (t * ROOM_SPACING) % (ROOMS.length * ROOM_SPACING);
      controls.target.set(x, 1.4, 0);
      camera.position.set(x, 6.2, 10.5 * useFactoryStore.getState().stageZoom);
      controls.update();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [cinematic, camera, controlsRef]);

  return null;
}

function FactoryFloor() {
  const endX = (ROOMS.length - 1) * ROOM_SPACING;
  return (
    <>
      {ROOMS.slice(0, -1).map((r, i) => (
        <Conveyor
          key={r.id}
          fromX={i * ROOM_SPACING + 5}
          toX={(i + 1) * ROOM_SPACING - 5}
          speed={0.6}
        />
      ))}
      <mesh position={[endX / 2, -0.2, 0]} receiveShadow>
        <boxGeometry args={[endX + 24, 0.35, 16]} />
        <meshStandardMaterial color="#020617" metalness={0.55} roughness={0.55} />
      </mesh>
    </>
  );
}

export function FactoryScene() {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const isRunning = useFactoryStore((s) => s.isRunning);

  return (
    <div className="relative h-full w-full bg-[#020617]">
      <Canvas
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
        shadows="percentage"
        camera={{ position: [0, 5.2, 9.5], fov: 40, near: 0.1, far: 200 }}
        onCreated={({ gl }) => {
          gl.setClearColor("#020617");
        }}
      >
        <color attach="background" args={["#020617"]} />
        <fog attach="fog" args={["#020617", 22, 48]} />
        <PerspectiveCamera makeDefault position={[0, 5.2, 9.5]} fov={40} />
        <ambientLight intensity={0.3} />
        <directionalLight
          position={[8, 16, 8]}
          intensity={1.0}
          castShadow
          shadow-mapSize={[512, 512]}
        />
        <pointLight position={[0, 6, 3]} intensity={0.4} color="#22d3ee" />
        <Suspense fallback={null}>
          <CameraController controlsRef={controlsRef} />
          <OrbitControls
            ref={controlsRef}
            makeDefault
            enablePan={false}
            enableDamping
            dampingFactor={0.12}
            minDistance={3.5}
            maxDistance={32}
            maxPolarAngle={Math.PI / 2.05}
            enableRotate={!isRunning}
            enableZoom
            zoomSpeed={1.1}
            rotateSpeed={0.55}
          />
          <FactoryFloor />
          <AllRooms />
          <Particles count={80} spread={ROOMS.length * ROOM_SPACING} />
          <ContactShadows
            position={[0, 0.02, 0]}
            opacity={0.4}
            scale={160}
            blur={2}
            far={14}
          />
          <Environment preset="night" />
        </Suspense>
      </Canvas>
    </div>
  );
}
