import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";

const PARTICLE_COUNT = 200;
const SPACE_MIN = -15;
const SPACE_MAX = 15;
const CONNECTION_DISTANCE = 4;
const MAX_DRIFT = 0.002;
const PURPLE = new THREE.Color("#8b5cf6");
const CYAN = new THREE.Color("#06b6d4");

function ParticleField() {
  const pointsRef = useRef(null);
  const linesRef = useRef(null);

  const { positions, colors, velocities, linePositions } = useMemo(() => {
    const positions = new Float32Array(PARTICLE_COUNT * 3);
    const colors = new Float32Array(PARTICLE_COUNT * 3);
    const velocities = new Float32Array(PARTICLE_COUNT * 3);
    const linePositions = new Float32Array(PARTICLE_COUNT * PARTICLE_COUNT * 3);

    for (let i = 0; i < PARTICLE_COUNT; i += 1) {
      const x = THREE.MathUtils.randFloat(SPACE_MIN, SPACE_MAX);
      const y = THREE.MathUtils.randFloat(SPACE_MIN, SPACE_MAX);
      const z = THREE.MathUtils.randFloat(SPACE_MIN, SPACE_MAX);
      const color = PURPLE.clone().lerp(CYAN, Math.random());

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;

      velocities[i * 3] = THREE.MathUtils.randFloatSpread(MAX_DRIFT);
      velocities[i * 3 + 1] = THREE.MathUtils.randFloatSpread(MAX_DRIFT);
      velocities[i * 3 + 2] = THREE.MathUtils.randFloatSpread(MAX_DRIFT);
    }

    return { positions, colors, velocities, linePositions };
  }, []);

  useFrame(() => {
    const points = pointsRef.current;
    const lines = linesRef.current;

    if (!points || !lines) {
      return;
    }

    const pointPositions = points.geometry.attributes.position;
    const lineAttribute = lines.geometry.attributes.position;

    for (let i = 0; i < PARTICLE_COUNT; i += 1) {
      const index = i * 3;

      positions[index] += velocities[index];
      positions[index + 1] += velocities[index + 1];
      positions[index + 2] += velocities[index + 2];

      if (positions[index] < SPACE_MIN || positions[index] > SPACE_MAX) {
        velocities[index] *= -1;
        positions[index] = THREE.MathUtils.clamp(positions[index], SPACE_MIN, SPACE_MAX);
      }
      if (positions[index + 1] < SPACE_MIN || positions[index + 1] > SPACE_MAX) {
        velocities[index + 1] *= -1;
        positions[index + 1] = THREE.MathUtils.clamp(positions[index + 1], SPACE_MIN, SPACE_MAX);
      }
      if (positions[index + 2] < SPACE_MIN || positions[index + 2] > SPACE_MAX) {
        velocities[index + 2] *= -1;
        positions[index + 2] = THREE.MathUtils.clamp(positions[index + 2], SPACE_MIN, SPACE_MAX);
      }

      pointPositions.setXYZ(i, positions[index], positions[index + 1], positions[index + 2]);
    }

    pointPositions.needsUpdate = true;

    let segmentVertexCount = 0;
    for (let i = 0; i < PARTICLE_COUNT; i += 1) {
      const i3 = i * 3;
      for (let j = i + 1; j < PARTICLE_COUNT; j += 1) {
        const j3 = j * 3;
        const dx = positions[i3] - positions[j3];
        const dy = positions[i3 + 1] - positions[j3 + 1];
        const dz = positions[i3 + 2] - positions[j3 + 2];
        const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);

        if (distance <= CONNECTION_DISTANCE) {
          lineAttribute.setXYZ(
            segmentVertexCount,
            positions[i3],
            positions[i3 + 1],
            positions[i3 + 2]
          );
          lineAttribute.setXYZ(
            segmentVertexCount + 1,
            positions[j3],
            positions[j3 + 1],
            positions[j3 + 2]
          );
          segmentVertexCount += 2;
        }
      }
    }

    lineAttribute.needsUpdate = true;
    lines.geometry.setDrawRange(0, segmentVertexCount);
  });

  return (
    <>
      <points ref={pointsRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            array={positions}
            count={PARTICLE_COUNT}
            itemSize={3}
          />
          <bufferAttribute
            attach="attributes-color"
            array={colors}
            count={PARTICLE_COUNT}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.12}
          sizeAttenuation
          transparent
          opacity={0.9}
          vertexColors
        />
      </points>

      <lineSegments ref={linesRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            array={linePositions}
            count={linePositions.length / 3}
            itemSize={3}
          />
        </bufferGeometry>
        <lineBasicMaterial color="#7c3aed" transparent opacity={0.18} />
      </lineSegments>
    </>
  );
}

export default function NeuralBackground() {
  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        zIndex: -1,
        pointerEvents: "none",
        background: "#0a0a1a",
      }}
    >
      <Canvas
        gl={{ alpha: true, antialias: true }}
        camera={{ position: [0, 0, 28], fov: 55 }}
      >
        <ParticleField />
        <OrbitControls
          autoRotate
          autoRotateSpeed={0.1}
          enableZoom={false}
          enablePan={false}
          enableRotate={false}
        />
      </Canvas>
    </div>
  );
}
