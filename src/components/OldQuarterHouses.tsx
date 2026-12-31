"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { DioramaTextureSet } from "@/lib/dioramaTextures";

interface OldQuarterHousesProps {
  isNight: boolean;
  textures: DioramaTextureSet;
}

type RoofStyle = "gable" | "flat" | "hip";

interface HouseSpec {
  id: string;
  x: number;
  z: number;
  w: number; // frontage width (local X)
  h: number; // wall height
  d: number; // depth (local Z)
  rotY: number; // front facade faces local +Z
  wallColor: string;
  roofColor: string;
  roofStyle: RoofStyle;
  awningColor?: string;
  shutterColor?: string;
  hasBalcony?: boolean;
  floors: 2 | 3;
}

/**
 * Left Old Quarter row along the top-left cutaway edge (x ≈ -10.72),
 * facing +X (rotY = +PI/2) toward Den Tran and Ho Vi Xuyen.
 */
const LEFT_HOUSES: HouseSpec[] = [
  {
    id: "l1",
    x: -10.72,
    z: 1.55,
    w: 1.28,
    h: 1.92,
    d: 1.82,
    rotY: Math.PI / 2,
    wallColor: "#efe1c6",
    roofColor: "#c5563b",
    roofStyle: "flat",
    awningColor: "#3d6b5e",
    shutterColor: "#48685c",
    hasBalcony: true,
    floors: 3,
  },
  {
    id: "l2",
    x: -10.78,
    z: 2.86,
    w: 1.28,
    h: 1.58,
    d: 1.72,
    rotY: Math.PI / 2,
    wallColor: "#e8c48d",
    roofColor: "#b8492f",
    roofStyle: "gable",
    awningColor: "#b4432c",
    shutterColor: "#5b3b28",
    floors: 2,
  },
  {
    id: "l3",
    x: -10.74,
    z: 4.18,
    w: 1.3,
    h: 1.82,
    d: 1.78,
    rotY: Math.PI / 2,
    wallColor: "#f2e6d3",
    roofColor: "#cb5a3e",
    roofStyle: "gable",
    awningColor: "#5c7a62",
    shutterColor: "#466353",
    hasBalcony: true,
    floors: 3,
  },
  {
    id: "l4",
    x: -10.8,
    z: 5.48,
    w: 1.24,
    h: 1.44,
    d: 1.68,
    rotY: Math.PI / 2,
    wallColor: "#ead3ad",
    roofColor: "#a84129",
    roofStyle: "gable",
    awningColor: "#c25838",
    shutterColor: "#5d3b27",
    floors: 2,
  },
  {
    id: "l5",
    x: -10.74,
    z: 6.76,
    w: 1.26,
    h: 1.76,
    d: 1.78,
    rotY: Math.PI / 2,
    wallColor: "#dce2d4",
    roofColor: "#bf4f34",
    roofStyle: "gable",
    awningColor: "#3f6559",
    shutterColor: "#3f6559",
    hasBalcony: true,
    floors: 3,
  },
  {
    id: "l6",
    x: -10.78,
    z: 8.06,
    w: 1.28,
    h: 1.48,
    d: 1.72,
    rotY: Math.PI / 2,
    wallColor: "#f1dfc2",
    roofColor: "#b4472e",
    roofStyle: "gable",
    awningColor: "#b54830",
    shutterColor: "#633f2b",
    floors: 2,
  },
  {
    id: "l7",
    x: -10.74,
    z: 9.36,
    w: 1.26,
    h: 1.68,
    d: 1.78,
    rotY: Math.PI / 2,
    wallColor: "#e6ebe8",
    roofColor: "#c6573b",
    roofStyle: "flat",
    awningColor: "#46685e",
    shutterColor: "#425f58",
    hasBalcony: true,
    floors: 2,
  },
  {
    id: "l8",
    x: -10.76,
    z: 10.68,
    w: 1.32,
    h: 1.42,
    d: 1.74,
    rotY: Math.PI / 2,
    wallColor: "#ebd2a8",
    roofColor: "#b84b31",
    roofStyle: "gable",
    awningColor: "#a83d27",
    shutterColor: "#5e3c28",
    floors: 2,
  },
];

/**
 * Right Old Quarter block tucked between Cross Blvd (x = -0.55),
 * Riverside Blvd (x = +4.45), and Main Blvd (z = -0.55).
 * Features the iconic warm ochre corner shophouse at the front intersection!
 */
const RIGHT_HOUSES: HouseSpec[] = [
  // Front-left iconic ochre corner shophouse facing Main Blvd (+Z)
  {
    id: "r-corner",
    x: 1.38,
    z: -2.42,
    w: 1.34,
    h: 1.72,
    d: 1.24,
    rotY: 0,
    wallColor: "#eab86d",
    roofColor: "#bf4c32",
    roofStyle: "hip",
    awningColor: "#9f3b26",
    shutterColor: "#4c6a5b",
    hasBalcony: true,
    floors: 2,
  },
  // Front-right shophouse facing Main Blvd (+Z)
  {
    id: "r-front2",
    x: 2.74,
    z: -2.42,
    w: 1.28,
    h: 1.9,
    d: 1.22,
    rotY: 0,
    wallColor: "#efe4d0",
    roofColor: "#c8583c",
    roofStyle: "gable",
    awningColor: "#3e695c",
    shutterColor: "#3e695c",
    hasBalcony: true,
    floors: 3,
  },

  // West row of Right Block facing Cross Blvd (-X, toward Cot Co)
  {
    id: "rw1",
    x: 1.32,
    z: -3.76,
    w: 1.26,
    h: 1.88,
    d: 1.18,
    rotY: -Math.PI / 2,
    wallColor: "#d9e4d7",
    roofColor: "#bd4d33",
    roofStyle: "gable",
    awningColor: "#426c5e",
    shutterColor: "#3e6357",
    hasBalcony: true,
    floors: 3,
  },
  {
    id: "rw2",
    x: 1.32,
    z: -5.06,
    w: 1.26,
    h: 1.56,
    d: 1.18,
    rotY: -Math.PI / 2,
    wallColor: "#f0dec0",
    roofColor: "#c7583b",
    roofStyle: "gable",
    awningColor: "#b4462e",
    shutterColor: "#5c3b28",
    floors: 2,
  },
  // Slight setback at rw3 to create an organic courtyard pocket
  {
    id: "rw3",
    x: 1.24,
    z: -6.42,
    w: 1.22,
    h: 1.72,
    d: 1.04,
    rotY: -Math.PI / 2,
    wallColor: "#e8ca97",
    roofColor: "#b0442c",
    roofStyle: "flat",
    awningColor: "#4e7262",
    shutterColor: "#4e7262",
    hasBalcony: true,
    floors: 2,
  },
  {
    id: "rw4",
    x: 1.32,
    z: -7.78,
    w: 1.28,
    h: 1.94,
    d: 1.18,
    rotY: -Math.PI / 2,
    wallColor: "#f4e8d5",
    roofColor: "#c25237",
    roofStyle: "gable",
    awningColor: "#a84029",
    shutterColor: "#5d3b28",
    hasBalcony: true,
    floors: 3,
  },
  {
    id: "rw5",
    x: 1.32,
    z: -9.12,
    w: 1.3,
    h: 1.58,
    d: 1.18,
    rotY: -Math.PI / 2,
    wallColor: "#ebd2aa",
    roofColor: "#b74a30",
    roofStyle: "gable",
    awningColor: "#3f6559",
    shutterColor: "#446559",
    floors: 2,
  },
  {
    id: "rw6",
    x: 1.34,
    z: -10.52,
    w: 1.36,
    h: 1.78,
    d: 1.2,
    rotY: -Math.PI / 2,
    wallColor: "#e5e8e6",
    roofColor: "#c45439",
    roofStyle: "flat",
    shutterColor: "#4a5f58",
    floors: 3,
  },

  // East row of Right Block facing Riverside Blvd (+X, toward Song Dao)
  {
    id: "re1",
    x: 2.74,
    z: -3.76,
    w: 1.26,
    h: 1.62,
    d: 1.16,
    rotY: Math.PI / 2,
    wallColor: "#f2e1c4",
    roofColor: "#b8492f",
    roofStyle: "gable",
    awningColor: "#b8492f",
    shutterColor: "#5b3b28",
    floors: 2,
  },
  {
    id: "re2",
    x: 2.74,
    z: -5.06,
    w: 1.26,
    h: 1.84,
    d: 1.16,
    rotY: Math.PI / 2,
    wallColor: "#e8cb99",
    roofColor: "#c7583b",
    roofStyle: "gable",
    awningColor: "#446c5f",
    shutterColor: "#446c5f",
    hasBalcony: true,
    floors: 3,
  },
  {
    id: "re3",
    x: 2.76,
    z: -6.42,
    w: 1.24,
    h: 1.52,
    d: 1.12,
    rotY: Math.PI / 2,
    wallColor: "#f3e7d4",
    roofColor: "#b2462d",
    roofStyle: "gable",
    awningColor: "#9f3b26",
    shutterColor: "#5c3b28",
    floors: 2,
  },
  {
    id: "re4",
    x: 2.74,
    z: -7.78,
    w: 1.28,
    h: 1.72,
    d: 1.16,
    rotY: Math.PI / 2,
    wallColor: "#dce4d9",
    roofColor: "#c45439",
    roofStyle: "gable",
    awningColor: "#3e6559",
    shutterColor: "#3e6559",
    hasBalcony: true,
    floors: 2,
  },
  {
    id: "re5",
    x: 2.74,
    z: -9.12,
    w: 1.3,
    h: 1.92,
    d: 1.16,
    rotY: Math.PI / 2,
    wallColor: "#f1dfc2",
    roofColor: "#b94a30",
    roofStyle: "gable",
    awningColor: "#b4432c",
    shutterColor: "#633f2b",
    hasBalcony: true,
    floors: 3,
  },
  {
    id: "re6",
    x: 2.72,
    z: -10.52,
    w: 1.34,
    h: 1.58,
    d: 1.18,
    rotY: Math.PI / 2,
    wallColor: "#ead0a3",
    roofColor: "#c5573c",
    roofStyle: "hip",
    awningColor: "#426a5d",
    shutterColor: "#426a5d",
    floors: 2,
  },
];

const ALL_HOUSES: HouseSpec[] = [...LEFT_HOUSES, ...RIGHT_HOUSES];

/** Builds a crisp unit triangular prism for 2-slope Vietnamese gable roofs (ridge along local X) */
function createUnitGableGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.54, 0);
  shape.lineTo(0.54, 0);
  shape.lineTo(0, 0.52);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 1.06,
    bevelEnabled: false,
  });
  geo.translate(0, 0, -0.53);
  geo.rotateY(Math.PI / 2); // ridge now runs along local X (parallel to street frontage)
  geo.computeVertexNormals();
  return geo;
}

/** Builds a crisp triangular firewall gable cap (slightly taller than roof edge) */
function createUnitFirewallGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.5, 0);
  shape.lineTo(0.5, 0);
  shape.lineTo(0, 0.56);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.08,
    bevelEnabled: false,
  });
  geo.translate(0, 0, -0.04);
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

export function OldQuarterHouses({ isNight, textures }: OldQuarterHousesProps) {
  const sharedGeos = useMemo(() => {
    return {
      gable: createUnitGableGeometry(),
      firewall: createUnitFirewallGeometry(),
    };
  }, []);

  useEffect(() => {
    return () => {
      sharedGeos.gable.dispose();
      sharedGeos.firewall.dispose();
    };
  }, [sharedGeos]);

  const nightWallShade = isNight ? 0.65 : 1.0;

  return (
    <group>
      {/* Stone foundation pad under Left Old Quarter row */}
      <mesh position={[-10.75, 0.02, 6.1]} receiveShadow>
        <boxGeometry args={[2.25, 0.04, 10.6]} />
        <meshStandardMaterial
          map={textures.stonePaveMap}
          color={isNight ? "#6e655c" : "#d8cbb8"}
          roughness={0.88}
        />
      </mesh>

      {/* Stone foundation pad under Right Old Quarter block */}
      <mesh position={[2.02, 0.02, -6.5]} receiveShadow>
        <boxGeometry args={[2.86, 0.04, 9.7]} />
        <meshStandardMaterial
          map={textures.stonePaveMap}
          color={isNight ? "#6e655c" : "#d8cbb8"}
          roughness={0.88}
        />
      </mesh>

      {ALL_HOUSES.map((house) => {
        const wallCol = new THREE.Color(house.wallColor).multiplyScalar(
          nightWallShade,
        );
        // Keep roof tint warm & bright so it doesn't double-darken roofTileMap
        const roofCol = new THREE.Color(house.roofColor)
          .lerp(new THREE.Color("#f7dfd0"), 0.52)
          .multiplyScalar(isNight ? 0.7 : 1.0);
        const floorLevels =
          house.floors === 3 ? [0.46, 0.76] : [0.62];

        return (
          <group
            key={house.id}
            position={[house.x, 0.04, house.z]}
            rotation={[0, house.rotY, 0]}
          >
            {/* Main Building Plaster Body */}
            <mesh position={[0, house.h / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[house.w, house.h, house.d]} />
              <meshStandardMaterial color={wallCol} roughness={0.86} />
            </mesh>

            {/* Horizontal Plaster Cornice Belt (Phào chỉ) */}
            <mesh position={[0, house.h - 0.04, 0]} castShadow>
              <boxGeometry args={[house.w + 0.06, 0.07, house.d + 0.06]} />
              <meshStandardMaterial color="#e8decb" roughness={0.82} />
            </mesh>
            <mesh position={[0, 0.62, house.d / 2 + 0.015]}>
              <boxGeometry args={[house.w + 0.04, 0.05, 0.04]} />
              <meshStandardMaterial color="#e5dac7" roughness={0.84} />
            </mesh>

            {/* Ground-floor Recessed Shopfront & Warm Interior */}
            <mesh position={[0, 0.28, house.d / 2 + 0.012]}>
              <planeGeometry args={[house.w * 0.68, 0.5]} />
              <meshStandardMaterial
                color={isNight ? "#f59e0b" : "#3a2920"}
                emissive={isNight ? "#ea580c" : "#000000"}
                emissiveIntensity={isNight ? 1.15 : 0}
                roughness={0.7}
              />
            </mesh>

            {/* Slanted Fabric Shopfront Awning */}
            {house.awningColor && (
              <mesh
                position={[0, 0.55, house.d / 2 + 0.14]}
                rotation={[0.42, 0, 0]}
                castShadow
              >
                <boxGeometry args={[house.w * 0.86, 0.045, 0.3]} />
                <meshStandardMaterial
                  color={house.awningColor}
                  roughness={0.78}
                />
              </mesh>
            )}

            {/* Upper-floor Windows with Shutters & Optional Balcony */}
            {floorLevels.map((frac, fIdx) => {
              const wy = house.h * frac;
              return (
                <group key={`fl-${fIdx}`} position={[0, wy, house.d / 2]}>
                  {[-0.26, 0.26].map((wx, wIdx) => (
                    <group key={`w-${wIdx}`} position={[wx * house.w, 0, 0.014]}>
                      {/* Glass pane */}
                      <mesh>
                        <planeGeometry args={[0.2, 0.28]} />
                        <meshStandardMaterial
                          color={isNight ? "#fde68a" : "#2f3e4a"}
                          emissive={isNight ? "#f59e0b" : "#000000"}
                          emissiveIntensity={isNight ? 1.35 : 0}
                          roughness={0.45}
                        />
                      </mesh>
                      {/* Pair of Wooden Shutters */}
                      {house.shutterColor && (
                        <>
                          <mesh position={[-0.13, 0, 0.008]}>
                            <boxGeometry args={[0.06, 0.29, 0.02]} />
                            <meshStandardMaterial
                              color={house.shutterColor}
                              roughness={0.8}
                            />
                          </mesh>
                          <mesh position={[0.13, 0, 0.008]}>
                            <boxGeometry args={[0.06, 0.29, 0.02]} />
                            <meshStandardMaterial
                              color={house.shutterColor}
                              roughness={0.8}
                            />
                          </mesh>
                        </>
                      )}
                    </group>
                  ))}

                  {/* Cantilevered Balcony on Upper Floor */}
                  {house.hasBalcony && fIdx === floorLevels.length - 1 && (
                    <group position={[0, -0.18, 0.12]}>
                      <mesh castShadow>
                        <boxGeometry args={[house.w * 0.78, 0.05, 0.24]} />
                        <meshStandardMaterial color="#e6dcc9" roughness={0.82} />
                      </mesh>
                      <mesh position={[0, 0.12, 0.1]}>
                        <boxGeometry args={[house.w * 0.76, 0.18, 0.03]} />
                        <meshStandardMaterial color="#475569" roughness={0.65} />
                      </mesh>
                    </group>
                  )}
                </group>
              );
            })}

            {/* === AUTHENTIC ROOF TYPES === */}
            {house.roofStyle === "gable" && (
              <group position={[0, house.h, 0]}>
                {/* 2-Slope Terracotta Tiled Roof */}
                <mesh
                  geometry={sharedGeos.gable}
                  scale={[house.w, 0.95, house.d]}
                  castShadow
                  receiveShadow
                >
                  <meshStandardMaterial
                    map={textures.roofTileMap}
                    bumpMap={textures.roofTileBump}
                    bumpScale={0.03}
                    color={roofCol}
                    roughness={0.76}
                  />
                </mesh>
                {/* Ridge Beam */}
                <mesh position={[0, 0.5, 0]} castShadow>
                  <boxGeometry args={[house.w + 0.08, 0.06, 0.08]} />
                  <meshStandardMaterial color="#e3d5be" roughness={0.78} />
                </mesh>
                {/* Flanking Stepped Firewall Gables (Tường hồi) */}
                {[-house.w / 2 + 0.02, house.w / 2 - 0.02].map((fx, fi) => (
                  <mesh
                    key={`fw-${fi}`}
                    geometry={sharedGeos.firewall}
                    position={[fx, 0, 0]}
                    scale={[1, 0.95, house.d]}
                    castShadow
                  >
                    <meshStandardMaterial color={wallCol} roughness={0.86} />
                  </mesh>
                ))}
              </group>
            )}

            {house.roofStyle === "hip" && (
              <mesh
                position={[0, house.h + 0.28, 0]}
                rotation={[0, Math.PI / 4, 0]}
                scale={[house.w * 0.82, 0.58, house.d * 0.82]}
                castShadow
              >
                <coneGeometry args={[1, 1, 4]} />
                <meshStandardMaterial
                  map={textures.roofTileMap}
                  bumpMap={textures.roofTileBump}
                  bumpScale={0.03}
                  color={roofCol}
                  roughness={0.76}
                />
              </mesh>
            )}

            {house.roofStyle === "flat" && (
              <group position={[0, house.h, 0]}>
                {/* Parapet Walls around Rooftop Terrace */}
                <mesh position={[0, 0.1, house.d / 2 - 0.05]} castShadow>
                  <boxGeometry args={[house.w, 0.2, 0.09]} />
                  <meshStandardMaterial color={wallCol} roughness={0.85} />
                </mesh>
                <mesh position={[0, 0.1, -house.d / 2 + 0.05]} castShadow>
                  <boxGeometry args={[house.w, 0.2, 0.09]} />
                  <meshStandardMaterial color={wallCol} roughness={0.85} />
                </mesh>
                <mesh position={[-house.w / 2 + 0.05, 0.1, 0]} castShadow>
                  <boxGeometry args={[0.09, 0.2, house.d]} />
                  <meshStandardMaterial color={wallCol} roughness={0.85} />
                </mesh>
                <mesh position={[house.w / 2 - 0.05, 0.1, 0]} castShadow>
                  <boxGeometry args={[0.09, 0.2, house.d]} />
                  <meshStandardMaterial color={wallCol} roughness={0.85} />
                </mesh>
                {/* Small Rooftop Staircase Penthouse */}
                <mesh position={[-house.w * 0.18, 0.24, -house.d * 0.18]} castShadow>
                  <boxGeometry args={[house.w * 0.44, 0.42, house.d * 0.42]} />
                  <meshStandardMaterial color={wallCol} roughness={0.85} />
                </mesh>
                <mesh position={[-house.w * 0.18, 0.47, -house.d * 0.18]}>
                  <boxGeometry args={[house.w * 0.5, 0.05, house.d * 0.48]} />
                  <meshStandardMaterial color={roofCol} roughness={0.78} />
                </mesh>
              </group>
            )}
          </group>
        );
      })}
    </group>
  );
}
