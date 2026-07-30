'use client';

import { Suspense, useRef, useState, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  useGLTF,
  Environment,
  ContactShadows,
  Float,
} from '@react-three/drei';
import * as THREE from 'three';

/* ============================================
   Chair 3D Model — auto-rotation
   ============================================ */
function ChairModel() {
  const { scene } = useGLTF('/chairModernFrameCushion.glb');
  const groupRef = useRef<THREE.Group>(null!);

  useEffect(() => {
    scene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
  }, [scene]);

  useFrame((_state, delta) => {
    if (!groupRef.current) return;

    // Smooth continuous auto-rotation
    groupRef.current.rotation.y += delta * 0.3;

    // Subtle floating bob
    groupRef.current.position.y = THREE.MathUtils.lerp(
      groupRef.current.position.y,
      -0.5 + Math.sin(Date.now() * 0.001) * 0.05,
      delta * 2
    );
  });

  return (
    <group ref={groupRef} position={[1.5, -0.5, 0]} scale={2.2}>
      <primitive object={scene} />
    </group>
  );
}

/* ============================================
   Scene Lights — Cobalt Blue palette harmony
   ============================================ */
function SceneLights() {
  return (
    <>
      <ambientLight intensity={0.6} color="#f0f4ff" />
      <directionalLight
        position={[5, 8, 5]}
        intensity={1.2}
        color="#ffffff"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <directionalLight
        position={[-3, 4, -2]}
        intensity={0.4}
        color="#bfdbfe"
      />
      <spotLight
        position={[0, 10, 0]}
        angle={0.5}
        penumbra={1}
        intensity={0.5}
        color="#dbeafe"
      />
      <pointLight position={[0, 2, -5]} intensity={0.3} color="#93c5fd" />
    </>
  );
}

/* ============================================
   Camera Rig — responsive positioning
   ============================================ */
function CameraRig() {
  const { viewport } = useThree();

  useFrame(({ camera }) => {
    const isMobile = viewport.width < 6;
    const targetZ = isMobile ? 5.5 : 4;
    const targetX = isMobile ? 0 : -1.5;
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetZ, 0.02);
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetX, 0.02);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, 0.8, 0.02);
    camera.lookAt(1.5, 0, 0);
  });

  return null;
}

/* ============================================
   Scene Content
   ============================================ */
function SceneContent() {
  return (
    <>
      <CameraRig />
      <SceneLights />
      <Environment preset="city" />
      <Float speed={1.5} rotationIntensity={0.1} floatIntensity={0.3}>
        <ChairModel />
      </Float>
      <ContactShadows
        position={[1.5, -1.2, 0]}
        opacity={0.35}
        scale={8}
        blur={2.5}
        far={4}
        color="#1e3a8a"
      />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.21, 0]} receiveShadow>
        <planeGeometry args={[20, 20]} />
        <meshStandardMaterial
          color="#f8fafc"
          transparent
          opacity={0.5}
          roughness={0.9}
        />
      </mesh>
    </>
  );
}

/* ============================================
   Loading Fallback
   ============================================ */
function LoadingScreen({ onLoaded }: { onLoaded: () => void }) {
  useEffect(() => {
    onLoaded();
  }, [onLoaded]);
  return null;
}

/* ============================================
   Main ChairScene Export
   ============================================ */
export default function ChairScene() {
  const [isLoaded, setIsLoaded] = useState(false);

  return (
    <div className="hero-3d-canvas-container">
      <div className={`hero-3d-loader ${isLoaded ? 'loaded' : ''}`}>
        <div className="loader-spinner" />
        <span className="loader-text">در حال بارگذاری...</span>
      </div>

      <Canvas
        shadows
        dpr={[1, 2]}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.1,
        }}
        camera={{ position: [-1.5, 0.8, 4], fov: 45 }}
        style={{ background: 'linear-gradient(180deg, #f0f4ff 0%, #f8fafc 50%, #ffffff 100%)' }}
      >
        <Suspense fallback={null}>
          <SceneContent />
          <LoadingScreen onLoaded={() => setIsLoaded(true)} />
        </Suspense>
      </Canvas>
    </div>
  );
}

useGLTF.preload('/chairModernFrameCushion.glb');
