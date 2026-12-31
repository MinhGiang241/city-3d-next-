"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { DioramaTextureSet } from "@/lib/dioramaTextures";

interface LandmarkProps {
  isNight: boolean;
  textures: DioramaTextureSet;
}

/**
 * Creates a smooth curved Vietnamese hip roof (mái đao cong) with gracefully
 * sagging slopes and upturned eaves/corners (đầu đao).
 */
function createCurvedVietnameseRoofGeometry(
  width: number,
  depth: number,
  height: number,
  ridgeLength: number,
  flare = 0.16,
): THREE.BufferGeometry {
  const segX = 20;
  const segZ = 20;
  const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const halfW = width / 2;
  const halfD = depth / 2;
  const halfRidge = Math.min(ridgeLength / 2, halfD * 0.72);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);

    const nx = Math.abs(x) / halfW; // 0 at ridge -> 1 at side eaves
    const dz = Math.max(0, Math.abs(z) - halfRidge);
    const nz = halfD > halfRidge ? dz / (halfD - halfRidge) : 0; // 0 along ridge -> 1 at end eaves

    const dist = Math.min(1, Math.max(0, Math.max(nx, nz))); // Clamped [0..1] to prevent NaN in Math.pow
    // Graceful concave catenary slope (steeper near ridge, sweeps gently near eaves)
    const slope = Math.pow(Math.max(0, 1 - dist), 1.38);

    // Subtle upward curl at all 4 outer corners (đầu đao)
    const cornerFactor = Math.pow(Math.max(0, Math.min(1, nx * nz)), 2.2);
    const eaveCurl = Math.pow(dist, 4) * 0.04;
    const y = slope * height + cornerFactor * flare + eaveCurl;

    pos.setY(i, y);
  }

  geo.computeVertexNormals();
  return geo;
}

/** Creates an arched doorway/portal silhouette geometry extruded cleanly */
function createArchFrameGeometry(
  outerW: number,
  outerH: number,
  archW: number,
  archH: number,
  depth: number,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-outerW / 2, 0);
  shape.lineTo(outerW / 2, 0);
  shape.lineTo(outerW / 2, outerH);
  shape.lineTo(-outerW / 2, outerH);
  shape.closePath();

  const hole = new THREE.Path();
  const r = archW / 2;
  const straightH = Math.max(0.02, archH - r);
  hole.moveTo(-r, 0);
  hole.lineTo(-r, straightH);
  hole.absarc(0, straightH, r, Math.PI, 0, true);
  hole.lineTo(r, 0);
  hole.closePath();
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
    curveSegments: 20,
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

/** Creates a recessed dark arched niche backing */
function createArchNicheGeometry(
  archW: number,
  archH: number,
  depth: number,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const r = archW / 2;
  const straightH = Math.max(0.02, archH - r);
  shape.moveTo(-r, 0);
  shape.lineTo(-r, straightH);
  shape.absarc(0, straightH, r, Math.PI, 0, true);
  shape.lineTo(r, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    curveSegments: 20,
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

function WavingFlag({
  position,
  flagMap,
}: {
  position: [number, number, number];
  flagMap: THREE.CanvasTexture;
}) {
  const flagRef = useRef<THREE.Mesh>(null);
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(1.68, 1.1, 24, 12);
    g.translate(0.84, 0, 0);
    return g;
  }, []);

  useEffect(() => {
    return () => geo.dispose();
  }, [geo]);

  useFrame(({ clock }) => {
    const mesh = flagRef.current;
    if (!mesh) return;
    const t = clock.getElapsedTime();
    const pos = mesh.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const u = x / 1.68;
      const primary = Math.sin(u * 6.0 - t * 4.4) * 0.13 * u;
      const secondary = Math.cos(u * 10.5 - t * 6.2 + y * 2.0) * 0.032 * u;
      pos.setZ(i, primary + secondary);
    }
    pos.needsUpdate = true;
    mesh.geometry.computeVertexNormals();
  });

  return (
    <mesh
      ref={flagRef}
      position={position}
      rotation={[0, Math.PI / 4 + 0.08, 0]}
      geometry={geo}
      castShadow
    >
      <meshStandardMaterial
        map={flagMap}
        roughness={0.52}
        metalness={0.04}
        emissive="#7f1d1d"
        emissiveIntensity={0.14}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

/**
 * CỘT CỜ NAM ĐỊNH (KỲ ĐÀI) — Top-center corner (-6.6, 0, -6.6)
 * 3-tier weathered red-brick fortress base, 4 side staircases, arched doorways,
 * tapered octagonal tower with arched windows, octagonal observation lantern, waving flag.
 */
export function CotCoNamDinh({ isNight, textures }: LandmarkProps) {
  const archGeos = useMemo(() => {
    return {
      tier2Niche: createArchNicheGeometry(0.62, 0.72, 0.18),
      tier2Trim: createArchFrameGeometry(0.82, 0.84, 0.58, 0.68, 0.12),
      tier3Niche: createArchNicheGeometry(0.5, 0.58, 0.16),
      tier3Trim: createArchFrameGeometry(0.68, 0.7, 0.46, 0.55, 0.1),
      towerWin: createArchNicheGeometry(0.18, 0.28, 0.1),
      lanternWin: createArchNicheGeometry(0.24, 0.42, 0.1),
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(archGeos).forEach((g) => g.dispose());
    };
  }, [archGeos]);

  const brickTint = isNight ? "#9f7866" : "#f5e3d6";
  const brickDarkTint = isNight ? "#8a6555" : "#e3cab8";
  const stoneTrim = isNight ? "#7d6858" : "#c79e80";
  const plazaStone = isNight ? "#7b7064" : "#ddd0bd";

  return (
    <group position={[-6.65, 0, -6.65]}>
      {/* Outer Square Paved Park Border */}
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <boxGeometry args={[9.4, 0.06, 9.4]} />
        <meshStandardMaterial
          map={textures.stonePaveMap}
          bumpMap={textures.stonePaveBump}
          bumpScale={0.015}
          color={plazaStone}
          roughness={0.86}
        />
      </mesh>

      {/* Manicured Green Lawn framing the monument */}
      <mesh position={[0, 0.065, 0]} receiveShadow>
        <boxGeometry args={[7.85, 0.07, 7.85]} />
        <meshStandardMaterial
          map={textures.grassMap}
          color={isNight ? "#44633c" : "#8fae58"}
          roughness={0.92}
        />
      </mesh>

      {/* 4 Stone Walkway Approaches to the Staircases */}
      {[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((rot, i) => (
        <mesh
          key={`walk-${i}`}
          position={[Math.sin(rot) * 3.75, 0.085, Math.cos(rot) * 3.75]}
          rotation={[0, rot, 0]}
          receiveShadow
        >
          <boxGeometry args={[1.45, 0.05, 1.9]} />
          <meshStandardMaterial
            map={textures.stonePaveMap}
            color={plazaStone}
            roughness={0.85}
          />
        </mesh>
      ))}

      {/* Inner Low Brick Plinth Framing Grass Strip */}
      <mesh position={[0, 0.14, 0]} receiveShadow castShadow>
        <boxGeometry args={[6.4, 0.16, 6.4]} />
        <meshStandardMaterial
          map={textures.brickMap}
          bumpMap={textures.brickBump}
          bumpScale={0.03}
          color={brickDarkTint}
          roughness={0.88}
        />
      </mesh>

      {/* === TIER 1: WIDE BRICK FORTRESS BASE === */}
      <mesh position={[0, 0.68, 0]} castShadow receiveShadow>
        <boxGeometry args={[5.9, 0.96, 5.9]} />
        <meshStandardMaterial
          map={textures.brickMap}
          bumpMap={textures.brickBump}
          bumpScale={0.04}
          color={brickTint}
          roughness={0.86}
        />
      </mesh>
      {/* Tier 1 Sandstone Cornice & Top Parapet Rim */}
      <mesh position={[0, 1.19, 0]} castShadow receiveShadow>
        <boxGeometry args={[6.12, 0.1, 6.12]} />
        <meshStandardMaterial color={stoneTrim} roughness={0.78} />
      </mesh>
      {/* Tier 1 Perimeter Parapet Walls (with gaps at staircases) */}
      {[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((rot, idx) => (
        <group key={`t1-side-${idx}`} rotation={[0, rot, 0]}>
          {/* Left & Right Parapet Segments */}
          {[-1.85, 1.85].map((px, pIdx) => (
            <mesh
              key={pIdx}
              position={[px, 1.32, 2.9]}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[2.2, 0.18, 0.18]} />
              <meshStandardMaterial
                map={textures.brickMap}
                color={brickDarkTint}
                roughness={0.86}
              />
            </mesh>
          ))}

          {/* Grand Central Brick Staircase ascending to Tier 1 */}
          <group position={[0, 0.12, 2.95]}>
            {[0, 1, 2, 3, 4, 5, 6].map((step) => (
              <mesh
                key={step}
                position={[0, 0.08 + step * 0.145, 0.98 - step * 0.16]}
                castShadow
                receiveShadow
              >
                <boxGeometry args={[1.18, 0.145, 0.22]} />
                <meshStandardMaterial color={stoneTrim} roughness={0.84} />
              </mesh>
            ))}
            {/* Stepped Brick Cheek Walls flanking stairs */}
            {[-0.68, 0.68].map((sx, sIdx) => (
              <group key={sIdx} position={[sx, 0, 0]}>
                {[0, 1, 2, 3].map((blk) => (
                  <mesh
                    key={blk}
                    position={[0, 0.22 + blk * 0.25, 0.85 - blk * 0.28]}
                    castShadow
                    receiveShadow
                  >
                    <boxGeometry args={[0.2, 0.44 + blk * 0.22, 0.34]} />
                    <meshStandardMaterial
                      map={textures.brickMap}
                      color={brickDarkTint}
                      roughness={0.86}
                    />
                  </mesh>
                ))}
              </group>
            ))}
          </group>
        </group>
      ))}

      {/* === TIER 2: MIDDLE BRICK PLATFORM === */}
      <mesh position={[0, 1.68, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.05, 0.92, 4.05]} />
        <meshStandardMaterial
          map={textures.brickMap}
          bumpMap={textures.brickBump}
          bumpScale={0.04}
          color={brickDarkTint}
          roughness={0.86}
        />
      </mesh>
      <mesh position={[0, 2.17, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.24, 0.1, 4.24]} />
        <meshStandardMaterial color={stoneTrim} roughness={0.76} />
      </mesh>

      {/* Tier 2 Arched Portals on all 4 Faces */}
      {[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((rot, idx) => (
        <group key={`t2-arch-${idx}`} rotation={[0, rot, 0]}>
          <mesh
            geometry={archGeos.tier2Niche}
            position={[0, 1.24, 1.98]}
          >
            <meshStandardMaterial
              color={isNight ? "#4a2a12" : "#22130d"}
              emissive={isNight ? "#f59e0b" : "#000000"}
              emissiveIntensity={isNight ? 0.55 : 0}
              roughness={0.9}
            />
          </mesh>
          <mesh
            geometry={archGeos.tier2Trim}
            position={[0, 1.24, 2.04]}
            castShadow
          >
            <meshStandardMaterial color={stoneTrim} roughness={0.8} />
          </mesh>
        </group>
      ))}

      {/* === TIER 3: UPPER BRICK PEDESTAL === */}
      <mesh position={[0, 2.58, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.55, 0.76, 2.55]} />
        <meshStandardMaterial
          map={textures.brickMap}
          bumpMap={textures.brickBump}
          bumpScale={0.04}
          color={brickTint}
          roughness={0.85}
        />
      </mesh>
      <mesh position={[0, 2.99, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.74, 0.09, 2.74]} />
        <meshStandardMaterial color={stoneTrim} roughness={0.75} />
      </mesh>

      {/* Tier 3 Arched Portals on all 4 Faces */}
      {[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((rot, idx) => (
        <group key={`t3-arch-${idx}`} rotation={[0, rot, 0]}>
          <mesh
            geometry={archGeos.tier3Niche}
            position={[0, 2.22, 1.24]}
          >
            <meshStandardMaterial
              color={isNight ? "#4a2a12" : "#22130d"}
              emissive={isNight ? "#f59e0b" : "#000000"}
              emissiveIntensity={isNight ? 0.5 : 0}
              roughness={0.9}
            />
          </mesh>
          <mesh
            geometry={archGeos.tier3Trim}
            position={[0, 2.22, 1.29]}
            castShadow
          >
            <meshStandardMaterial color={stoneTrim} roughness={0.8} />
          </mesh>
        </group>
      ))}

      {/* === TAPERED OCTAGONAL BRICK TOWER SHAFT === */}
      <mesh position={[0, 4.78, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.62, 0.86, 3.55, 8]} />
        <meshStandardMaterial
          map={textures.brickMap}
          bumpMap={textures.brickBump}
          bumpScale={0.04}
          color={brickTint}
          roughness={0.83}
        />
      </mesh>

      {/* Subtle Horizontal Stone Stringcourses around Octagonal Shaft */}
      {[3.85, 4.85, 5.85].map((by, idx) => {
        const r = 0.86 - ((by - 3.0) / 3.55) * (0.86 - 0.62) + 0.035;
        return (
          <mesh key={`band-${idx}`} position={[0, by, 0]} castShadow>
            <cylinderGeometry args={[r, r + 0.015, 0.075, 8]} />
            <meshStandardMaterial color={stoneTrim} roughness={0.78} />
          </mesh>
        );
      })}

      {/* Arched Tower Windows (4 levels × 4 cardinal faces) */}
      {[3.35, 4.2, 5.05, 5.95].map((wy, level) => {
        const r = 0.86 - ((wy - 3.0) / 3.55) * (0.86 - 0.62) - 0.02;
        return [0, Math.PI / 2, Math.PI, -Math.PI / 2].map((rot, f) => (
          <mesh
            key={`twin-${level}-${f}`}
            geometry={archGeos.towerWin}
            position={[Math.sin(rot) * r, wy, Math.cos(rot) * r]}
            rotation={[0, rot, 0]}
          >
            <meshStandardMaterial
              color={isNight ? "#fcd34d" : "#25140d"}
              emissive={isNight ? "#f59e0b" : "#000000"}
              emissiveIntensity={isNight ? 1.5 : 0}
              roughness={0.6}
            />
          </mesh>
        ));
      })}

      {/* === TOP OBSERVATION GALLERY (VỌNG LÂU) === */}
      {/* Corbelled Flared Gallery Deck */}
      <mesh position={[0, 6.62, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.88, 0.64, 0.24, 8]} />
        <meshStandardMaterial color={stoneTrim} roughness={0.75} />
      </mesh>
      <mesh position={[0, 6.77, 0]} castShadow>
        <cylinderGeometry args={[0.92, 0.9, 0.08, 8]} />
        <meshStandardMaterial
          map={textures.brickMap}
          color={brickDarkTint}
          roughness={0.82}
        />
      </mesh>

      {/* Octagonal Watch Chamber */}
      <mesh position={[0, 7.18, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.72, 0.72, 0.74, 8]} />
        <meshStandardMaterial
          map={textures.brickMap}
          bumpMap={textures.brickBump}
          bumpScale={0.03}
          color={brickTint}
          roughness={0.82}
        />
      </mesh>

      {/* 8 Arched Observation Windows around Lantern */}
      {Array.from({ length: 8 }).map((_, i) => {
        const rot = (i * Math.PI) / 4 + Math.PI / 8;
        return (
          <mesh
            key={`lwin-${i}`}
            geometry={archGeos.lanternWin}
            position={[Math.sin(rot) * 0.66, 6.95, Math.cos(rot) * 0.66]}
            rotation={[0, rot, 0]}
          >
            <meshStandardMaterial
              color={isNight ? "#fde68a" : "#22120c"}
              emissive={isNight ? "#f59e0b" : "#000000"}
              emissiveIntensity={isNight ? 1.8 : 0}
              roughness={0.5}
            />
          </mesh>
        );
      })}

      {/* Octagonal Tiled Hip Roof */}
      <mesh position={[0, 7.72, 0]} rotation={[0, Math.PI / 8, 0]} castShadow>
        <coneGeometry args={[0.96, 0.42, 8]} />
        <meshStandardMaterial
          map={textures.roofTileMap}
          bumpMap={textures.roofTileBump}
          bumpScale={0.03}
          color={isNight ? "#9e6b58" : "#f0d3c2"}
          roughness={0.76}
        />
      </mesh>

      {/* Golden Spire Base & Metallic Flagpole */}
      <mesh position={[0, 7.98, 0]} castShadow>
        <sphereGeometry args={[0.1, 14, 14]} />
        <meshStandardMaterial color="#d4a04a" metalness={0.65} roughness={0.3} />
      </mesh>
      <mesh position={[0, 8.95, 0]} castShadow>
        <cylinderGeometry args={[0.028, 0.042, 2.0, 12]} />
        <meshStandardMaterial color="#e5e7eb" metalness={0.78} roughness={0.22} />
      </mesh>
      <mesh position={[0, 9.98, 0]}>
        <sphereGeometry args={[0.06, 12, 12]} />
        <meshStandardMaterial color="#facc15" metalness={0.7} roughness={0.25} />
      </mesh>

      {/* Smoothly Rippling Vietnam Flag */}
      <WavingFlag
        position={[0, 9.48, 0]}
        flagMap={textures.vietnamFlagMap}
      />
    </group>
  );
}

/**
 * ĐỀN TRẦN — Front-left heritage courtyard (-6.0, 0, 7.65)
 * Enclosed tiled courtyard, Main Hall with 2-tier curved Vietnamese mái đao roof,
 * flanking pavilions, ornate 3-arch Tam Quan Gate, stone incense cauldron & warm lanterns.
 */
export function DenTranTemple({ isNight, textures }: LandmarkProps) {
  const templeGeos = useMemo(() => {
    const mainLowerRoof = createCurvedVietnameseRoofGeometry(2.65, 3.95, 0.56, 2.15, 0.22);
    const mainUpperRoof = createCurvedVietnameseRoofGeometry(1.75, 2.75, 0.52, 1.45, 0.2);
    const sideHallRoof = createCurvedVietnameseRoofGeometry(1.45, 2.3, 0.42, 1.35, 0.14);
    const gateMainRoof = createCurvedVietnameseRoofGeometry(1.25, 2.45, 0.36, 1.35, 0.14);
    const gateTopRoof = createCurvedVietnameseRoofGeometry(0.95, 1.45, 0.34, 0.72, 0.14);
    const centerArch = createArchNicheGeometry(0.68, 0.96, 0.42);
    const sideArch = createArchNicheGeometry(0.42, 0.68, 0.42);

    return {
      mainLowerRoof,
      mainUpperRoof,
      sideHallRoof,
      gateMainRoof,
      gateTopRoof,
      centerArch,
      sideArch,
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(templeGeos).forEach((g) => g.dispose());
    };
  }, [templeGeos]);

  const roofTint = isNight ? "#a46a55" : "#f5d7c6";
  const creamWall = isNight ? "#948470" : "#e3d3bc";
  const woodColor = isNight ? "#4b2214" : "#6c2f1b";
  const stoneColor = isNight ? "#8a8074" : "#d8ccba";
  const lanternEmissive = isNight ? 2.6 : 1.5;

  return (
    <group position={[-5.95, 0, 7.65]}>
      {/* Warm Stone Courtyard Platform */}
      <mesh position={[0, 0.055, 0]} receiveShadow>
        <boxGeometry args={[5.35, 0.11, 6.45]} />
        <meshStandardMaterial
          map={textures.stonePaveMap}
          bumpMap={textures.stonePaveBump}
          bumpScale={0.015}
          color={isNight ? "#887966" : "#dfc7ad"}
          roughness={0.86}
        />
      </mesh>

      {/* Low Plastered Perimeter Courtyard Walls with Terracotta Coping */}
      {/* Back wall (-X) */}
      <mesh position={[-2.58, 0.34, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.16, 0.48, 6.35]} />
        <meshStandardMaterial color={creamWall} roughness={0.86} />
      </mesh>
      <mesh position={[-2.58, 0.6, 0]} castShadow>
        <boxGeometry args={[0.26, 0.07, 6.42]} />
        <meshStandardMaterial color={roofTint} roughness={0.78} />
      </mesh>

      {/* Front-left cutaway wall (+Z) */}
      <mesh position={[0, 0.34, 3.12]} castShadow receiveShadow>
        <boxGeometry args={[5.25, 0.48, 0.16]} />
        <meshStandardMaterial color={creamWall} roughness={0.86} />
      </mesh>
      <mesh position={[0, 0.6, 3.12]} castShadow>
        <boxGeometry args={[5.32, 0.07, 0.26]} />
        <meshStandardMaterial color={roofTint} roughness={0.78} />
      </mesh>

      {/* North lakeside wall (-Z) */}
      <mesh position={[-0.3, 0.34, -3.12]} castShadow receiveShadow>
        <boxGeometry args={[4.65, 0.48, 0.16]} />
        <meshStandardMaterial color={creamWall} roughness={0.86} />
      </mesh>
      <mesh position={[-0.3, 0.6, -3.12]} castShadow>
        <boxGeometry args={[4.72, 0.07, 0.26]} />
        <meshStandardMaterial color={roofTint} roughness={0.78} />
      </mesh>

      {/* === MAIN TEMPLE HALL (CHÍNH ĐIỆN) === */}
      <group position={[-1.22, 0.11, -0.05]}>
        {/* Raised 2-tier Stone Plinth */}
        <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.35, 0.24, 3.55]} />
          <meshStandardMaterial color={stoneColor} roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.27, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.15, 0.08, 3.35]} />
          <meshStandardMaterial color="#c8baa6" roughness={0.82} />
        </mesh>

        {/* Front Stone Steps facing Courtyard (+X) */}
        {[0, 1, 2].map((s) => (
          <mesh
            key={`step-${s}`}
            position={[1.18 + s * 0.14, 0.22 - s * 0.075, 0]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[0.16, 0.08, 1.1]} />
            <meshStandardMaterial color={stoneColor} roughness={0.84} />
          </mesh>
        ))}

        {/* Dark Lacquered Inner Sanctuary Core */}
        <mesh position={[-0.14, 0.78, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.55, 0.96, 2.72]} />
          <meshStandardMaterial color={woodColor} roughness={0.76} />
        </mesh>

        {/* Warm Lit Interior Doorway Glow */}
        <mesh position={[0.64, 0.72, 0]}>
          <boxGeometry args={[0.04, 0.68, 1.15]} />
          <meshStandardMaterial
            color="#f59e0b"
            emissive="#ea580c"
            emissiveIntensity={isNight ? 1.5 : 0.45}
            roughness={0.5}
          />
        </mesh>

        {/* Front Verandah Columns */}
        {[-1.3, -0.65, 0.65, 1.3].map((cz, i) => (
          <group key={`col-${i}`} position={[0.88, 0.31, cz]}>
            <mesh position={[0, 0.05, 0]}>
              <cylinderGeometry args={[0.09, 0.1, 0.1, 10]} />
              <meshStandardMaterial color={stoneColor} roughness={0.8} />
            </mesh>
            <mesh position={[0, 0.5, 0]} castShadow>
              <cylinderGeometry args={[0.065, 0.072, 0.9, 10]} />
              <meshStandardMaterial color="#7c2d12" roughness={0.68} />
            </mesh>
          </group>
        ))}

        {/* Lower Curved Vietnamese Roof Tier */}
        <mesh
          geometry={templeGeos.mainLowerRoof}
          position={[0.04, 1.18, 0]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial
            map={textures.roofTileMap}
            bumpMap={textures.roofTileBump}
            bumpScale={0.035}
            color={roofTint}
            roughness={0.74}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Upper Clerestory Neck */}
        <mesh position={[0.04, 1.62, 0]} castShadow>
          <boxGeometry args={[1.25, 0.32, 2.05]} />
          <meshStandardMaterial color={woodColor} roughness={0.78} />
        </mesh>

        {/* Upper Curved Vietnamese Roof Tier */}
        <mesh
          geometry={templeGeos.mainUpperRoof}
          position={[0.04, 1.72, 0]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial
            map={textures.roofTileMap}
            bumpMap={textures.roofTileBump}
            bumpScale={0.035}
            color={roofTint}
            roughness={0.72}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Sculpted Ridge Beam + Finials */}
        <mesh position={[0.04, 2.26, 0]} castShadow>
          <boxGeometry args={[0.1, 0.11, 1.56]} />
          <meshStandardMaterial color="#e0c7a6" roughness={0.7} />
        </mesh>
        {[-0.76, 0.76].map((rz, idx) => (
          <mesh key={`fin-${idx}`} position={[0.04, 2.34, rz]} castShadow>
            <boxGeometry args={[0.12, 0.14, 0.12]} />
            <meshStandardMaterial color="#e5b869" roughness={0.6} />
          </mesh>
        ))}

        {/* Warm Hanging Temple Lanterns under Eaves */}
        {[-0.95, -0.35, 0.35, 0.95].map((lz, idx) => (
          <mesh key={`ml-${idx}`} position={[1.02, 1.06, lz]}>
            <sphereGeometry args={[0.075, 10, 10]} />
            <meshStandardMaterial
              color="#fde047"
              emissive="#f97316"
              emissiveIntensity={lanternEmissive}
              toneMapped={false}
            />
          </mesh>
        ))}
      </group>

      {/* === LEFT / SOUTH SIDE PAVILION (TẢ VU) === */}
      <group position={[0.28, 0.11, 2.36]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.15, 0.16, 1.95]} />
          <meshStandardMaterial color={stoneColor} roughness={0.84} />
        </mesh>
        <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.96, 0.62, 1.75]} />
          <meshStandardMaterial color={creamWall} roughness={0.84} />
        </mesh>
        <mesh
          geometry={templeGeos.sideHallRoof}
          position={[0, 0.74, 0]}
          castShadow
        >
          <meshStandardMaterial
            map={textures.roofTileMap}
            bumpMap={textures.roofTileBump}
            bumpScale={0.03}
            color={roofTint}
            roughness={0.75}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>

      {/* === RIGHT / NORTH SIDE PAVILION (HỮU VU) === */}
      <group position={[0.28, 0.11, -2.35]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.15, 0.16, 1.95]} />
          <meshStandardMaterial color={stoneColor} roughness={0.84} />
        </mesh>
        <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.96, 0.62, 1.75]} />
          <meshStandardMaterial color={creamWall} roughness={0.84} />
        </mesh>
        <mesh
          geometry={templeGeos.sideHallRoof}
          position={[0, 0.74, 0]}
          castShadow
        >
          <meshStandardMaterial
            map={textures.roofTileMap}
            bumpMap={textures.roofTileBump}
            bumpScale={0.03}
            color={roofTint}
            roughness={0.75}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>

      {/* === STONE INCENSE CAULDRON (LƯ HƯƠNG) === */}
      <group position={[0.55, 0.11, -0.05]}>
        <mesh position={[0, 0.08, 0]} castShadow>
          <cylinderGeometry args={[0.24, 0.28, 0.16, 12]} />
          <meshStandardMaterial color={stoneColor} roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.28, 0]} castShadow>
          <cylinderGeometry args={[0.19, 0.14, 0.26, 12]} />
          <meshStandardMaterial color="#b9aa96" roughness={0.8} />
        </mesh>
      </group>

      {/* === ORNATE TAM QUAN TRIPLE GATE (CỔNG TAM QUAN) === */}
      <group position={[2.12, 0.11, 0.05]}>
        {/* Gate Plinth */}
        <mesh position={[0, 0.05, 0]} receiveShadow>
          <boxGeometry args={[0.85, 0.1, 2.75]} />
          <meshStandardMaterial color={stoneColor} roughness={0.84} />
        </mesh>

        {/* 4 Cream-Plaster Pillars */}
        {[-1.12, -0.46, 0.46, 1.12].map((pz, idx) => {
          const isCenter = idx === 1 || idx === 2;
          const h = isCenter ? 1.38 : 1.05;
          return (
            <group key={`gp-${idx}`} position={[0, 0.1, pz]}>
              <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
                <boxGeometry args={[0.42, h, 0.26]} />
                <meshStandardMaterial color={creamWall} roughness={0.84} />
              </mesh>
              <mesh position={[0, 0.06, 0]}>
                <boxGeometry args={[0.48, 0.12, 0.32]} />
                <meshStandardMaterial color={stoneColor} roughness={0.8} />
              </mesh>
            </group>
          );
        })}

        {/* Upper Lintels above the 3 Arches */}
        <mesh position={[0, 1.16, 0]} castShadow>
          <boxGeometry args={[0.46, 0.36, 2.48]} />
          <meshStandardMaterial color={creamWall} roughness={0.84} />
        </mesh>
        <mesh position={[0, 1.56, 0]} castShadow>
          <boxGeometry args={[0.48, 0.32, 1.18]} />
          <meshStandardMaterial color={creamWall} roughness={0.84} />
        </mesh>

        {/* Dark Arch Accent Depth inside 3 Portals */}
        <mesh
          geometry={templeGeos.centerArch}
          position={[0, 0.12, 0]}
          rotation={[0, Math.PI / 2, 0]}
        >
          <meshStandardMaterial color="#3b251c" roughness={0.9} />
        </mesh>
        {[-0.79, 0.79].map((az, i) => (
          <mesh
            key={`sa-${i}`}
            geometry={templeGeos.sideArch}
            position={[0, 0.12, az]}
            rotation={[0, Math.PI / 2, 0]}
          >
            <meshStandardMaterial color="#3b251c" roughness={0.9} />
          </mesh>
        ))}

        {/* 2-Tier Curved Tam Quan Roofs */}
        <mesh
          geometry={templeGeos.gateMainRoof}
          position={[0, 1.28, 0]}
          castShadow
        >
          <meshStandardMaterial
            map={textures.roofTileMap}
            bumpMap={textures.roofTileBump}
            bumpScale={0.03}
            color={roofTint}
            roughness={0.74}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh
          geometry={templeGeos.gateTopRoof}
          position={[0, 1.66, 0]}
          castShadow
        >
          <meshStandardMaterial
            map={textures.roofTileMap}
            bumpMap={textures.roofTileBump}
            bumpScale={0.03}
            color={roofTint}
            roughness={0.74}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Gate Lanterns */}
        {[-1.25, 1.25].map((lz, idx) => (
          <group key={`gl-${idx}`} position={[0.46, 0.1, lz]}>
            <mesh position={[0, 0.34, 0]} castShadow>
              <cylinderGeometry args={[0.03, 0.04, 0.68, 8]} />
              <meshStandardMaterial color="#3f3f46" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.72, 0]}>
              <sphereGeometry args={[0.085, 10, 10]} />
              <meshStandardMaterial
                color="#fef08a"
                emissive="#f59e0b"
                emissiveIntensity={lanternEmissive}
              />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

/**
 * CẦU ĐÒ QUAN — Twin-span white parabolic arch bridge spanning Sông Đào
 * Along Main Boulevard (z = -0.55), from x = 5.75 to x = 10.35.
 */
export function DoQuanBridge({ isNight, textures }: LandmarkProps) {
  const bridgeGeos = useMemo(() => {
    const makeArchTube = (xStart: number, xEnd: number, peakH: number) => {
      const mid = (xStart + xEnd) / 2;
      const span = xEnd - xStart;
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 20; i++) {
        const u = i / 20; // 0..1
        const x = xStart + u * span;
        const archY = 0.22 + 4 * u * (1 - u) * peakH;
        pts.push(new THREE.Vector3(x, archY, 0));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      return {
        tube: new THREE.TubeGeometry(curve, 32, 0.085, 12, false),
        mid,
        span,
      };
    };

    const span1 = makeArchTube(-2.22, -0.04, 0.92);
    const span2 = makeArchTube(0.04, 2.22, 0.92);

    return {
      arch1: span1.tube,
      arch2: span2.tube,
    };
  }, []);

  useEffect(() => {
    return () => {
      bridgeGeos.arch1.dispose();
      bridgeGeos.arch2.dispose();
    };
  }, [bridgeGeos]);

  const whiteSteel = isNight ? "#cbd5e1" : "#f5f3ee";
  const concreteColor = isNight ? "#64748b" : "#cfc7ba";
  const deckRoadColor = isNight ? "#4b5563" : "#96989f";
  const lampGlow = isNight ? 2.8 : 1.1;

  // Vertical suspender rods along each span
  const suspenderOffsets = [-1.75, -1.35, -0.95, -0.55, 0.55, 0.95, 1.35, 1.75];

  const getArchYAt = (x: number) => {
    const localU =
      x < 0 ? (x + 2.22) / 2.18 : (x - 0.04) / 2.18;
    const clamped = Math.max(0, Math.min(1, localU));
    return 0.22 + 4 * clamped * (1 - clamped) * 0.92;
  };

  return (
    <group position={[8.05, 0.05, -0.55]}>
      {/* Main Road Deck Slab */}
      <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.68, 0.22, 2.12]} />
        <meshStandardMaterial color={concreteColor} roughness={0.78} />
      </mesh>
      {/* Asphalt Roadway on Bridge */}
      <mesh
        position={[0, 0.256, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[4.68, 1.56]} />
        <meshStandardMaterial
          map={textures.asphaltMap}
          color={deckRoadColor}
          roughness={0.88}
        />
      </mesh>
      {/* Center Dashed Line on Bridge */}
      {[-1.6, -0.8, 0, 0.8, 1.6].map((dx, i) => (
        <mesh
          key={`bd-${i}`}
          position={[dx, 0.262, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[0.42, 0.055]} />
          <meshStandardMaterial color="#f1ede4" roughness={0.85} />
        </mesh>
      ))}

      {/* Both Side Pedestrian Curbs, Railings & Twin Parabolic White Arches */}
      {[-0.96, 0.96].map((sideZ, sIdx) => (
        <group key={`side-${sIdx}`} position={[0, 0, sideZ]}>
          {/* Pedestrian Sidewalk Curb */}
          <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
            <boxGeometry args={[4.68, 0.1, 0.24]} />
            <meshStandardMaterial color={whiteSteel} roughness={0.62} />
          </mesh>
          {/* Side Railing Top Bar */}
          <mesh position={[0, 0.46, 0]} castShadow>
            <boxGeometry args={[4.62, 0.045, 0.06]} />
            <meshStandardMaterial color={whiteSteel} roughness={0.5} />
          </mesh>

          {/* Twin Consecutive White Parabolic Arches */}
          <mesh geometry={bridgeGeos.arch1} castShadow>
            <meshStandardMaterial
              color={whiteSteel}
              roughness={0.42}
              metalness={0.12}
              emissive={isNight ? "#38bdf8" : "#000000"}
              emissiveIntensity={isNight ? 0.32 : 0}
            />
          </mesh>
          <mesh geometry={bridgeGeos.arch2} castShadow>
            <meshStandardMaterial
              color={whiteSteel}
              roughness={0.42}
              metalness={0.12}
              emissive={isNight ? "#38bdf8" : "#000000"}
              emissiveIntensity={isNight ? 0.32 : 0}
            />
          </mesh>

          {/* Vertical Suspender Hangers */}
          {suspenderOffsets.map((hx, hIdx) => {
            const topY = getArchYAt(hx);
            const len = Math.max(0.12, topY - 0.28);
            return (
              <mesh key={`h-${hIdx}`} position={[hx, 0.28 + len / 2, 0]}>
                <cylinderGeometry args={[0.018, 0.018, len, 6]} />
                <meshStandardMaterial color="#e2e8f0" roughness={0.5} />
              </mesh>
            );
          })}

          {/* Bridge Streetlamps */}
          {[-2.15, 0, 2.15].map((lx, lIdx) => (
            <group key={`bl-${lIdx}`} position={[lx, 0.33, 0]}>
              <mesh position={[0, 0.36, 0]}>
                <cylinderGeometry args={[0.02, 0.028, 0.72, 6]} />
                <meshStandardMaterial color="#475569" roughness={0.55} />
              </mesh>
              <mesh position={[0, 0.74, 0]}>
                <sphereGeometry args={[0.068, 10, 10]} />
                <meshStandardMaterial
                  color="#fef9c3"
                  emissive="#f59e0b"
                  emissiveIntensity={lampGlow}
                />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* Overhead Lateral Cross-Bracing Struts connecting Left & Right Arches */}
      {[-1.55, -1.13, -0.71, 0.71, 1.13, 1.55].map((bx, idx) => (
        <mesh
          key={`brace-${idx}`}
          position={[bx, getArchYAt(bx) - 0.02, 0]}
          castShadow
        >
          <boxGeometry args={[0.055, 0.05, 1.92]} />
          <meshStandardMaterial color={whiteSteel} roughness={0.45} />
        </mesh>
      ))}

      {/* Central Concrete River Pier + Bank Abutments */}
      <mesh position={[0, -0.68, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.42, 1.52, 2.25]} />
        <meshStandardMaterial color={concreteColor} roughness={0.85} />
      </mesh>
      {/* Rounded Cutwater Nose on Central Pier */}
      {[-1.12, 1.12].map((pz, idx) => (
        <mesh key={`nose-${idx}`} position={[0, -0.68, pz]} castShadow>
          <cylinderGeometry args={[0.21, 0.24, 1.52, 12]} />
          <meshStandardMaterial color={concreteColor} roughness={0.85} />
        </mesh>
      ))}

      {/* End Abutment Piers on Both Banks */}
      {[-2.24, 2.24].map((ax, idx) => (
        <mesh key={`abut-${idx}`} position={[ax, -0.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.38, 1.05, 2.3]} />
          <meshStandardMaterial color={concreteColor} roughness={0.85} />
        </mesh>
      ))}
    </group>
  );
}
