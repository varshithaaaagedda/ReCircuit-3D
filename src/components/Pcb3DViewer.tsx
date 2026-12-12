"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree, ThreeEvent } from "@react-three/fiber";
import {
  ContactShadows,
  Edges,
  Environment,
  Html,
  Lightformer,
  OrbitControls,
} from "@react-three/drei";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { Layers, MapPin, Scan } from "lucide-react";
import type { SalvageComponent } from "@/types/salvage";
import { CATEGORY_META } from "@/lib/salvageTheme";

interface Pcb3DViewerProps {
  imageUrl: string | null;
  components: SalvageComponent[];
  selectedIndex: number | null;
  hoveredIndex: number | null;
  onSelectComponent: (index: number | null) => void;
  onHoverComponent: (index: number | null) => void;
  onOpenLocator: () => void;
  cameraResetNonce: number;
  isAnalyzing: boolean;
  explodeHeight?: number;
  onExplodeHeightChange?: (value: number) => void;
  xrayMode?: boolean;
  onXrayModeChange?: (value: boolean) => void;
  autoRotate?: boolean;
}

const DEFAULT_CAMERA_POS = new THREE.Vector3(0, 5.2, 5.8);
const DEFAULT_TARGET = new THREE.Vector3(0, 0, 0);

function getPedestalExplodeOffset(
  component: SalvageComponent,
  index: number,
  explodeHeight: number
): number {
  if (explodeHeight <= 0) return 0;
  const tierFactor =
    component.category === "hazardous"
      ? 1.25
      : component.category === "recyclable_metal"
      ? 0.88
      : 0.52;
  const stagger = (index % 3) * 0.18;
  return explodeHeight * (tierFactor + stagger);
}

/** Animated copper/emerald trace pulse node traveling along a 3D path */
function TracePulse({
  points,
  speed = 0.45,
  offset = 0,
  color = "#10B981",
  xrayMode = false,
}: {
  points: [number, number, number][];
  speed?: number;
  offset?: number;
  color?: string;
  xrayMode?: boolean;
}) {
  const pulseRef = useRef<THREE.Mesh>(null);

  const { curve, tubeGeo } = useMemo(() => {
    const vectors = points.map((p) => new THREE.Vector3(...p));
    const path = new THREE.CatmullRomCurve3(vectors, false, "catmullrom", 0.08);
    const geo = new THREE.TubeGeometry(path, 36, 0.014, 6, false);
    return { curve: path, tubeGeo: geo };
  }, [points]);

  useEffect(() => {
    return () => tubeGeo.dispose();
  }, [tubeGeo]);

  useFrame(({ clock }) => {
    if (!pulseRef.current) return;
    const t = (clock.getElapsedTime() * speed + offset) % 1;
    const pos = curve.getPointAt(t);
    pulseRef.current.position.copy(pos);
  });

  return (
    <group>
      <mesh geometry={tubeGeo}>
        <meshStandardMaterial
          color={xrayMode ? "#38bdf8" : "#b47b38"}
          metalness={0.85}
          roughness={0.25}
          emissive={xrayMode ? "#38bdf8" : color}
          emissiveIntensity={xrayMode ? 0.85 : 0.22}
        />
      </mesh>
      <mesh ref={pulseRef}>
        <sphereGeometry args={[0.036, 10, 10]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={2.6}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

/** Procedural Hero PCB shown before an image or sample is loaded */
function HeroProceduralPcb({
  isAnalyzing,
  explodeHeight,
  xrayMode,
}: {
  isAnalyzing: boolean;
  explodeHeight: number;
  xrayMode: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const scanBarRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(t * 0.18) * 0.08;
      groupRef.current.position.y = Math.sin(t * 0.9) * 0.03;
    }
    if (scanBarRef.current) {
      scanBarRef.current.position.z =
        Math.sin(t * (isAnalyzing ? 3.2 : 0.9)) * 1.95;
    }
  });

  const pinOffsets = useMemo(
    () => [-0.45, -0.35, -0.25, -0.15, -0.05, 0.05, 0.15, 0.25, 0.35, 0.45],
    []
  );

  const goldFingers = useMemo(
    () => Array.from({ length: 22 }, (_, i) => -1.75 + i * 0.16),
    []
  );

  const tracePaths: {
    points: [number, number, number][];
    color: string;
    offset: number;
  }[] = useMemo(
    () => [
      {
        points: [
          [-0.6, 0.09, 0.0],
          [-1.2, 0.09, 0.0],
          [-1.55, 0.09, 0.55],
          [-1.55, 0.09, 1.35],
        ],
        color: "#10B981",
        offset: 0,
      },
      {
        points: [
          [0.6, 0.09, 0.0],
          [1.25, 0.09, 0.0],
          [1.65, 0.09, -0.6],
          [2.05, 0.09, -0.85],
        ],
        color: "#F59E0B",
        offset: 0.33,
      },
      {
        points: [
          [0.0, 0.09, 0.6],
          [0.0, 0.09, 1.15],
          [0.55, 0.09, 1.45],
          [0.55, 0.09, 1.88],
        ],
        color: "#10B981",
        offset: 0.62,
      },
      {
        points: [
          [-0.35, 0.09, -0.6],
          [-0.35, 0.09, -1.1],
          [-1.35, 0.09, -1.25],
          [-1.85, 0.09, -0.85],
        ],
        color: "#EF4444",
        offset: 0.18,
      },
      {
        points: [
          [0.35, 0.09, -0.6],
          [0.35, 0.09, -1.15],
          [1.2, 0.09, -1.3],
          [1.85, 0.09, -1.3],
        ],
        color: "#10B981",
        offset: 0.5,
      },
    ],
    []
  );

  return (
    <group ref={groupRef}>
      {/* Main FR4 PCB Substrate */}
      <mesh receiveShadow castShadow position={[0, 0, 0]}>
        <boxGeometry args={[5.4, 0.14, 3.8]} />
        <meshStandardMaterial
          color={xrayMode ? "#082f49" : "#0a1f1c"}
          metalness={xrayMode ? 0.1 : 0.22}
          roughness={xrayMode ? 0.25 : 0.52}
          emissive={xrayMode ? "#0ea5e9" : "#000000"}
          emissiveIntensity={xrayMode ? 0.35 : 0}
          transparent={xrayMode}
          opacity={xrayMode ? 0.32 : 1}
        />
        <Edges
          color={xrayMode ? "#38bdf8" : "#10B981"}
          threshold={15}
          opacity={xrayMode ? 0.9 : 0.35}
          transparent
        />
      </mesh>

      {/* Copper internal rim bevel highlight */}
      <mesh position={[0, 0.072, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.2, 2.24, 4]} />
        <meshStandardMaterial
          color={xrayMode ? "#38bdf8" : "#b47b38"}
          metalness={0.85}
          roughness={0.3}
          emissive={xrayMode ? "#38bdf8" : "#000000"}
          emissiveIntensity={xrayMode ? 0.7 : 0}
        />
      </mesh>

      {/* Gold Edge Connector Tab (bottom/front edge) */}
      <group position={[0, 0, explodeHeight * 0.25]}>
        <mesh castShadow receiveShadow position={[0, -0.005, 1.98]}>
          <boxGeometry args={[3.8, 0.12, 0.24]} />
          <meshStandardMaterial
            color={xrayMode ? "#0c4a6e" : "#0b241f"}
            roughness={0.5}
            metalness={0.2}
            transparent={xrayMode}
            opacity={xrayMode ? 0.45 : 1}
          />
        </mesh>
        {goldFingers.map((x, idx) => (
          <mesh key={idx} position={[x, 0.06, 1.99]}>
            <boxGeometry args={[0.09, 0.018, 0.22]} />
            <meshStandardMaterial
              color="#f5b82e"
              metalness={0.94}
              roughness={0.18}
              emissive={xrayMode ? "#f59e0b" : "#000000"}
              emissiveIntensity={xrayMode ? 0.45 : 0}
            />
          </mesh>
        ))}
      </group>

      {/* Corner Mounting Holes with Gold Pads */}
      {(
        [
          [-2.42, -1.62],
          [2.42, -1.62],
          [-2.42, 1.62],
          [2.42, 1.62],
        ] as [number, number][]
      ).map(([mx, mz], i) => (
        <group key={i} position={[mx, 0.075, mz]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.08, 0.14, 24]} />
            <meshStandardMaterial
              color="#eab308"
              metalness={0.92}
              roughness={0.2}
            />
          </mesh>
          <mesh position={[0, -0.075, 0]}>
            <cylinderGeometry args={[0.078, 0.078, 0.16, 18]} />
            <meshStandardMaterial color="#070B14" roughness={0.9} />
          </mesh>
        </group>
      ))}

      {/* Central Microcontroller Package (QFP) */}
      <group position={[0, 0.14 + explodeHeight * 0.9, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.15, 0.14, 1.15]} />
          <meshStandardMaterial
            color={xrayMode ? "#0e7490" : "#111827"}
            metalness={0.35}
            roughness={0.45}
            transparent={xrayMode}
            opacity={xrayMode ? 0.55 : 1}
          />
          <Edges color={xrayMode ? "#38bdf8" : "#334155"} />
        </mesh>
        {/* Top laser-etched die badge */}
        <mesh position={[0, 0.072, 0]}>
          <boxGeometry args={[0.78, 0.01, 0.78]} />
          <meshStandardMaterial
            color={xrayMode ? "#10B981" : "#1e293b"}
            metalness={0.5}
            roughness={0.35}
            emissive={xrayMode ? "#10B981" : "#000000"}
            emissiveIntensity={xrayMode ? 0.65 : 0}
          />
        </mesh>
        {/* Pin 1 emerald indicator */}
        <mesh position={[-0.42, 0.075, -0.42]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.045, 16]} />
          <meshStandardMaterial
            color="#10B981"
            emissive="#10B981"
            emissiveIntensity={1.6}
          />
        </mesh>
        {/* Metallic gull-wing pins on all 4 sides */}
        {pinOffsets.map((p, idx) => (
          <React.Fragment key={idx}>
            <mesh position={[p, -0.03, 0.64]}>
              <boxGeometry args={[0.04, 0.05, 0.14]} />
              <meshStandardMaterial
                color="#cbd5e1"
                metalness={0.92}
                roughness={0.18}
              />
            </mesh>
            <mesh position={[p, -0.03, -0.64]}>
              <boxGeometry args={[0.04, 0.05, 0.14]} />
              <meshStandardMaterial
                color="#cbd5e1"
                metalness={0.92}
                roughness={0.18}
              />
            </mesh>
            <mesh position={[0.64, -0.03, p]}>
              <boxGeometry args={[0.14, 0.05, 0.04]} />
              <meshStandardMaterial
                color="#cbd5e1"
                metalness={0.92}
                roughness={0.18}
              />
            </mesh>
            <mesh position={[-0.64, -0.03, p]}>
              <boxGeometry args={[0.14, 0.05, 0.04]} />
              <meshStandardMaterial
                color="#cbd5e1"
                metalness={0.92}
                roughness={0.18}
              />
            </mesh>
          </React.Fragment>
        ))}
      </group>

      {/* Surface-Mount & Electrolytic Capacitors (Hazardous / Reusable mix) */}
      {(
        [
          [-1.85, -0.85, 0.24, 0.48, "#1e293b", "#EF4444", 1.25],
          [-1.35, -0.85, 0.2, 0.42, "#1e293b", "#EF4444", 1.1],
          [-1.85, -0.25, 0.18, 0.36, "#0f172a", "#10B981", 0.55],
          [1.85, 0.9, 0.2, 0.4, "#1e293b", "#10B981", 0.65],
          [1.38, 0.9, 0.16, 0.32, "#0f172a", "#10B981", 0.45],
        ] as [number, number, number, number, string, string, number][]
      ).map(([cx, cz, rad, h, bodyColor, stripe, explodeMult], idx) => (
        <group
          key={idx}
          position={[cx, 0.07 + h / 2 + explodeHeight * explodeMult, cz]}
        >
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[rad, rad, h, 24]} />
            <meshStandardMaterial
              color={bodyColor}
              metalness={0.45}
              roughness={0.35}
              transparent={xrayMode}
              opacity={xrayMode ? 0.65 : 1}
            />
            {xrayMode && <Edges color={stripe} />}
          </mesh>
          {/* Aluminum top vent */}
          <mesh position={[0, h / 2 + 0.004, 0]}>
            <cylinderGeometry args={[rad * 0.88, rad * 0.88, 0.01, 24]} />
            <meshStandardMaterial
              color="#d1d5db"
              metalness={0.92}
              roughness={0.22}
            />
          </mesh>
          {/* Polarity status ring */}
          <mesh
            position={[0, h / 2 + 0.012, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <ringGeometry args={[rad * 0.55, rad * 0.72, 24]} />
            <meshStandardMaterial
              color={stripe}
              emissive={stripe}
              emissiveIntensity={0.65}
            />
          </mesh>
        </group>
      ))}

      {/* Finned Aluminum Heatsink (Recyclable Metal) */}
      <group position={[1.75, 0.12 + explodeHeight * 0.85, -1.0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.05, 0.1, 0.85]} />
          <meshStandardMaterial
            color="#94a3b8"
            metalness={0.9}
            roughness={0.24}
            transparent={xrayMode}
            opacity={xrayMode ? 0.6 : 1}
          />
          {xrayMode && <Edges color="#F59E0B" />}
        </mesh>
        {[-0.36, -0.18, 0, 0.18, 0.36].map((fz, i) => (
          <mesh key={i} castShadow position={[0, 0.22, fz]}>
            <boxGeometry args={[1.02, 0.34, 0.055]} />
            <meshStandardMaterial
              color="#cbd5e1"
              metalness={0.92}
              roughness={0.2}
              transparent={xrayMode}
              opacity={xrayMode ? 0.6 : 1}
            />
          </mesh>
        ))}
      </group>

      {/* Copper Toroidal Inductor */}
      <group position={[-1.65, 0.22 + explodeHeight * 0.75, 1.05]}>
        <mesh castShadow rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.24, 0.09, 16, 32]} />
          <meshStandardMaterial
            color="#d97706"
            metalness={0.92}
            roughness={0.22}
            emissive={xrayMode ? "#F59E0B" : "#000000"}
            emissiveIntensity={xrayMode ? 0.5 : 0}
          />
        </mesh>
      </group>

      {/* Gold Pin Header Strip */}
      <group position={[1.35, 0.1 + explodeHeight * 0.5, 1.48]}>
        <mesh castShadow>
          <boxGeometry args={[1.3, 0.08, 0.22]} />
          <meshStandardMaterial color="#0f172a" roughness={0.6} />
        </mesh>
        {[-0.5, -0.3, -0.1, 0.1, 0.3, 0.5].map((px, i) => (
          <React.Fragment key={i}>
            <mesh position={[px, 0.12, -0.05]}>
              <boxGeometry args={[0.035, 0.2, 0.035]} />
              <meshStandardMaterial
                color="#f59e0b"
                metalness={0.95}
                roughness={0.15}
              />
            </mesh>
            <mesh position={[px, 0.12, 0.05]}>
              <boxGeometry args={[0.035, 0.2, 0.035]} />
              <meshStandardMaterial
                color="#f59e0b"
                metalness={0.95}
                roughness={0.15}
              />
            </mesh>
          </React.Fragment>
        ))}
      </group>

      {/* SMD Ceramic Capacitors & Crystal Oscillator */}
      <mesh
        castShadow
        position={[0.0, 0.14 + explodeHeight * 0.6, -1.15]}
      >
        <boxGeometry args={[0.42, 0.12, 0.2]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.15} />
      </mesh>
      {[
        [-0.78, 0.65],
        [-0.78, 0.85],
        [-0.78, 1.05],
        [0.82, -0.55],
        [0.82, -0.35],
      ].map(([sx, sz], i) => (
        <mesh
          key={i}
          castShadow
          position={[sx, 0.11 + explodeHeight * 0.32, sz]}
        >
          <boxGeometry args={[0.16, 0.06, 0.09]} />
          <meshStandardMaterial
            color="#c28e5c"
            metalness={0.3}
            roughness={0.45}
          />
        </mesh>
      ))}

      {/* Animated Copper Trace Pulses */}
      {tracePaths.map((tp, idx) => (
        <TracePulse
          key={idx}
          points={tp.points}
          color={tp.color}
          offset={tp.offset}
          speed={isAnalyzing ? 0.95 : 0.38}
          xrayMode={xrayMode}
        />
      ))}

      {/* Subtle X-Ray Laser Sweep Bar */}
      <mesh ref={scanBarRef} position={[0, 0.45, 0]}>
        <boxGeometry args={[5.5, 0.015, 0.04]} />
        <meshStandardMaterial
          color={isAnalyzing || xrayMode ? "#38bdf8" : "#10B981"}
          emissive={isAnalyzing || xrayMode ? "#38bdf8" : "#10B981"}
          emissiveIntensity={isAnalyzing ? 2.4 : 0.9}
          transparent
          opacity={isAnalyzing ? 0.85 : 0.35}
        />
      </mesh>
    </group>
  );
}

/** Interactive 3D bounding pedestal extruded from normalized Gemini box_2d [ymin, xmin, ymax, xmax] */
function ComponentPedestal({
  component,
  index,
  boardW,
  boardD,
  explodeHeight,
  isSelected,
  isHovered,
  onSelect,
  onHover,
}: {
  component: SalvageComponent;
  index: number;
  boardW: number;
  boardD: number;
  explodeHeight: number;
  isSelected: boolean;
  isHovered: boolean;
  onSelect: () => void;
  onHover: (hovering: boolean) => void;
}) {
  const pedestalGroupRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.Mesh>(null);
  const tetherRef = useRef<THREE.Mesh>(null);
  const meta = CATEGORY_META[component.category] ?? CATEGORY_META.reusable;

  const [ymin, xmin, ymax, xmax] = component.box_2d;
  const cx = ((xmin + xmax) / 2000 - 0.5) * boardW;
  const cz = ((ymin + ymax) / 2000 - 0.5) * boardD;
  const width = Math.max(0.18, ((xmax - xmin) / 1000) * boardW);
  const depth = Math.max(0.18, ((ymax - ymin) / 1000) * boardD);

  const baseHeight =
    component.category === "hazardous"
      ? 0.36
      : component.category === "recyclable_metal"
      ? 0.28
      : 0.22;

  const targetExplodeY = getPedestalExplodeOffset(
    component,
    index,
    explodeHeight
  );

  useFrame((_, delta) => {
    const dt = Math.min(1, delta * 10);
    if (pedestalGroupRef.current) {
      pedestalGroupRef.current.position.y = THREE.MathUtils.lerp(
        pedestalGroupRef.current.position.y,
        targetExplodeY,
        dt
      );
    }
    if (tetherRef.current && pedestalGroupRef.current) {
      const currentY = pedestalGroupRef.current.position.y;
      const tetherLen = Math.max(0.001, currentY);
      tetherRef.current.visible = currentY > 0.03;
      tetherRef.current.scale.y = tetherLen;
      tetherRef.current.position.y = 0.08 + tetherLen / 2;
    }
    if (meshRef.current) {
      const targetScaleY = isSelected ? 1.45 : isHovered ? 1.25 : 1.0;
      meshRef.current.scale.y = THREE.MathUtils.lerp(
        meshRef.current.scale.y,
        targetScaleY,
        dt
      );
      meshRef.current.position.y =
        0.08 + (baseHeight * meshRef.current.scale.y) / 2;
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect();
  };

  return (
    <group position={[cx, 0, cz]}>
      {/* Footprint pad glow on PCB surface */}
      <mesh position={[0, 0.081, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[width * 1.04, depth * 1.04]} />
        <meshBasicMaterial
          color={meta.hex}
          transparent
          opacity={isSelected ? 0.38 : isHovered ? 0.28 : 0.14}
        />
      </mesh>

      {/* Exploded-view vertical CAD tether connecting PCB pad to lifted pedestal */}
      <mesh ref={tetherRef} position={[0, 0.08, 0]} visible={false}>
        <cylinderGeometry args={[0.011, 0.011, 1, 8]} />
        <meshBasicMaterial
          color={isSelected ? "#ffffff" : meta.hex}
          transparent
          opacity={0.75}
        />
      </mesh>

      {/* Lifted Pedestal + Floating Label */}
      <group ref={pedestalGroupRef}>
        <mesh
          ref={meshRef}
          position={[0, 0.08 + baseHeight / 2, 0]}
          onClick={handleClick}
          onPointerOver={(e) => {
            e.stopPropagation();
            document.body.style.cursor = "pointer";
            onHover(true);
          }}
          onPointerOut={(e) => {
            e.stopPropagation();
            document.body.style.cursor = "auto";
            onHover(false);
          }}
        >
          <boxGeometry args={[width, baseHeight, depth]} />
          <meshPhysicalMaterial
            color={meta.hex}
            emissive={meta.emissiveHex}
            emissiveIntensity={isSelected ? 0.95 : isHovered ? 0.65 : 0.28}
            transparent
            opacity={isSelected ? 0.48 : isHovered ? 0.4 : 0.28}
            roughness={0.2}
            metalness={0.1}
            transmission={0.15}
          />
          <Edges
            color={isSelected ? "#ffffff" : meta.hex}
            threshold={15}
            scale={1.005}
          />
        </mesh>

        {/* Floating index & label pin when selected or hovered */}
        {(isSelected || isHovered) && (
          <Html
            position={[
              0,
              0.08 + baseHeight * (isSelected ? 1.65 : 1.38) + 0.18,
              0,
            ]}
            center
            distanceFactor={8}
            zIndexRange={[20, 0]}
          >
            <div
              onClick={(e) => {
                e.stopPropagation();
                onSelect();
              }}
              className="pointer-events-auto cursor-pointer select-none whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11px] font-medium shadow-xl backdrop-blur-md"
              style={{
                backgroundColor: "rgba(7, 11, 20, 0.92)",
                borderColor: meta.hex,
                color: "#f8fafc",
                boxShadow: `0 0 18px ${meta.hex}44`,
              }}
            >
              <span
                className="mr-1.5 inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: meta.hex }}
              />
              <span className="mr-1 font-mono text-slate-400">
                #{index + 1}
              </span>
              <span>{component.name}</span>
            </div>
          </Html>
        )}
      </group>
    </group>
  );
}

/** Textured uploaded/sample board + 3D extruded pedestals */
function AnalyzedPcbTwin({
  imageUrl,
  components,
  selectedIndex,
  hoveredIndex,
  onSelectComponent,
  onHoverComponent,
  onAspectDetected,
  explodeHeight,
  xrayMode,
  isAnalyzing,
}: {
  imageUrl: string;
  components: SalvageComponent[];
  selectedIndex: number | null;
  hoveredIndex: number | null;
  onSelectComponent: (index: number | null) => void;
  onHoverComponent: (index: number | null) => void;
  onAspectDetected: (aspect: number) => void;
  explodeHeight: number;
  xrayMode: boolean;
  isAnalyzing: boolean;
}) {
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  const [aspect, setAspect] = useState<number>(4 / 3);
  const scanRef = useRef<THREE.Mesh>(null);

  useEffect(() => {
    let active = true;
    const loader = new THREE.TextureLoader();
    loader.load(
      imageUrl,
      (loaded) => {
        if (!active) {
          loaded.dispose();
          return;
        }
        loaded.colorSpace = THREE.SRGBColorSpace;
        loaded.anisotropy = 8;
        loaded.needsUpdate = true;
        const img = loaded.image as HTMLImageElement | undefined;
        if (img && img.width && img.height) {
          const detected = Math.min(2.1, Math.max(0.55, img.width / img.height));
          setAspect(detected);
          onAspectDetected(detected);
        }
        setTexture((prev) => {
          prev?.dispose();
          return loaded;
        });
      },
      undefined,
      () => {
        if (active) setTexture(null);
      }
    );

    return () => {
      active = false;
    };
  }, [imageUrl, onAspectDetected]);

  useEffect(() => {
    return () => {
      texture?.dispose();
    };
  }, [texture]);

  const boardW = aspect >= 1 ? 5.6 : 5.6 * aspect;
  const boardD = aspect >= 1 ? 5.6 / aspect : 5.6;

  useFrame(({ clock }) => {
    if (scanRef.current && isAnalyzing) {
      scanRef.current.position.z =
        Math.sin(clock.getElapsedTime() * 3.4) * (boardD * 0.48);
    }
  });

  return (
    <group>
      {/* FR4 Substrate Chassis */}
      <mesh
        receiveShadow
        castShadow
        position={[0, 0, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectComponent(null);
        }}
      >
        <boxGeometry args={[boardW + 0.16, 0.15, boardD + 0.16]} />
        <meshStandardMaterial
          color={xrayMode ? "#082f49" : "#0a1628"}
          metalness={xrayMode ? 0.15 : 0.35}
          roughness={xrayMode ? 0.25 : 0.48}
          emissive={xrayMode ? "#0284c7" : "#000000"}
          emissiveIntensity={xrayMode ? 0.35 : 0}
          transparent={xrayMode}
          opacity={xrayMode ? 0.28 : 1}
        />
        <Edges
          color={xrayMode ? "#38bdf8" : "#1e293b"}
          opacity={xrayMode ? 0.9 : 1}
          transparent={xrayMode}
        />
      </mesh>

      {/* Mapped Uploaded / Sample PCB Image Surface */}
      <mesh
        receiveShadow
        position={[0, 0.077, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectComponent(null);
        }}
      >
        <planeGeometry args={[boardW, boardD]} />
        {texture ? (
          <meshStandardMaterial
            map={texture}
            emissiveMap={texture}
            emissive={xrayMode ? "#38bdf8" : "#ffffff"}
            emissiveIntensity={xrayMode ? 0.5 : 0.42}
            roughness={0.4}
            metalness={0.1}
            color={xrayMode ? "#7dd3fc" : "#ffffff"}
            transparent={xrayMode}
            opacity={xrayMode ? 0.48 : 1}
          />
        ) : (
          <meshStandardMaterial
            color="#0f172a"
            roughness={0.4}
            metalness={0.1}
            transparent={xrayMode}
            opacity={xrayMode ? 0.35 : 1}
          />
        )}
      </mesh>

      {/* X-Ray Internal Diagnostic Wireframe Grid */}
      {xrayMode && (
        <gridHelper
          args={[Math.max(boardW, boardD), 16, "#38bdf8", "#0c4a6e"]}
          position={[0, 0.079, 0]}
        />
      )}

      {/* Active X-Ray Scan Laser while analyzing */}
      {isAnalyzing && (
        <mesh ref={scanRef} position={[0, 0.25, 0]}>
          <boxGeometry args={[boardW + 0.2, 0.025, 0.05]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#38bdf8"
            emissiveIntensity={2.8}
            transparent
            opacity={0.9}
          />
        </mesh>
      )}

      {/* Extruded 3D Bounding Pedestals */}
      {components.map((comp, idx) => (
        <ComponentPedestal
          key={`${comp.name}-${idx}`}
          component={comp}
          index={idx}
          boardW={boardW}
          boardD={boardD}
          explodeHeight={explodeHeight}
          isSelected={selectedIndex === idx}
          isHovered={hoveredIndex === idx}
          onSelect={() => onSelectComponent(idx)}
          onHover={(hovering) => onHoverComponent(hovering ? idx : null)}
        />
      ))}
    </group>
  );
}

/** Smoothly lerps OrbitControls target and camera position when a pedestal is selected or reset */
function CameraRig({
  selectedComponent,
  selectedIndex,
  boardAspect,
  explodeHeight,
  resetNonce,
  autoRotate,
}: {
  selectedComponent: SalvageComponent | null;
  selectedIndex: number | null;
  boardAspect: number;
  explodeHeight: number;
  resetNonce: number;
  autoRotate: boolean;
}) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const desiredPos = useRef(DEFAULT_CAMERA_POS.clone());
  const desiredTarget = useRef(DEFAULT_TARGET.clone());
  const isAnimating = useRef(false);

  useEffect(() => {
    const boardW = boardAspect >= 1 ? 5.6 : 5.6 * boardAspect;
    const boardD = boardAspect >= 1 ? 5.6 / boardAspect : 5.6;

    if (selectedComponent && selectedIndex !== null) {
      const [ymin, xmin, ymax, xmax] = selectedComponent.box_2d;
      const cx = ((xmin + xmax) / 2000 - 0.5) * boardW;
      const cz = ((ymin + ymax) / 2000 - 0.5) * boardD;
      const cy =
        0.22 +
        getPedestalExplodeOffset(selectedComponent, selectedIndex, explodeHeight);
      desiredTarget.current.set(cx, cy, cz);
      desiredPos.current.set(cx + 0.65, cy + 2.15, cz + 2.45);
      isAnimating.current = true;
    } else {
      desiredTarget.current.copy(DEFAULT_TARGET);
      desiredPos.current.copy(DEFAULT_CAMERA_POS);
      isAnimating.current = true;
    }
  }, [selectedComponent, selectedIndex, boardAspect, explodeHeight, resetNonce]);

  useFrame((_, delta) => {
    if (!isAnimating.current || !controlsRef.current) return;
    const step = Math.min(1, delta * 5.2);
    camera.position.lerp(desiredPos.current, step);
    controlsRef.current.target.lerp(desiredTarget.current, step);
    controlsRef.current.update();

    if (
      camera.position.distanceTo(desiredPos.current) < 0.03 &&
      controlsRef.current.target.distanceTo(desiredTarget.current) < 0.03
    ) {
      isAnimating.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.07}
      autoRotate={autoRotate}
      autoRotateSpeed={1.6}
      minDistance={1.6}
      maxDistance={12}
      maxPolarAngle={Math.PI / 2 - 0.08}
      onStart={() => {
        // Yield immediate control back to the user if they drag/zoom
        isAnimating.current = false;
      }}
    />
  );
}

export default function Pcb3DViewer({
  imageUrl,
  components,
  selectedIndex,
  hoveredIndex,
  onSelectComponent,
  onHoverComponent,
  onOpenLocator,
  cameraResetNonce,
  isAnalyzing,
  explodeHeight: controlledExplode,
  onExplodeHeightChange,
  xrayMode: controlledXray,
  onXrayModeChange,
  autoRotate = false,
}: Pcb3DViewerProps) {
  const [boardAspect, setBoardAspect] = useState<number>(4 / 3);
  const [internalExplode, setInternalExplode] = useState<number>(0);
  const [internalXray, setInternalXray] = useState<boolean>(false);

  const explodeHeight = controlledExplode ?? internalExplode;
  const setExplodeHeight = onExplodeHeightChange ?? setInternalExplode;
  const xrayMode = controlledXray ?? internalXray;
  const setXrayMode = (next: boolean | ((prev: boolean) => boolean)) => {
    const resolved = typeof next === "function" ? next(xrayMode) : next;
    if (onXrayModeChange) {
      onXrayModeChange(resolved);
    } else {
      setInternalXray(resolved);
    }
  };

  const selectedComponent =
    selectedIndex !== null && components[selectedIndex]
      ? components[selectedIndex]
      : null;

  return (
    <div className="relative h-full w-full bg-[#070B14]">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 5.2, 5.8], fov: 42, near: 0.1, far: 100 }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        onPointerMissed={() => onSelectComponent(null)}
      >
        <color attach="background" args={["#070B14"]} />
        <fog attach="fog" args={["#070B14", 13, 28]} />

        {/* Bright Studio Lighting Rig for crisp PCB visibility */}
        <ambientLight intensity={1.15} />
        <hemisphereLight args={["#f1f5f9", "#1e293b", 0.95]} />
        <directionalLight
          castShadow
          position={[4.5, 8.5, 5.5]}
          intensity={2.2}
          shadow-mapSize={[1024, 1024]}
          shadow-camera-near={1}
          shadow-camera-far={20}
          shadow-camera-left={-5}
          shadow-camera-right={5}
          shadow-camera-top={5}
          shadow-camera-bottom={-5}
        />
        <directionalLight position={[-5, 6, -4]} intensity={0.9} color="#e2e8f0" />
        <pointLight position={[-4, 3, -3]} intensity={0.85} color="#10B981" />
        <pointLight position={[4, 2.5, -3.5]} intensity={0.75} color="#38bdf8" />

        {/* Local procedural Studio Environment (zero external HDRI fetch failures) */}
        <Environment resolution={256}>
          <group rotation={[-Math.PI / 3, 0, 1]}>
            <Lightformer
              form="rect"
              intensity={3.0}
              position={[0, 5, -4]}
              scale={[12, 5, 1]}
              color="#f8fafc"
            />
            <Lightformer
              form="rect"
              intensity={1.8}
              position={[-6, 2, 2]}
              scale={[6, 3, 1]}
              color="#10B981"
            />
            <Lightformer
              form="rect"
              intensity={1.5}
              position={[6, 2, 1]}
              scale={[6, 3, 1]}
              color="#38bdf8"
            />
            <Lightformer
              form="ring"
              intensity={1.6}
              position={[0, 8, 0]}
              scale={[6, 6, 1]}
              color="#ffffff"
            />
          </group>
        </Environment>

        {/* Subtle Workbench Grid */}
        <gridHelper
          args={[22, 44, "#132238", "#0c1424"]}
          position={[0, -0.42, 0]}
        />

        {/* Board Twin: Hero Procedural PCB vs Analyzed Mapped Board */}
        {imageUrl ? (
          <AnalyzedPcbTwin
            imageUrl={imageUrl}
            components={components}
            selectedIndex={selectedIndex}
            hoveredIndex={hoveredIndex}
            onSelectComponent={onSelectComponent}
            onHoverComponent={onHoverComponent}
            onAspectDetected={setBoardAspect}
            explodeHeight={explodeHeight}
            xrayMode={xrayMode}
            isAnalyzing={isAnalyzing}
          />
        ) : (
          <HeroProceduralPcb
            isAnalyzing={isAnalyzing}
            explodeHeight={explodeHeight}
            xrayMode={xrayMode}
          />
        )}

        <ContactShadows
          position={[0, -0.41, 0]}
          opacity={0.55}
          scale={13}
          blur={2.4}
          far={4}
          color="#020617"
        />

        <CameraRig
          selectedComponent={selectedComponent}
          selectedIndex={selectedIndex}
          boardAspect={boardAspect}
          explodeHeight={explodeHeight}
          resetNonce={cameraResetNonce}
          autoRotate={autoRotate}
        />
      </Canvas>

      {/* MINIMAL FLOATING BOTTOM-CENTER TOOLBAR: EXPLODED VIEW, X-RAY, FIND REPAIR / DROP-OFF */}
      <div className="pointer-events-none fixed inset-x-0 bottom-11 z-10 flex justify-center px-3 lg:left-[18.75rem] lg:right-[20.75rem]">
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2.5 rounded-full border border-white/10 bg-[#070B14]/75 px-3.5 py-1.5 text-[11px] shadow-2xl backdrop-blur-xl">
          <div className="flex items-center gap-2">
            <Layers className="h-3.5 w-3.5 text-emerald-400" />
            <label
              htmlFor="explode-height-slider"
              className="font-medium text-slate-200"
            >
              Exploded View
            </label>
            <input
              id="explode-height-slider"
              type="range"
              min={0}
              max={2.2}
              step={0.05}
              value={explodeHeight}
              onChange={(e) => setExplodeHeight(parseFloat(e.target.value))}
              className="h-1 w-20 cursor-pointer accent-emerald-400 sm:w-24"
            />
            <span className="w-7 text-right font-mono text-[10px] text-emerald-300">
              {explodeHeight.toFixed(1)}x
            </span>
          </div>

          <span className="h-3.5 w-px bg-white/10" />

          <button
            type="button"
            onClick={() => setXrayMode((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
              xrayMode
                ? "border-cyan-400/60 bg-cyan-500/20 text-cyan-200 shadow-[0_0_14px_rgba(34,211,238,0.28)]"
                : "border-white/10 bg-white/5 text-slate-300 hover:border-white/25 hover:text-white"
            }`}
          >
            <Scan className="h-3 w-3" />
            <span>X-Ray</span>
          </button>

          <button
            type="button"
            onClick={onOpenLocator}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-slate-200 transition hover:border-emerald-400/50 hover:text-emerald-200"
          >
            <MapPin className="h-3 w-3 text-emerald-400" />
            <span>Find Repair / Drop-Off</span>
          </button>
        </div>
      </div>
    </div>
  );
}
