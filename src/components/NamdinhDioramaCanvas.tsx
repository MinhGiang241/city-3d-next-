"use client";

import {
  ContactShadows,
  Environment,
  Lightformer,
  OrbitControls,
  Stars,
} from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  Bloom,
  EffectComposer,
  N8AO,
  ToneMapping,
} from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type { DioramaSpot, LightingMode } from "@/data/dioramaSpots";
import { createDioramaTextures } from "@/lib/dioramaTextures";
import { CityDetails } from "./CityDetails";
import { DioramaBase } from "./DioramaBase";
import {
  CotCoNamDinh,
  DenTranTemple,
  DoQuanBridge,
} from "./DioramaLandmarks";
import { OldQuarterHouses } from "./OldQuarterHouses";

interface NamdinhDioramaCanvasProps {
  activeSpot: DioramaSpot;
  lightingMode: LightingMode;
  flyNonce: number;
  autoRotate: boolean;
}

const SCENE_THEMES: Record<
  LightingMode,
  {
    bgInner: string;
    bgMid: string;
    bgOuter: string;
    ambientIntensity: number;
    hemiSky: string;
    hemiGround: string;
    hemiIntensity: number;
    sunColor: string;
    sunIntensity: number;
    sunPosition: [number, number, number];
    fillColor: string;
    fillIntensity: number;
    shadowOpacity: number;
    aoColor: string;
    aoIntensity: number;
    bloomIntensity: number;
  }
> = {
  sunset: {
    bgInner: "#ffd0ac",
    bgMid: "#f6b68a",
    bgOuter: "#e89c6f",
    ambientIntensity: 0.56,
    hemiSky: "#ffe6cc",
    hemiGround: "#8d6245",
    hemiIntensity: 0.62,
    sunColor: "#ffd1a1",
    sunIntensity: 2.35,
    sunPosition: [-15, 27, 17],
    fillColor: "#ffba8c",
    fillIntensity: 0.55,
    shadowOpacity: 0.22,
    aoColor: "#4a2a18",
    aoIntensity: 1.75,
    bloomIntensity: 0.22,
  },
  day: {
    bgInner: "#e6f4fc",
    bgMid: "#c8e3f5",
    bgOuter: "#a6cce6",
    ambientIntensity: 0.65,
    hemiSky: "#f0f9ff",
    hemiGround: "#6f8065",
    hemiIntensity: 0.68,
    sunColor: "#fff8eb",
    sunIntensity: 2.2,
    sunPosition: [-13, 30, 15],
    fillColor: "#cfe8ff",
    fillIntensity: 0.5,
    shadowOpacity: 0.2,
    aoColor: "#2e3d4a",
    aoIntensity: 1.55,
    bloomIntensity: 0.16,
  },
  night: {
    bgInner: "#182847",
    bgMid: "#0d1629",
    bgOuter: "#060912",
    ambientIntensity: 0.28,
    hemiSky: "#2a4a82",
    hemiGround: "#101726",
    hemiIntensity: 0.42,
    sunColor: "#9ec5fe",
    sunIntensity: 0.85,
    sunPosition: [-16, 24, 14],
    fillColor: "#f59e0b",
    fillIntensity: 0.28,
    shadowOpacity: 0.34,
    aoColor: "#04070f",
    aoIntensity: 2.1,
    bloomIntensity: 0.55,
  },
};

function createStudioGradientTexture(
  inner: string,
  mid: string,
  outer: string,
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(
    size * 0.5,
    size * 0.45,
    size * 0.04,
    size * 0.5,
    size * 0.5,
    size * 0.72,
  );
  grad.addColorStop(0, inner);
  grad.addColorStop(0.56, mid);
  grad.addColorStop(1, outer);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function StudioBackdrop({ lightingMode }: { lightingMode: LightingMode }) {
  const theme = SCENE_THEMES[lightingMode];

  const bgTexture = useMemo(
    () => createStudioGradientTexture(theme.bgInner, theme.bgMid, theme.bgOuter),
    [theme.bgInner, theme.bgMid, theme.bgOuter],
  );

  useEffect(() => {
    return () => {
      bgTexture.dispose();
    };
  }, [bgTexture]);

  return <primitive attach="background" object={bgTexture} />;
}

function CameraRig({
  activeSpot,
  flyNonce,
  autoRotate,
}: {
  activeSpot: DioramaSpot;
  flyNonce: number;
  autoRotate: boolean;
}) {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const flyingRef = useRef(false);
  const goalPos = useRef(new THREE.Vector3(...activeSpot.cameraPosition));
  const goalTarget = useRef(new THREE.Vector3(...activeSpot.target));

  useEffect(() => {
    goalPos.current.set(...activeSpot.cameraPosition);
    goalTarget.current.set(...activeSpot.target);
    flyingRef.current = true;
  }, [activeSpot, flyNonce]);

  useFrame((_, delta) => {
    if (!controlsRef.current) return;
    if (flyingRef.current) {
      const alpha = 1 - Math.exp(-4.8 * Math.min(delta, 0.05));
      camera.position.lerp(goalPos.current, alpha);
      controlsRef.current.target.lerp(goalTarget.current, alpha);
      controlsRef.current.update();

      if (
        camera.position.distanceTo(goalPos.current) < 0.06 &&
        controlsRef.current.target.distanceTo(goalTarget.current) < 0.06
      ) {
        flyingRef.current = false;
      }
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.065}
      autoRotate={autoRotate}
      autoRotateSpeed={0.55}
      minDistance={10}
      maxDistance={68}
      minPolarAngle={0.22}
      maxPolarAngle={Math.PI / 2 - 0.08}
      onStart={() => {
        flyingRef.current = false;
      }}
    />
  );
}

function DioramaScene({
  activeSpot,
  lightingMode,
  flyNonce,
  autoRotate,
}: NamdinhDioramaCanvasProps) {
  const theme = SCENE_THEMES[lightingMode];
  const isNight = lightingMode === "night";

  const textures = useMemo(() => createDioramaTextures(), []);

  useEffect(() => {
    return () => {
      textures.dispose();
    };
  }, [textures]);

  return (
    <>
      <StudioBackdrop lightingMode={lightingMode} />

      {isNight && (
        <Stars radius={85} depth={30} count={1800} factor={3.2} fade />
      )}

      {/* Local Procedural IBL Environment (zero external network fetches) */}
      <Environment resolution={256} frames={1}>
        <Lightformer
          form="rect"
          intensity={isNight ? 0.6 : 1.5}
          color={isNight ? "#4b6fa8" : "#fff1dc"}
          position={[-10, 14, 10]}
          scale={[18, 12, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="ring"
          intensity={isNight ? 0.45 : 1.05}
          color={isNight ? "#fbbf24" : "#ffd5b0"}
          position={[12, 8, -8]}
          scale={[12, 12, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={isNight ? 0.25 : 0.65}
          color={isNight ? "#1e293b" : "#f5c5a3"}
          position={[0, -8, 0]}
          scale={[24, 24, 1]}
          target={[0, 0, 0]}
        />
      </Environment>

      {/* Calibrated Warm Studio Lighting matching Reference Image */}
      <ambientLight intensity={theme.ambientIntensity} />
      <hemisphereLight
        args={[theme.hemiSky, theme.hemiGround, theme.hemiIntensity]}
      />
      <directionalLight
        position={theme.sunPosition}
        intensity={theme.sunIntensity}
        color={theme.sunColor}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-17.5}
        shadow-camera-right={17.5}
        shadow-camera-top={17.5}
        shadow-camera-bottom={-17.5}
        shadow-camera-near={4}
        shadow-camera-far={72}
        shadow-bias={-0.00025}
        shadow-normalBias={0.035}
      />
      {/* Warm Opposite Fill Light so shadows stay rich and luminous */}
      <directionalLight
        position={[18, 12, -16]}
        intensity={theme.fillIntensity}
        color={theme.fillColor}
      />

      {/* Complete Nam Dinh Miniature Diorama */}
      <DioramaBase
        isNight={isNight}
        lightingMode={lightingMode}
        textures={textures}
      />
      <CotCoNamDinh isNight={isNight} textures={textures} />
      <DenTranTemple isNight={isNight} textures={textures} />
      <DoQuanBridge isNight={isNight} textures={textures} />
      <OldQuarterHouses isNight={isNight} textures={textures} />
      <CityDetails isNight={isNight} />

      {/* Studio Floor Shadow Catcher */}
      <mesh
        position={[0, -2.37, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[95, 95]} />
        <shadowMaterial
          transparent
          opacity={theme.shadowOpacity}
          color="#5e3622"
        />
      </mesh>

      <ContactShadows
        position={[0, -2.36, 0]}
        opacity={isNight ? 0.35 : 0.3}
        scale={38}
        blur={2.6}
        far={6}
        color="#6a3d24"
      />

      {/* Offline-Render Style Post-Processing: N8AO + Selective Bloom + ACES Filmic */}
      <EffectComposer multisampling={4}>
        <N8AO
          halfRes
          aoSamples={8}
          denoiseSamples={4}
          aoRadius={0.9}
          intensity={theme.aoIntensity}
          distanceFalloff={0.85}
          color={theme.aoColor}
        />
        <Bloom
          mipmapBlur
          luminanceThreshold={1.15}
          intensity={theme.bloomIntensity}
          radius={0.5}
        />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>

      <CameraRig
        activeSpot={activeSpot}
        flyNonce={flyNonce}
        autoRotate={autoRotate}
      />
    </>
  );
}

export default function NamdinhDioramaCanvas(props: NamdinhDioramaCanvasProps) {
  return (
    <div className="fixed inset-0 h-full w-full bg-[#f3c4a2]">
      <Canvas
        shadows="percentage"
        dpr={[1, 2]}
        camera={{ position: [41, 34, 41], fov: 28, near: 0.5, far: 180 }}
        gl={{
          antialias: false,
          powerPreference: "high-performance",
          toneMapping: THREE.NoToneMapping,
        }}
      >
        <DioramaScene {...props} />
      </Canvas>
    </div>
  );
}
