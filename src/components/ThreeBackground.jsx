import React, { useRef, useState, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Stars, MeshDistortMaterial, Float } from '@react-three/drei';

const AuraSphere = ({ isMobile }) => {
    const meshRef = useRef();
    const { viewport } = useThree();

    useFrame((state) => {
        if (meshRef.current) {
            // Subtle rotation
            meshRef.current.rotation.x = state.clock.getElapsedTime() * 0.2;
            meshRef.current.rotation.y = state.clock.getElapsedTime() * 0.3;
        }
    });

    const scaleFactor = isMobile ? 0.6 : 1;

    return (
        <Float speed={2} rotationIntensity={0.5} floatIntensity={1}>
            <mesh ref={meshRef} position={[isMobile ? 1.5 : 4, isMobile ? 2 : 0, -5]} scale={[2.5 * scaleFactor, 2.5 * scaleFactor, 2.5 * scaleFactor]}>
                <sphereGeometry args={[1, isMobile ? 32 : 64, isMobile ? 32 : 64]} />
                <MeshDistortMaterial
                    color="#4f46e5" // Indigo-ish
                    attach="material"
                    distort={0.4} // Strength of distortion
                    speed={2} // Speed of distortion
                    roughness={0.2}
                    metalness={0.8}
                />
            </mesh>
            <mesh position={[isMobile ? -1.5 : -4, isMobile ? -3 : -2, -8]} scale={[1.8 * scaleFactor, 1.8 * scaleFactor, 1.8 * scaleFactor]}>
                <sphereGeometry args={[1, isMobile ? 32 : 64, isMobile ? 32 : 64]} />
                <MeshDistortMaterial
                    color="#a855f7" // Purple
                    attach="material"
                    distort={0.3}
                    speed={1.5}
                    roughness={0.2}
                    metalness={0.8}
                />
            </mesh>
        </Float>
    );
};

const ThreeBackground = () => {
    const [isMobile, setIsMobile] = useState(false);

    useEffect(() => {
        const checkMobile = () => {
            setIsMobile(window.innerWidth < 768);
        };
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    return (
        <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            zIndex: -1,
            pointerEvents: 'none', // Allow clicks to pass through
            opacity: 0.6 // Subtle blending with the CSS gradient
        }}>
            <Canvas camera={{ position: [0, 0, 5] }} dpr={[1, 2]}> {/* Limit pixel ratio for performance */}
                <ambientLight intensity={0.5} />
                <directionalLight position={[10, 10, 5]} intensity={1} />
                <pointLight position={[-10, -10, -5]} intensity={0.5} color="#06b6d4" />

                <Stars
                    radius={100}
                    depth={50}
                    count={isMobile ? 1500 : 5000}
                    factor={4}
                    saturation={0}
                    fade
                    speed={1}
                />
                <AuraSphere isMobile={isMobile} />
            </Canvas>
        </div>
    );
};

export default ThreeBackground;
