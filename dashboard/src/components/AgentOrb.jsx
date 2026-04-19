import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Text } from "@react-three/drei";

const STATUS_CONFIG = {
  idle: { color: "#334155", emissive: "#000000" },
  active: { color: "#8b5cf6", emissive: "#4c1d95" },
  done: { color: "#10b981", emissive: "#065f46" },
  error: { color: "#ef4444", emissive: "#7f1d1d" },
};

export default function AgentOrb({ agentName, status }) {
  const orbRef = useRef(null);
  const wireframeRef = useRef(null);
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.idle;

  useFrame(({ clock }) => {
    const pulse = status === "active" ? 1 + 0.1 * Math.sin(clock.getElapsedTime() * 3) : 1;

    if (orbRef.current) {
      orbRef.current.scale.setScalar(pulse);
    }

    if (wireframeRef.current) {
      wireframeRef.current.scale.setScalar(pulse);
    }
  });

  return (
    <group>
      <mesh ref={orbRef}>
        <sphereGeometry args={[0.8, 32, 32]} />
        <meshStandardMaterial
          color={config.color}
          emissive={config.emissive}
          emissiveIntensity={status === "idle" ? 0 : 1}
          roughness={0.35}
          metalness={0.2}
        />
      </mesh>

      {status === "active" && (
        <mesh ref={wireframeRef} scale={1.15}>
          <sphereGeometry args={[0.8, 32, 32]} />
          <meshBasicMaterial color={config.color} wireframe transparent opacity={0.3} />
        </mesh>
      )}

      {status === "done" && (
        <pointLight color={config.color} intensity={1.8} distance={4} />
      )}

      <Text
        position={[0, -1.35, 0]}
        fontSize={0.3}
        color="#ffffff"
        anchorX="center"
        anchorY="middle"
      >
        {agentName}
      </Text>
    </group>
  );
}
