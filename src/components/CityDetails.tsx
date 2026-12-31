"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

interface TreeSpec {
  x: number;
  z: number;
  scale: number;
  blossom?: boolean;
}

const TREES: TreeSpec[] = [
  // Back perimeter trees around Cot Co Nam Dinh (-X and -Z borders)
  { x: -11.1, z: -11.0, scale: 1.05 },
  { x: -9.3, z: -11.2, scale: 1.15 },
  { x: -7.5, z: -11.2, scale: 1.0 },
  { x: -5.7, z: -11.2, scale: 1.18 },
  { x: -3.9, z: -11.2, scale: 1.02 },
  { x: -2.2, z: -11.0, scale: 0.96 },
  { x: -11.2, z: -9.2, scale: 1.12 },
  { x: -11.2, z: -7.4, scale: 1.0 },
  { x: -11.2, z: -5.6, scale: 1.15 },
  { x: -11.2, z: -3.8, scale: 1.04 },
  { x: -11.0, z: -2.2, scale: 0.92 },
  // Front-side trees along Cot Co park border
  { x: -2.2, z: -8.6, scale: 0.94 },
  { x: -2.2, z: -4.4, scale: 0.95 },
  { x: -2.2, z: -2.2, scale: 0.88 },
  { x: -8.8, z: -2.2, scale: 0.92 },
  { x: -4.4, z: -2.2, scale: 0.9 },

  // Inner courtyard lush tree inside Right Old Quarter block
  { x: 2.02, z: -6.38, scale: 1.18 },

  // Ho Vi Xuyen Lakeside Park & Promenade trees
  { x: -8.2, z: 1.1, scale: 0.96 },
  { x: -6.6, z: 0.95, scale: 1.04 },
  { x: -4.4, z: 0.82, scale: 0.92 },
  { x: -1.8, z: 0.78, scale: 0.98 },
  { x: 0.9, z: 0.82, scale: 0.94 },
  { x: 2.85, z: 1.15, scale: 0.96 },
  { x: 3.18, z: 3.1, scale: 1.02 },
  { x: 3.18, z: 5.2, scale: 0.95 },
  { x: 3.05, z: 7.4, scale: 1.04 },
  { x: 2.1, z: 9.2, scale: 1.08 },
  { x: 0.1, z: 9.45, scale: 1.1 },
  { x: -1.7, z: 9.65, scale: 1.02 },
  { x: -2.95, z: 10.65, scale: 0.96 },
  { x: -1.1, z: 11.05, scale: 0.94 },
  { x: 1.05, z: 11.05, scale: 0.98 },
  { x: 2.75, z: 10.9, scale: 0.92 },
  // Iconic pink flowering lakeside trees (bằng lăng / hoa giấy)
  { x: -2.75, z: 8.65, scale: 0.96, blossom: true },
  { x: -3.25, z: 4.55, scale: 0.88, blossom: true },

  // Den Tran courtyard accent trees
  { x: -8.05, z: 5.15, scale: 0.82 },
  { x: -8.05, z: 10.2, scale: 0.84 },
  { x: -3.8, z: 5.3, scale: 0.86 },

  // Riverside Boulevard trees (west & quay sides)
  { x: 3.45, z: -9.8, scale: 0.88 },
  { x: 3.45, z: -7.2, scale: 0.86 },
  { x: 3.45, z: -4.6, scale: 0.88 },
  { x: 5.52, z: -10.5, scale: 0.9 },
  { x: 5.52, z: -8.0, scale: 0.88 },
  { x: 5.52, z: -5.4, scale: 0.92 },
  { x: 5.52, z: -2.8, scale: 0.88 },
  { x: 5.52, z: 1.8, scale: 0.9 },
  { x: 5.52, z: 3.6, scale: 0.86 },
  { x: 5.52, z: 7.4, scale: 0.92 },
  { x: 5.52, z: 9.8, scale: 0.9 },

  // Far Green Embankment across Song Dao (x ≈ 11.15)
  { x: 11.1, z: -10.8, scale: 1.05 },
  { x: 11.15, z: -8.6, scale: 0.96 },
  { x: 11.1, z: -6.4, scale: 1.1 },
  { x: 11.15, z: -4.2, scale: 0.98 },
  { x: 11.1, z: -2.35, scale: 0.92 },
  { x: 11.15, z: 1.25, scale: 1.02 },
  { x: 11.35, z: 3.1, scale: 0.92 },
];

const LAMP_POSITIONS: [number, number][] = [
  // Main Blvd
  [-10.2, -1.55],
  [-7.2, -1.55],
  [-4.2, -1.55],
  [-1.7, -1.55],
  [0.9, -1.55],
  [2.9, -1.55],
  [-7.5, 0.48],
  [-4.5, 0.48],
  [-1.5, 0.48],
  [1.5, 0.48],
  // Cross Blvd
  [-1.55, -3.5],
  [-1.55, -6.6],
  [-1.55, -9.6],
  [0.45, -4.5],
  [0.45, -8.2],
  // Riverside Blvd & Promenade
  [5.48, -9.2],
  [5.48, -6.6],
  [5.48, -4.0],
  [5.48, 0.85],
  [5.48, 2.8],
  [5.48, 6.4],
  [5.48, 8.6],
  [5.48, 10.9],
  [3.42, 2.2],
  [3.42, 4.4],
  [3.42, 6.6],
  [3.42, 8.8],
  [3.42, 11.0],
  // Ho Vi Xuyen Park & Lakeside Path
  [-2.6, 7.6],
  [-0.8, 8.5],
  [1.2, 8.4],
  [-2.2, 10.1],
  [-0.2, 10.4],
  [1.8, 10.2],
];

const BENCHES: { x: number; z: number; rotY: number }[] = [
  { x: -5.2, z: 1.05, rotY: 0 },
  { x: -2.8, z: 0.98, rotY: 0 },
  { x: 0.1, z: 1.02, rotY: 0 },
  { x: 2.95, z: 4.1, rotY: Math.PI / 2 },
  { x: 2.95, z: 6.3, rotY: Math.PI / 2 },
  { x: 0.9, z: 8.6, rotY: Math.PI },
  { x: -1.1, z: 8.55, rotY: Math.PI },
  { x: -1.8, z: 10.55, rotY: 0 },
];

function MiniatureCar({
  color,
  isNight,
}: {
  color: string;
  isNight: boolean;
}) {
  return (
    <group>
      {/* Rounded Lower Body */}
      <mesh position={[0, 0.13, 0]} castShadow>
        <boxGeometry args={[0.64, 0.17, 0.34]} />
        <meshStandardMaterial color={color} roughness={0.35} metalness={0.18} />
      </mesh>
      {/* Cabin Top */}
      <mesh position={[-0.03, 0.26, 0]} castShadow>
        <boxGeometry args={[0.34, 0.13, 0.28]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.25} metalness={0.2} />
      </mesh>
      {/* Roof Cap */}
      <mesh position={[-0.03, 0.33, 0]} castShadow>
        <boxGeometry args={[0.31, 0.03, 0.27]} />
        <meshStandardMaterial color={color} roughness={0.35} metalness={0.15} />
      </mesh>
      {/* 4 Wheels */}
      {[
        [-0.19, 0.06, 0.17],
        [0.19, 0.06, 0.17],
        [-0.19, 0.06, -0.17],
        [0.19, 0.06, -0.17],
      ].map(([wx, wy, wz], idx) => (
        <mesh key={idx} position={[wx, wy, wz]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.065, 0.065, 0.05, 10]} />
          <meshStandardMaterial color="#1e293b" roughness={0.85} />
        </mesh>
      ))}
      {/* Headlights */}
      {[-0.1, 0.1].map((lz, idx) => (
        <mesh key={`hl-${idx}`} position={[0.325, 0.14, lz]}>
          <boxGeometry args={[0.02, 0.05, 0.06]} />
          <meshStandardMaterial
            color="#fef9c3"
            emissive="#fef08a"
            emissiveIntensity={isNight ? 3.0 : 0.4}
          />
        </mesh>
      ))}
      {/* Taillights */}
      {[-0.1, 0.1].map((lz, idx) => (
        <mesh key={`tl-${idx}`} position={[-0.325, 0.14, lz]}>
          <boxGeometry args={[0.02, 0.045, 0.06]} />
          <meshStandardMaterial
            color="#ef4444"
            emissive="#dc2626"
            emissiveIntensity={isNight ? 2.4 : 0.2}
          />
        </mesh>
      ))}
    </group>
  );
}

function MiniatureScooter({
  bodyColor,
  helmetColor,
  isNight,
}: {
  bodyColor: string;
  helmetColor: string;
  isNight: boolean;
}) {
  return (
    <group>
      {/* Scooter chassis */}
      <mesh position={[0, 0.1, 0]} castShadow>
        <boxGeometry args={[0.32, 0.1, 0.12]} />
        <meshStandardMaterial color={bodyColor} roughness={0.4} />
      </mesh>
      {/* Front handlebar shield */}
      <mesh position={[0.12, 0.19, 0]} rotation={[0, 0, -0.2]}>
        <boxGeometry args={[0.06, 0.16, 0.13]} />
        <meshStandardMaterial color={bodyColor} roughness={0.4} />
      </mesh>
      {/* Rider torso */}
      <mesh position={[-0.02, 0.24, 0]} castShadow>
        <cylinderGeometry args={[0.055, 0.065, 0.16, 8]} />
        <meshStandardMaterial color="#475569" roughness={0.8} />
      </mesh>
      {/* Rider helmet */}
      <mesh position={[-0.01, 0.36, 0]} castShadow>
        <sphereGeometry args={[0.062, 10, 10]} />
        <meshStandardMaterial color={helmetColor} roughness={0.35} />
      </mesh>
      {/* Tiny Headlight */}
      <mesh position={[0.16, 0.2, 0]}>
        <sphereGeometry args={[0.025, 6, 6]} />
        <meshStandardMaterial
          color="#fef9c3"
          emissive="#fde047"
          emissiveIntensity={isNight ? 2.6 : 0.3}
        />
      </mesh>
    </group>
  );
}

export function CityDetails({ isNight }: { isNight: boolean }) {
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const foliageRef = useRef<THREE.InstancedMesh>(null);
  const lampPoleRef = useRef<THREE.InstancedMesh>(null);
  const lampGlobeRef = useRef<THREE.InstancedMesh>(null);

  const car1Ref = useRef<THREE.Group>(null);
  const car2Ref = useRef<THREE.Group>(null);
  const car3Ref = useRef<THREE.Group>(null);
  const car4Ref = useRef<THREE.Group>(null);
  const bike1Ref = useRef<THREE.Group>(null);
  const bike2Ref = useRef<THREE.Group>(null);
  const bike3Ref = useRef<THREE.Group>(null);

  // 6 overlapping leafy foliage clusters per tree for lush organic canopy
  const PUFFS_PER_TREE = 6;
  const totalPuffs = TREES.length * PUFFS_PER_TREE;

  const instancedGeos = useMemo(() => {
    // Organic slightly-bumpy foliage cluster geometry
    const puff = new THREE.IcosahedronGeometry(0.27, 2);
    const pos = puff.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const n =
        1 +
        0.1 * Math.sin(vx * 11.5 + vy * 7.2) +
        0.08 * Math.cos(vz * 10.3 - vx * 6.4);
      pos.setXYZ(i, vx * n, vy * n, vz * n);
    }
    puff.computeVertexNormals();

    return {
      trunk: new THREE.CylinderGeometry(0.055, 0.095, 0.44, 8),
      puff,
      lampPole: new THREE.CylinderGeometry(0.02, 0.032, 0.84, 8),
      lampGlobe: new THREE.SphereGeometry(0.072, 12, 12),
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(instancedGeos).forEach((g) => g.dispose());
    };
  }, [instancedGeos]);

  // Populate instanced trees (trunks + 4 organic foliage clusters with rich color variation)
  useEffect(() => {
    if (!trunkRef.current || !foliageRef.current) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    const greensDay = ["#5f9442", "#6ea34b", "#508239", "#7bab52", "#4b7b37"];
    const greensNight = ["#254728", "#2c5430", "#1e3c22", "#315b34", "#1b361f"];
    const blossomsDay = ["#d46b8b", "#e387a3", "#c45b7c"];
    const blossomsNight = ["#7c3952", "#8b455f", "#6a2e44"];

    const puffOffsets: [number, number, number, number][] = [
      [0, 0.72, 0, 1.05],
      [0.19, 0.57, 0.14, 0.88],
      [-0.19, 0.59, 0.13, 0.86],
      [0.03, 0.58, -0.2, 0.85],
      [0.14, 0.67, -0.11, 0.78],
      [-0.13, 0.65, -0.12, 0.76],
    ];

    let puffIdx = 0;
    TREES.forEach((tree, tIdx) => {
      // Trunk
      dummy.position.set(tree.x, 0.22 * tree.scale, tree.z);
      dummy.rotation.set(0, (tIdx * 1.37) % (Math.PI * 2), 0);
      dummy.scale.set(tree.scale, tree.scale, tree.scale);
      dummy.updateMatrix();
      trunkRef.current!.setMatrixAt(tIdx, dummy.matrix);

      // 4 Canopy puffs
      const angle = (tIdx * 2.13) % (Math.PI * 2);
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);

      puffOffsets.forEach(([ox, oy, oz, pScale], p) => {
        const rx = ox * cosA - oz * sinA;
        const rz = ox * sinA + oz * cosA;
        dummy.position.set(
          tree.x + rx * tree.scale,
          oy * tree.scale,
          tree.z + rz * tree.scale,
        );
        dummy.rotation.set(0, angle + p * 0.8, 0);
        const s = tree.scale * pScale;
        dummy.scale.set(s, s * 0.9, s);
        dummy.updateMatrix();
        foliageRef.current!.setMatrixAt(puffIdx, dummy.matrix);

        if (tree.blossom) {
          const pal = isNight ? blossomsNight : blossomsDay;
          color.set(pal[(tIdx + p) % pal.length]);
        } else {
          const pal = isNight ? greensNight : greensDay;
          color.set(pal[(tIdx + p) % pal.length]);
        }
        foliageRef.current!.setColorAt(puffIdx, color);
        puffIdx++;
      });
    });

    trunkRef.current.instanceMatrix.needsUpdate = true;
    foliageRef.current.instanceMatrix.needsUpdate = true;
    if (foliageRef.current.instanceColor) {
      foliageRef.current.instanceColor.needsUpdate = true;
    }
  }, [isNight]);

  // Populate instanced streetlamps
  useEffect(() => {
    if (!lampPoleRef.current || !lampGlobeRef.current) return;
    const dummy = new THREE.Object3D();

    LAMP_POSITIONS.forEach(([lx, lz], i) => {
      dummy.position.set(lx, 0.44, lz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      lampPoleRef.current!.setMatrixAt(i, dummy.matrix);

      dummy.position.set(lx, 0.88, lz);
      dummy.updateMatrix();
      lampGlobeRef.current!.setMatrixAt(i, dummy.matrix);
    });

    lampPoleRef.current.instanceMatrix.needsUpdate = true;
    lampGlobeRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  // Helper to lift vehicles smoothly when crossing Do Quan Bridge (x ∈ [5.6, 10.45])
  const bridgeElevation = (x: number) => {
    if (x < 5.45 || x > 10.65) return 0.05;
    if (x < 5.85) return 0.05 + ((x - 5.45) / 0.4) * 0.26;
    if (x > 10.25) return 0.05 + ((10.65 - x) / 0.4) * 0.26;
    return 0.31;
  };

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();

    // Yellow taxi driving East along Main Blvd + over Do Quan Bridge
    if (car1Ref.current) {
      const x = ((t * 1.9 + 2) % 23.2) - 11.6;
      car1Ref.current.position.set(x, bridgeElevation(x), -0.18);
      car1Ref.current.rotation.y = 0;
    }

    // Red hatchback driving West along Main Blvd (from bridge toward Cot Co)
    if (car2Ref.current) {
      const x = 11.6 - ((t * 1.65 + 7) % 23.2);
      car2Ref.current.position.set(x, bridgeElevation(x), -0.92);
      car2Ref.current.rotation.y = Math.PI;
    }

    // Sky-blue sedan driving South along Riverside Blvd
    if (car3Ref.current) {
      const z = ((t * 1.75 + 4) % 22.8) - 11.4;
      car3Ref.current.position.set(4.1, 0.05, z);
      car3Ref.current.rotation.y = -Math.PI / 2;
    }

    // Cream sedan driving North along Riverside Blvd
    if (car4Ref.current) {
      const z = 11.4 - ((t * 1.55 + 14) % 22.8);
      car4Ref.current.position.set(4.8, 0.05, z);
      car4Ref.current.rotation.y = Math.PI / 2;
    }

    // Motorbike 1 cruising along Riverside Blvd Southbound
    if (bike1Ref.current) {
      const z = ((t * 2.35 + 11) % 22.6) - 11.3;
      bike1Ref.current.position.set(4.22, 0.05, z);
      bike1Ref.current.rotation.y = -Math.PI / 2;
    }

    // Motorbike 2 cruising along Riverside Blvd Northbound
    if (bike2Ref.current) {
      const z = 11.3 - ((t * 2.15 + 3) % 22.6);
      bike2Ref.current.position.set(4.72, 0.05, z);
      bike2Ref.current.rotation.y = Math.PI / 2;
    }

    // Motorbike 3 crossing Do Quan Bridge Eastbound
    if (bike3Ref.current) {
      const x = ((t * 2.4 + 13) % 23.0) - 11.5;
      bike3Ref.current.position.set(x, bridgeElevation(x), -0.26);
      bike3Ref.current.rotation.y = 0;
    }
  });

  return (
    <group>
      {/* Instanced Organic Tree Trunks */}
      <instancedMesh
        ref={trunkRef}
        args={[instancedGeos.trunk, undefined, TREES.length]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#614331" roughness={0.92} />
      </instancedMesh>

      {/* Instanced Multi-Puff Soft Foliage Canopies */}
      <instancedMesh
        ref={foliageRef}
        args={[instancedGeos.puff, undefined, totalPuffs]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial roughness={0.86} metalness={0.02} />
      </instancedMesh>

      {/* Instanced Vintage Streetlamp Posts */}
      <instancedMesh
        ref={lampPoleRef}
        args={[instancedGeos.lampPole, undefined, LAMP_POSITIONS.length]}
        castShadow
      >
        <meshStandardMaterial color="#3b434f" roughness={0.58} metalness={0.35} />
      </instancedMesh>

      {/* Instanced Warm Streetlamp Globes */}
      <instancedMesh
        ref={lampGlobeRef}
        args={[instancedGeos.lampGlobe, undefined, LAMP_POSITIONS.length]}
      >
        <meshStandardMaterial
          color="#fff7cc"
          emissive="#f59e0b"
          emissiveIntensity={isNight ? 3.2 : 1.35}
          roughness={0.25}
          toneMapped={false}
        />
      </instancedMesh>

      {/* Wooden Park Benches along Ho Vi Xuyen */}
      {BENCHES.map((b, idx) => (
        <group
          key={`bench-${idx}`}
          position={[b.x, 0.05, b.z]}
          rotation={[0, b.rotY, 0]}
        >
          {/* Seat plank */}
          <mesh position={[0, 0.14, 0]} castShadow>
            <boxGeometry args={[0.56, 0.045, 0.2]} />
            <meshStandardMaterial color="#9a5c37" roughness={0.82} />
          </mesh>
          {/* Backrest */}
          <mesh position={[0, 0.24, -0.08]} rotation={[-0.2, 0, 0]} castShadow>
            <boxGeometry args={[0.56, 0.14, 0.035]} />
            <meshStandardMaterial color="#8a4f2d" roughness={0.82} />
          </mesh>
          {/* Iron legs */}
          {[-0.22, 0.22].map((lx, lIdx) => (
            <mesh key={lIdx} position={[lx, 0.07, 0]}>
              <boxGeometry args={[0.04, 0.14, 0.18]} />
              <meshStandardMaterial color="#334155" roughness={0.6} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Animated Miniature Vehicles */}
      <group ref={car1Ref}>
        <MiniatureCar color="#eab308" isNight={isNight} />
      </group>
      <group ref={car2Ref}>
        <MiniatureCar color="#dc483a" isNight={isNight} />
      </group>
      <group ref={car3Ref}>
        <MiniatureCar color="#5aa6cf" isNight={isNight} />
      </group>
      <group ref={car4Ref}>
        <MiniatureCar color="#ece6d8" isNight={isNight} />
      </group>

      {/* Animated Miniature Motorbikes */}
      <group ref={bike1Ref}>
        <MiniatureScooter bodyColor="#dc2626" helmetColor="#f8fafc" isNight={isNight} />
      </group>
      <group ref={bike2Ref}>
        <MiniatureScooter bodyColor="#2563eb" helmetColor="#fbbf24" isNight={isNight} />
      </group>
      <group ref={bike3Ref}>
        <MiniatureScooter bodyColor="#16a34a" helmetColor="#f1f5f9" isNight={isNight} />
      </group>
    </group>
  );
}
