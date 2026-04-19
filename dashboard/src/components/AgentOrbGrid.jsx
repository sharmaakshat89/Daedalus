import { Canvas } from "@react-three/fiber";
import AgentOrb from "./AgentOrb";

const AGENTS = ["PM", "Architect", "Planner", "Coder", "Reviewer", "Debugger"];
const SPACING = 2.5;

export default function AgentOrbGrid({ activeAgents = [] }) {
  const startX = -((AGENTS.length - 1) * SPACING) / 2;

  return (
    <div style={{ width: "100%", height: "200px" }}>
      <Canvas camera={{ position: [0, 0, 11], fov: 45 }}>
        <ambientLight intensity={0.55} />
        <pointLight position={[0, 3, 8]} intensity={1.2} />

        {AGENTS.map((agentName, index) => (
          <group key={agentName} position={[startX + index * SPACING, 0, 0]}>
            <AgentOrb
              agentName={agentName}
              status={activeAgents.includes(agentName) ? "active" : "idle"}
            />
          </group>
        ))}
      </Canvas>
    </div>
  );
}
