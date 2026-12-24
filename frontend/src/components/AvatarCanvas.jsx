import React, { useMemo } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";

function number(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function Avatar({ measurements }) {
  const dimensions = useMemo(() => {
    const height = number(measurements.height, 168);
    const chest = number(measurements.chest, 92);
    const waist = number(measurements.waist, 76);
    const hips = number(measurements.hips, 96);
    const shoulders = number(measurements.shoulders, 42);
    return {
      heightScale: height / 168,
      chestScale: chest / 92,
      waistScale: waist / 76,
      hipsScale: hips / 96,
      shoulderScale: shoulders / 42,
    };
  }, [measurements]);

  const skin = "#d7a27f";
  const clothing = "#b7a99a";
  const pants = "#77899c";

  return (
    <group scale={[dimensions.heightScale, dimensions.heightScale, dimensions.heightScale]} position={[0, -1.45, 0]}>
      <mesh position={[0, 2.62, 0]} castShadow>
        <sphereGeometry args={[0.42, 32, 32]} />
        <meshStandardMaterial color={skin} roughness={0.78} />
      </mesh>
      <mesh position={[0, 2.83, -0.03]} scale={[1.02, 0.72, 1]} castShadow>
        <sphereGeometry args={[0.43, 32, 32]} />
        <meshStandardMaterial color="#46342f" roughness={0.9} />
      </mesh>
      <mesh position={[0, 2.03, 0]} scale={[dimensions.chestScale, 1, dimensions.chestScale * 0.72]} castShadow>
        <capsuleGeometry args={[0.48, 0.85, 8, 20]} />
        <meshStandardMaterial color={clothing} roughness={0.72} />
      </mesh>
      <mesh position={[0, 1.36, 0]} scale={[dimensions.waistScale, 1, dimensions.waistScale * 0.72]} castShadow>
        <cylinderGeometry args={[0.43, 0.52, 0.58, 24]} />
        <meshStandardMaterial color={clothing} roughness={0.72} />
      </mesh>
      <mesh position={[0, 0.98, 0]} scale={[dimensions.hipsScale, 1, dimensions.hipsScale * 0.72]} castShadow>
        <sphereGeometry args={[0.55, 24, 24]} />
        <meshStandardMaterial color={pants} roughness={0.8} />
      </mesh>
      {[-1, 1].map((side) => (
        <React.Fragment key={side}>
          <mesh
            position={[side * (0.65 * dimensions.shoulderScale), 1.93, 0]}
            rotation={[0, 0, side * -0.12]}
            castShadow
          >
            <capsuleGeometry args={[0.14, 1.05, 8, 14]} />
            <meshStandardMaterial color={skin} roughness={0.78} />
          </mesh>
          <mesh position={[side * (0.27 * dimensions.hipsScale), 0.25, 0]} castShadow>
            <capsuleGeometry args={[0.19, 1.25, 8, 16]} />
            <meshStandardMaterial color={pants} roughness={0.78} />
          </mesh>
        </React.Fragment>
      ))}
    </group>
  );
}

export default function AvatarCanvas({ measurements }) {
  return (
    <div className="avatar-canvas" aria-label="Interactive 3D avatar">
      <Canvas camera={{ position: [0, 1.2, 4.6], fov: 34 }} shadows dpr={[1, 1.5]}>
        <color attach="background" args={["#f6ede5"]} />
        <ambientLight intensity={1.45} />
        <directionalLight position={[3, 5, 4]} intensity={2.2} castShadow />
        <directionalLight position={[-4, 2, -2]} intensity={0.8} />
        <Avatar measurements={measurements} />
        <mesh position={[0, -1.45, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[1.55, 48]} />
          <meshStandardMaterial color="#d9c7b9" transparent opacity={0.42} />
        </mesh>
        <OrbitControls
          makeDefault
          enablePan={false}
          enableDamping
          minDistance={3.2}
          maxDistance={6.2}
          minPolarAngle={Math.PI / 3}
          maxPolarAngle={Math.PI / 1.65}
          target={[0, 0.35, 0]}
        />
      </Canvas>
      <span className="avatar-canvas-help">Drag to rotate · Scroll to zoom</span>
    </div>
  );
}
