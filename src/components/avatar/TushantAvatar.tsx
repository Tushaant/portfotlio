"use client";

import { Suspense, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import type { Group, SkinnedMesh } from "three";
import type { VoicePhase } from "@/store/ui-store";
import { avatarController, avatarPose, stepAvatar } from "./avatar-controller";

export type TushantAvatarProps = {
  state: VoicePhase;
  audioLevel: number;
  speaking: boolean;
};

/**
 * Isolated avatar stage.
 * The live asset is Tushant's professional portrait, shown in full with its
 * transparent background. Set TUSHANT_MODEL_URL to a rigged .glb with viseme,
 * mouthOpen, and blink morphs to replace the portrait without changing the hero.
 */
const TUSHANT_MODEL_URL: string | null = null;
const PORTRAIT_URL = "/avatar/tushant-hero.png";

export function TushantAvatar({ state, audioLevel, speaking }: TushantAvatarProps) {
  const frame = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [webgl, setWebgl] = useState(true);

  useEffect(() => {
    if (!TUSHANT_MODEL_URL) return;
    setReduceMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    try {
      const probe = document.createElement("canvas");
      setWebgl(Boolean(probe.getContext("webgl2") || probe.getContext("webgl")));
    } catch {
      setWebgl(false);
    }
    const node = frame.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.08 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  if (!TUSHANT_MODEL_URL || !webgl) {
    return (
      <div ref={frame} className="relative h-full w-full" data-avatar-state={state} data-avatar-model="image">
        {/* Native img keeps the PNG alpha and the original 819×770 frame. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={PORTRAIT_URL}
          alt="Tushant Sharma"
          width={819}
          height={770}
          draggable={false}
          className="h-full w-full object-contain object-center"
        />
      </div>
    );
  }

  return (
    <div ref={frame} className="h-full w-full" data-avatar-state={state} data-avatar-model="glb">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, -0.08, 2.65], fov: 26 }}
        gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
        frameloop={visible && !reduceMotion ? "always" : "demand"}
        onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
      >
        <PoseBridge state={state} audioLevel={audioLevel} speaking={speaking} host={frame} />
        <ambientLight intensity={0.55} color="#c4b5fd" />
        <Suspense fallback={null}>
          <RiggedAvatar url={TUSHANT_MODEL_URL} />
        </Suspense>
      </Canvas>
    </div>
  );
}

function PoseBridge({
  state,
  audioLevel,
  speaking,
  host,
}: TushantAvatarProps & { host: RefObject<HTMLDivElement | null> }) {
  const level = useRef(audioLevel);
  level.current = audioLevel;
  useEffect(() => {
    avatarController.setState(state);
  }, [state]);
  useFrame(({ camera, clock }, dt) => {
    camera.lookAt(0, -0.16, 0);
    if (!speaking) avatarController.setAudioLevel(level.current);
    stepAvatar(Math.min(0.05, dt), clock.elapsedTime);
    const node = host.current;
    if (node) {
      node.dataset.mouth = avatarPose.mouthOpen.toFixed(2);
      node.dataset.blink = avatarPose.blink.toFixed(2);
    }
  });
  return null;
}

function RiggedAvatar({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  const root = useMemo(() => scene.clone(true), [scene]);
  const targets = useMemo(() => collectMorphs(root), [root]);

  useFrame(() => {
    const open = avatarPose.mouthOpen;
    const blink = avatarPose.blink;
    const active = avatarPose.viseme.toLowerCase();
    for (const item of targets) {
      const influences = item.mesh.morphTargetInfluences;
      if (!influences) continue;
      if (item.kind === "blink") influences[item.index] = blink;
      else if (item.kind === "mouth") influences[item.index] = open;
      else influences[item.index] = item.name.endsWith(active) ? open : influences[item.index] * 0.82;
    }
  });

  return (
    <group position={[0, -1.15, 0]} rotation={[0, avatarPose.headY, 0]} scale={1.15}>
      <primitive object={root} />
    </group>
  );
}

type MorphKind = "mouth" | "blink" | "viseme";

function collectMorphs(root: Group) {
  const found: { mesh: SkinnedMesh; index: number; kind: MorphKind; name: string }[] = [];
  root.traverse((node) => {
    const mesh = node as SkinnedMesh;
    const dict = mesh.morphTargetDictionary;
    if (!dict || !mesh.morphTargetInfluences) return;
    for (const [name, index] of Object.entries(dict)) {
      const key = name.toLowerCase();
      if (key.includes("blink")) found.push({ mesh, index, kind: "blink", name: key });
      else if (key.includes("mouthopen") || key.includes("jawopen") || key.endsWith("_aa")) {
        found.push({ mesh, index, kind: "mouth", name: key });
      } else if (key.includes("viseme") || key.startsWith("vrc.v_")) {
        found.push({ mesh, index, kind: "viseme", name: key });
      }
    }
  });
  return found;
}
