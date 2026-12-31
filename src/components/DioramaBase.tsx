"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { LightingMode } from "@/data/dioramaSpots";
import type { DioramaTextureSet } from "@/lib/dioramaTextures";
import {
  applyWaterThemeToMaterial,
  createWaterShaderMaterial,
} from "@/lib/waterShader";

interface DioramaBaseProps {
  isNight: boolean;
  lightingMode: LightingMode;
  textures: DioramaTextureSet;
}

const HALF = 12;
const SLAB_BOTTOM = -2.35;
const RIVER_WATER_Y = -0.24;

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Far-bank inner shoreline X coordinate as a function of Z.
 * For z < 2.0: far grassy embankment sits at x ∈ [10.15, 12.0].
 * For z ∈ [2.0, 5.4]: shoreline curves gracefully out to the x = +12 cutaway edge,
 * exposing the river cross-section around the bottom corner (+12, +12).
 */
export function getFarBankX(z: number): number {
  const t = smoothstep(1.8, 5.6, z);
  return 10.15 + t * 2.55;
}

/**
 * Sculpted top terrain elevation y(x, z):
 * - 0 on city ground and far embankment
 * - smoothly carves down to -1.38 in the Song Dao river channel
 */
export function getTerrainHeight(x: number, z: number): number {
  const nearBank = 5.9;
  const farBank = getFarBankX(z);

  if (x <= nearBank) return 0;
  if (x >= farBank) return 0;

  const dNear = smoothstep(nearBank, nearBank + 0.85, x);
  const dFar = 1 - smoothstep(farBank - 0.85, farBank, x);
  const channel = dNear * dFar;

  // Slight natural riverbed undulation
  const ripple = Math.sin(x * 0.9 + z * 0.5) * 0.04;
  return -(channel * 1.32) + ripple * channel;
}

/** Builds the sculpted top ground mesh (with riverbed coloration via vertex colors) */
function buildTerrainTopGeometry(): THREE.BufferGeometry {
  const segs = 96;
  const geo = new THREE.PlaneGeometry(HALF * 2, HALF * 2, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const grassCol = new THREE.Color("#ffffff");
  const bankSandCol = new THREE.Color("#b69b75");
  const deepBedCol = new THREE.Color("#2b4f58");
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = getTerrainHeight(x, z);
    pos.setY(i, y);

    if (y >= -0.02) {
      tmp.copy(grassCol);
    } else if (y > -0.45) {
      const k = smoothstep(-0.02, -0.45, y);
      tmp.copy(grassCol).lerp(bankSandCol, k);
    } else {
      const k = smoothstep(-0.45, -1.28, y);
      tmp.copy(bankSandCol).lerp(deepBedCol, k);
    }

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

/** Builds the 4 cutaway geological side skirts following getTerrainHeight() */
function buildCutawaySkirtsGeometry(): THREE.BufferGeometry {
  const segs = 96;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let vertOffset = 0;

  // 4 sides ordered so normals point outward
  const sides: Array<{
    getXZ: (t: number) => [number, number];
  }> = [
    // Front-left (+Z = +12): x goes -12 -> +12
    { getXZ: (t) => [-HALF + t * HALF * 2, HALF] },
    // Front-right (+X = +12): z goes +12 -> -12
    { getXZ: (t) => [HALF, HALF - t * HALF * 2] },
    // Back-right (-Z = -12): x goes +12 -> -12
    { getXZ: (t) => [HALF - t * HALF * 2, -HALF] },
    // Back-left (-X = -12): z goes -12 -> +12
    { getXZ: (t) => [-HALF, -HALF + t * HALF * 2] },
  ];

  for (const side of sides) {
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const [x, z] = side.getXZ(t);
      const topY = getTerrainHeight(x, z);

      // Top vertex
      positions.push(x, topY, z);
      const topV = 1 - (0 - topY) / (0 - SLAB_BOTTOM);
      uvs.push(t, topV);

      // Bottom vertex
      positions.push(x, SLAB_BOTTOM, z);
      uvs.push(t, 0);
    }

    for (let i = 0; i < segs; i++) {
      const a = vertOffset + i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
    vertOffset += (segs + 1) * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Builds the translucent Song Dao water surface + exposed cutaway aquarium side panes */
function buildRiverWaterGeometries() {
  // 1. Water top plane covering river zone
  const xMin = 5.88;
  const xMax = HALF;
  const zMin = -HALF;
  const zMax = HALF;
  const nx = 44;
  const nz = 72;

  const topPos: number[] = [];
  const topUvs: number[] = [];
  const topDepths: number[] = [];
  const topIdx: number[] = [];

  for (let iz = 0; iz <= nz; iz++) {
    const vz = iz / nz;
    const z = zMin + vz * (zMax - zMin);
    const farX = Math.min(xMax, getFarBankX(z) - 0.04);
    for (let ix = 0; ix <= nx; ix++) {
      const vx = ix / nx;
      const x = xMin + vx * (farX - xMin);
      const bedY = getTerrainHeight(x, z);
      const rawDepth = Math.max(0.01, RIVER_WATER_Y - bedY);
      // Also detect proximity to bridge central pier (x ≈ 8.05, z ∈ [-1.7, 0.6]) for subtle pier foam
      const dxPier = Math.abs(x - 8.05);
      const dzPier = Math.max(0, Math.abs(z + 0.55) - 1.18);
      const pierDist = Math.hypot(dxPier, dzPier);
      const depth = Math.min(rawDepth, Math.max(0.02, pierDist * 0.85));

      topPos.push(x, RIVER_WATER_Y, z);
      topUvs.push((x - xMin) / 6, (z - zMin) / 10);
      topDepths.push(depth);
    }
  }

  for (let iz = 0; iz < nz; iz++) {
    for (let ix = 0; ix < nx; ix++) {
      const a = iz * (nx + 1) + ix;
      const b = a + 1;
      const c = a + (nx + 1);
      const d = c + 1;
      topIdx.push(a, c, b);
      topIdx.push(b, c, d);
    }
  }

  const topGeo = new THREE.BufferGeometry();
  topGeo.setAttribute("position", new THREE.Float32BufferAttribute(topPos, 3));
  topGeo.setAttribute("uv", new THREE.Float32BufferAttribute(topUvs, 2));
  topGeo.setAttribute("aDepth", new THREE.Float32BufferAttribute(topDepths, 1));
  topGeo.setIndex(topIdx);
  topGeo.computeVertexNormals();

  // 2. Exposed cutaway vertical water panes along +Z, +X, and -Z edges
  const sidePos: number[] = [];
  const sideUvs: number[] = [];
  const sideIdx: number[] = [];
  let offset = 0;

  const addWaterWall = (
    count: number,
    getXZ: (t: number) => [number, number],
  ) => {
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const [x, z] = getXZ(t);
      const bedY = Math.min(RIVER_WATER_Y, getTerrainHeight(x, z) - 0.01);
      sidePos.push(x, RIVER_WATER_Y, z);
      sideUvs.push(t, 1);
      sidePos.push(x, bedY, z);
      sideUvs.push(t, 0);
    }
    for (let i = 0; i < count; i++) {
      const a = offset + i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      sideIdx.push(a, b, c);
      sideIdx.push(b, d, c);
    }
    offset += (count + 1) * 2;
  };

  // Front-left water cross-section (+Z = +12, x from 5.9 -> 12)
  addWaterWall(48, (t) => [5.9 + t * (HALF - 5.9), HALF + 0.004]);
  // Front-right water cross-section (+X = +12, z from 12 -> 3.6 where far bank meets edge)
  addWaterWall(48, (t) => [HALF + 0.004, HALF - t * (HALF - 3.4)]);
  // Back-right water cross-section (-Z = -12, x from 10.2 -> 5.9)
  addWaterWall(32, (t) => [10.18 - t * (10.18 - 5.9), -HALF - 0.004]);

  const sideGeo = new THREE.BufferGeometry();
  sideGeo.setAttribute("position", new THREE.Float32BufferAttribute(sidePos, 3));
  sideGeo.setAttribute("uv", new THREE.Float32BufferAttribute(sideUvs, 2));
  sideGeo.setIndex(sideIdx);
  sideGeo.computeVertexNormals();

  return { topGeo, sideGeo };
}

/** Organic rounded-L / kidney shape of Ho Vi Xuyen hugging Den Tran's peninsula */
function createLakeShape(expand = 0): THREE.Shape {
  const s = new THREE.Shape();
  // Coordinates in (x, -z) because ExtrudeGeometry lies in XY and we rotateX(-PI/2)
  // World z = -shapeY, so shapeY = -worldZ
  const pts: [number, number][] = [
    [-6.2 - expand, -1.65 + expand], // top-left corner near main road
    [-2.5, -1.35 + expand],
    [1.65 + expand, -1.55 + expand], // top-right corner near intersection
    [2.65 + expand, -2.6],
    [2.55 + expand, -5.2],
    [1.85 + expand, -7.35 - expand], // bottom-right corner near riverside blvd
    [0.0, -7.95 - expand],
    [-1.75 - expand, -7.65 - expand], // bottom-left near park promenade
    [-2.55 - expand, -6.55],
    [-2.35 - expand, -5.1], // curves inward around Den Tran's Tam Quan peninsula
    [-3.4, -4.35],
    [-5.55 - expand, -4.25 - expand],
    [-6.85 - expand, -3.25],
  ];

  // Build smooth closed Catmull-Rom spline sampled densely for buttery curves
  const curve = new THREE.CatmullRomCurve3(
    pts.map(([px, py]) => new THREE.Vector3(px, py, 0)),
    true,
    "centripetal",
    0.5,
  );
  const sampled = curve.getPoints(96);
  s.moveTo(sampled[0].x, sampled[0].y);
  for (let i = 1; i < sampled.length; i++) {
    s.lineTo(sampled[i].x, sampled[i].y);
  }
  s.closePath();
  return s;
}

/**
 * Builds a smooth lake mesh with an exact 0.28-unit shoreline rim ring (aDepth: 0 -> 0.45)
 * plus a clean deep interior (aDepth: 0.75) so shoreline foam hugs ONLY the stone curb
 * while the middle of Ho Vi Xuyen stays silky jewel-turquoise.
 */
function buildLakeWaterGeometry(shape: THREE.Shape): THREE.BufferGeometry {
  const N = 96;
  const pts2d = shape.getSpacedPoints(N);
  // Drop duplicate closing point
  const ring = pts2d.slice(0, N);

  // Compute signed area in shape XY to guarantee inward normal direction
  let area = 0;
  for (let i = 0; i < N; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % N];
    area += a.x * b.y - b.x * a.y;
  }
  const ccw = area > 0 ? 1 : -1;

  const insetDist = 0.32;
  const innerRing: THREE.Vector2[] = [];
  for (let i = 0; i < N; i++) {
    const prev = ring[(i - 1 + N) % N];
    const next = ring[(i + 1) % N];
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const len = Math.hypot(tx, ty) || 1;
    // Inward normal in shape XY
    const nx = (-ty / len) * ccw;
    const ny = (tx / len) * ccw;
    innerRing.push(
      new THREE.Vector2(ring[i].x + nx * insetDist, ring[i].y + ny * insetDist),
    );
  }

  // Inner cap triangulated via THREE.ShapeUtils
  const innerShape = new THREE.Shape(innerRing);
  const innerGeo = new THREE.ShapeGeometry(innerShape, 1);
  innerGeo.rotateX(-Math.PI / 2);

  const positions: number[] = [];
  const depths: number[] = [];
  const indices: number[] = [];

  // Add outer shoreline ring (0..N-1) and inner shoreline ring (N..2N-1)
  for (let i = 0; i < N; i++) {
    positions.push(ring[i].x, 0, -ring[i].y);
    depths.push(0.0);
  }
  for (let i = 0; i < N; i++) {
    positions.push(innerRing[i].x, 0, -innerRing[i].y);
    depths.push(0.55);
  }

  for (let i = 0; i < N; i++) {
    const iNext = (i + 1) % N;
    const o0 = i;
    const o1 = iNext;
    const in0 = N + i;
    const in1 = N + iNext;
    // Upward (+Y) winding
    if (ccw > 0) {
      indices.push(o0, o1, in0);
      indices.push(o1, in1, in0);
    } else {
      indices.push(o0, in0, o1);
      indices.push(o1, in0, in1);
    }
  }

  // Append inner cap triangles with smooth deep aDepth = 0.72
  const baseOffset = positions.length / 3;
  const innerPos = innerGeo.attributes.position;
  for (let i = 0; i < innerPos.count; i++) {
    positions.push(innerPos.getX(i), innerPos.getY(i), innerPos.getZ(i));
    depths.push(0.72);
  }
  const innerIdx = innerGeo.getIndex();
  if (innerIdx) {
    for (let i = 0; i < innerIdx.count; i++) {
      indices.push(baseOffset + innerIdx.getX(i));
    }
  }
  innerGeo.dispose();

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("aDepth", new THREE.Float32BufferAttribute(depths, 1));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Returns perimeter points along Ho Vi Xuyen shore in world (x, z) for railings */
function getLakeShorePoints(count: number, expand = 0.24): [number, number][] {
  const shape = createLakeShape(expand);
  const pts = shape.getSpacedPoints(count);
  return pts.map((p) => [p.x, -p.y]);
}

function ZebraCrosswalk({
  position,
  rotationY = 0,
  width = 1.35,
  stripes = 5,
}: {
  position: [number, number, number];
  rotationY?: number;
  width?: number;
  stripes?: number;
}) {
  const step = width / stripes;
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {Array.from({ length: stripes }).map((_, i) => {
        const offset = -width / 2 + step * (i + 0.5);
        return (
          <mesh
            key={i}
            position={[offset, 0.038, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            receiveShadow
          >
            <planeGeometry args={[step * 0.52, 0.58]} />
            <meshStandardMaterial color="#f1ede4" roughness={0.85} />
          </mesh>
        );
      })}
    </group>
  );
}

export function DioramaBase({
  isNight,
  lightingMode,
  textures,
}: DioramaBaseProps) {
  const lakeWaterRef = useRef<THREE.Mesh>(null);
  const riverTopRef = useRef<THREE.Mesh>(null);
  const railPostRef = useRef<THREE.InstancedMesh>(null);

  const riverWaterMat = useMemo(
    () =>
      createWaterShaderMaterial("sunset", {
        waveAmp: 1.0,
        foamStrength: 0.52,
      }),
    [],
  );

  const lakeWaterMat = useMemo(
    () =>
      createWaterShaderMaterial("sunset", {
        waveAmp: 0.55,
        foamStrength: 0.42,
      }),
    [],
  );

  useEffect(() => {
    applyWaterThemeToMaterial(riverWaterMat, lightingMode);
    applyWaterThemeToMaterial(lakeWaterMat, lightingMode);
  }, [lightingMode, riverWaterMat, lakeWaterMat]);

  useEffect(() => {
    return () => {
      riverWaterMat.dispose();
      lakeWaterMat.dispose();
    };
  }, [riverWaterMat, lakeWaterMat]);

  const geometries = useMemo(() => {
    const terrainTop = buildTerrainTopGeometry();
    const cutawaySkirts = buildCutawaySkirtsGeometry();
    const riverWater = buildRiverWaterGeometries();

    const lakeWalkwayShape = createLakeShape(0.72);
    const lakeCopingShape = createLakeShape(0.24);
    const lakeWaterShape = createLakeShape(0.0);

    // Cut hollow interior hole out of walkway and coping curb so the turquoise lake basin is cleanly recessed!
    const innerHolePts = lakeWaterShape.getPoints(96);
    const copingHole = new THREE.Path();
    copingHole.moveTo(innerHolePts[0].x, innerHolePts[0].y);
    for (let i = 1; i < innerHolePts.length; i++) {
      copingHole.lineTo(innerHolePts[i].x, innerHolePts[i].y);
    }
    copingHole.closePath();
    lakeCopingShape.holes.push(copingHole);

    const walkwayHole = new THREE.Path();
    walkwayHole.moveTo(innerHolePts[0].x, innerHolePts[0].y);
    for (let i = 1; i < innerHolePts.length; i++) {
      walkwayHole.lineTo(innerHolePts[i].x, innerHolePts[i].y);
    }
    walkwayHole.closePath();
    lakeWalkwayShape.holes.push(walkwayHole);

    const lakeWalkwayGeo = new THREE.ExtrudeGeometry(lakeWalkwayShape, {
      depth: 0.05,
      bevelEnabled: false,
      curveSegments: 48,
    });
    lakeWalkwayGeo.rotateX(-Math.PI / 2);

    const lakeCopingGeo = new THREE.ExtrudeGeometry(lakeCopingShape, {
      depth: 0.13,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.018,
      bevelSegments: 2,
      curveSegments: 48,
    });
    lakeCopingGeo.rotateX(-Math.PI / 2);

    const lakeWaterGeo = buildLakeWaterGeometry(lakeWaterShape);

    const lakeBasinGeo = new THREE.ShapeGeometry(lakeWaterShape, 48);
    lakeBasinGeo.rotateX(-Math.PI / 2);

    const railPostGeo = new THREE.CylinderGeometry(0.032, 0.038, 0.24, 8);
    const shorePoints = getLakeShorePoints(54, 0.22);

    return {
      terrainTop,
      cutawaySkirts,
      riverTop: riverWater.topGeo,
      riverSides: riverWater.sideGeo,
      lakeWalkwayGeo,
      lakeCopingGeo,
      lakeWaterGeo,
      lakeBasinGeo,
      railPostGeo,
      shorePoints,
    };
  }, []);

  useEffect(() => {
    return () => {
      geometries.terrainTop.dispose();
      geometries.cutawaySkirts.dispose();
      geometries.riverTop.dispose();
      geometries.riverSides.dispose();
      geometries.lakeWalkwayGeo.dispose();
      geometries.lakeCopingGeo.dispose();
      geometries.lakeWaterGeo.dispose();
      geometries.lakeBasinGeo.dispose();
      geometries.railPostGeo.dispose();
    };
  }, [geometries]);

  // Populate instanced stone balustrade posts along Ho Vi Xuyen promenade
  useEffect(() => {
    if (!railPostRef.current) return;
    const dummy = new THREE.Object3D();
    geometries.shorePoints.forEach(([sx, sz], i) => {
      dummy.position.set(sx, 0.16, sz);
      dummy.updateMatrix();
      railPostRef.current!.setMatrixAt(i, dummy.matrix);
    });
    railPostRef.current.instanceMatrix.needsUpdate = true;
  }, [geometries.shorePoints]);

  // Animate GLSL water shader time cleanly via mesh refs
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (riverTopRef.current) {
      const mat = riverTopRef.current.material as THREE.ShaderMaterial;
      mat.uniforms.uTime.value = t;
    }
    if (lakeWaterRef.current) {
      const mat = lakeWaterRef.current.material as THREE.ShaderMaterial;
      mat.uniforms.uTime.value = t * 0.85;
    }
  });

  const roadTint = isNight ? "#48515e" : "#9c9da3";
  const sidewalkColor = isNight ? "#5f5b56" : "#dfd3c1";
  const quayColor = isNight ? "#60656d" : "#cbc1b3";
  const grassTint = isNight ? "#3f5f3c" : "#a9bf73";
  const waterDeepColor = isNight ? "#0d3a49" : "#2c7c88";

  // Dashed lane marks along Main Blvd and Riverside Blvd
  const mainBlvdDashes = useMemo(() => {
    const arr: number[] = [];
    for (let x = -11.3; x <= 3.1; x += 0.95) {
      if (Math.abs(x + 0.55) < 1.15) continue;
      arr.push(x);
    }
    return arr;
  }, []);

  const riverBlvdDashes = useMemo(() => {
    const arr: number[] = [];
    for (let z = -11.2; z <= 11.2; z += 0.95) {
      if (Math.abs(z + 0.55) < 1.15) continue;
      arr.push(z);
    }
    return arr;
  }, []);

  const crossBlvdDashes = useMemo(() => {
    const arr: number[] = [];
    for (let z = -11.2; z <= -2.2; z += 0.95) {
      arr.push(z);
    }
    return arr;
  }, []);

  return (
    <group>
      {/* Sculpted Top Ground + Riverbed */}
      <mesh geometry={geometries.terrainTop} receiveShadow>
        <meshStandardMaterial
          map={textures.grassMap}
          color={grassTint}
          vertexColors
          roughness={0.92}
          metalness={0.02}
        />
      </mesh>

      {/* 4 Geological Cutaway Walls */}
      <mesh geometry={geometries.cutawaySkirts} receiveShadow castShadow>
        <meshStandardMaterial
          map={textures.earthStrataMap}
          bumpMap={textures.earthStrataBump}
          bumpScale={0.08}
          roughness={0.96}
          metalness={0.02}
        />
      </mesh>

      {/* Bottom Bedrock Cap */}
      <mesh
        position={[0, SLAB_BOTTOM, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[HALF * 2, HALF * 2]} />
        <meshStandardMaterial color="#3c2a1d" roughness={0.98} />
      </mesh>

      {/* === SONG DAO RIVER === */}
      {/* Custom GLSL Depth-Absorbing Water Surface with Fresnel + Shoreline Foam */}
      <mesh
        ref={riverTopRef}
        geometry={geometries.riverTop}
        material={riverWaterMat}
      />

      {/* Cutaway Translucent Water Cross-Section Sides */}
      <mesh geometry={geometries.riverSides}>
        <meshPhysicalMaterial
          color={waterDeepColor}
          transparent
          opacity={0.68}
          roughness={0.12}
          metalness={0.05}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Stone Quay Retaining Wall along Song Dao's City Bank (x = 5.88) */}
      <mesh position={[5.82, -0.32, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.26, 0.86, HALF * 2]} />
        <meshStandardMaterial
          map={textures.stonePaveMap}
          color={quayColor}
          roughness={0.85}
        />
      </mesh>
      {/* Quay Coping Cap */}
      <mesh position={[5.78, 0.13, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.34, 0.08, HALF * 2]} />
        <meshStandardMaterial color={sidewalkColor} roughness={0.78} />
      </mesh>

      {/* Iconic Stone Stairs descending from Riverside Promenade to Song Dao (z ≈ 5.3) */}
      <group position={[5.95, 0, 5.25]}>
        {[0, 1, 2, 3, 4].map((step) => (
          <mesh
            key={step}
            position={[0.14 + step * 0.14, 0.04 - step * 0.09, 0]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[0.18, 0.1, 1.35]} />
            <meshStandardMaterial color={sidewalkColor} roughness={0.82} />
          </mesh>
        ))}
        {/* Flanking low cheek walls */}
        {[-0.72, 0.72].map((dz, idx) => (
          <mesh
            key={idx}
            position={[0.4, -0.1, dz]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[0.78, 0.34, 0.12]} />
            <meshStandardMaterial color={quayColor} roughness={0.85} />
          </mesh>
        ))}
      </group>

      {/* === HO VI XUYEN LAKE === */}
      {/* Outer Stone Lakeside Promenade */}
      <mesh
        geometry={geometries.lakeWalkwayGeo}
        position={[0, 0.005, 0]}
        receiveShadow
      >
        <meshStandardMaterial
          map={textures.stonePaveMap}
          bumpMap={textures.stonePaveBump}
          bumpScale={0.015}
          color={sidewalkColor}
          roughness={0.86}
        />
      </mesh>

      {/* Raised Stone Coping Edge around Lake */}
      <mesh
        geometry={geometries.lakeCopingGeo}
        position={[0, 0.01, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#d8cec0" roughness={0.8} />
      </mesh>

      {/* Deep Teal Lake Floor under Water */}
      <mesh
        geometry={geometries.lakeBasinGeo}
        position={[0, 0.02, 0]}
        receiveShadow
      >
        <meshStandardMaterial color={waterDeepColor} roughness={0.9} />
      </mesh>

      {/* Shimmering GLSL Turquoise Lake Water Surface */}
      <mesh
        ref={lakeWaterRef}
        geometry={geometries.lakeWaterGeo}
        material={lakeWaterMat}
        position={[0, 0.075, 0]}
      />

      {/* Instanced Low Stone Posts around Lake Perimeter */}
      <instancedMesh
        ref={railPostRef}
        args={[geometries.railPostGeo, undefined, geometries.shorePoints.length]}
        castShadow
      >
        <meshStandardMaterial color="#e8dfd3" roughness={0.75} />
      </instancedMesh>

      {/* === SIDEWALKS & URBAN PAVED PLAZAS === */}
      {/* Sidewalks along Main Boulevard (z = -0.55) */}
      <mesh position={[-3.05, 0.02, -0.55]} receiveShadow>
        <boxGeometry args={[17.9, 0.04, 2.55]} />
        <meshStandardMaterial
          map={textures.stonePaveMap}
          color={sidewalkColor}
          roughness={0.86}
        />
      </mesh>
      {/* Sidewalk approach on Far Bank behind Do Quan Bridge */}
      <mesh position={[11.1, 0.02, -0.55]} receiveShadow>
        <boxGeometry args={[1.8, 0.04, 2.35]} />
        <meshStandardMaterial
          map={textures.stonePaveMap}
          color={sidewalkColor}
          roughness={0.86}
        />
      </mesh>

      {/* Sidewalks along Cross Boulevard (x = -0.55) */}
      <mesh position={[-0.55, 0.02, -6.25]} receiveShadow>
        <boxGeometry args={[2.38, 0.04, 11.5]} />
        <meshStandardMaterial
          map={textures.stonePaveMap}
          color={sidewalkColor}
          roughness={0.86}
        />
      </mesh>

      {/* Sidewalks & Riverside Promenade along Riverside Boulevard (x = 4.45) */}
      <mesh position={[4.58, 0.02, 0]} receiveShadow>
        <boxGeometry args={[2.52, 0.04, HALF * 2]} />
        <meshStandardMaterial
          map={textures.stonePaveMap}
          color={sidewalkColor}
          roughness={0.86}
        />
      </mesh>

      {/* Paved Side Street between Left Old Quarter & Den Tran */}
      <mesh position={[-9.15, 0.018, 5.8]} receiveShadow>
        <boxGeometry args={[0.92, 0.036, 12.2]} />
        <meshStandardMaterial
          map={textures.stonePaveMap}
          color={sidewalkColor}
          roughness={0.88}
        />
      </mesh>

      {/* === ASPHALT ROAD NETWORK === */}
      {/* Main Boulevard (x: -12 -> 5.85, z = -0.55) */}
      <mesh
        position={[-3.08, 0.046, -0.55]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[17.85, 1.62]} />
        <meshStandardMaterial
          map={textures.asphaltMap}
          color={roadTint}
          roughness={0.9}
        />
      </mesh>

      {/* Far Bank Road Continuation (x: 10.2 -> 12, z = -0.55) */}
      <mesh
        position={[11.1, 0.046, -0.55]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[1.82, 1.62]} />
        <meshStandardMaterial
          map={textures.asphaltMap}
          color={roadTint}
          roughness={0.9}
        />
      </mesh>

      {/* Cross Boulevard between Cot Co & Right Old Quarter (x = -0.55, z: -12 -> -0.55) */}
      <mesh
        position={[-0.55, 0.047, -6.28]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[1.52, 11.45]} />
        <meshStandardMaterial
          map={textures.asphaltMap}
          color={roadTint}
          roughness={0.9}
        />
      </mesh>

      {/* Riverside Boulevard along Song Dao (x = 4.45, z: -12 -> 12) */}
      <mesh
        position={[4.45, 0.048, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[1.52, HALF * 2]} />
        <meshStandardMaterial
          map={textures.asphaltMap}
          color={roadTint}
          roughness={0.9}
        />
      </mesh>

      {/* === LANE MARKINGS & ZEBRA CROSSWALKS === */}
      {mainBlvdDashes.map((dx, i) => (
        <mesh
          key={`md-${i}`}
          position={[dx, 0.052, -0.55]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[0.45, 0.06]} />
          <meshStandardMaterial color="#e8e4da" roughness={0.85} />
        </mesh>
      ))}
      {riverBlvdDashes.map((dz, i) => (
        <mesh
          key={`rd-${i}`}
          position={[4.45, 0.053, dz]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[0.06, 0.45]} />
          <meshStandardMaterial color="#e8e4da" roughness={0.85} />
        </mesh>
      ))}
      {crossBlvdDashes.map((dz, i) => (
        <mesh
          key={`cd-${i}`}
          position={[-0.55, 0.053, dz]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[0.06, 0.45]} />
          <meshStandardMaterial color="#e8e4da" roughness={0.85} />
        </mesh>
      ))}

      {/* Zebra Crosswalks at Main Intersections (matching image!) */}
      <ZebraCrosswalk position={[-1.78, 0.015, -0.55]} rotationY={Math.PI / 2} />
      <ZebraCrosswalk position={[0.65, 0.015, -0.55]} rotationY={Math.PI / 2} />
      <ZebraCrosswalk position={[-0.55, 0.015, -1.78]} rotationY={0} />

      <ZebraCrosswalk position={[3.22, 0.015, -0.55]} rotationY={Math.PI / 2} />
      <ZebraCrosswalk position={[4.45, 0.015, -1.75]} rotationY={0} />
      <ZebraCrosswalk position={[4.45, 0.015, 0.65]} rotationY={0} />

      {/* Left corner crosswalk */}
      <ZebraCrosswalk position={[-9.55, 0.015, -0.55]} rotationY={Math.PI / 2} />
    </group>
  );
}
