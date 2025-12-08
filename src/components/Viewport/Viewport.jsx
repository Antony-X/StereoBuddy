import React, { useRef, useCallback, Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, Grid, GizmoHelper, GizmoViewport } from '@react-three/drei'
import { useStore } from '../../store/useStore'
import SceneObjects from './SceneObjects'
import ViewportControls from './ViewportControls'
import ObjectEditor from './ObjectEditor'

/**
 * Viewport Component
 * 
 * The main 3D viewport using React Three Fiber.
 * Renders the scene with orbit controls and helpers.
 */

// Scene lighting setup
function Lights() {
    return (
        <>
            <ambientLight intensity={0.4} />
            <directionalLight position={[10, 10, 5]} intensity={0.8} />
            <directionalLight position={[-10, -10, -5]} intensity={0.3} />
        </>
    )
}

// Axes helper that shows X, Y, Z directions
function AxesDisplay() {
    const showAxes = useStore((state) => state.scene.showAxes)

    if (!showAxes) return null

    return <axesHelper args={[5]} />
}

// Grid display
function GridDisplay() {
    const showGrid = useStore((state) => state.scene.showGrid)

    if (!showGrid) return null

    return (
        <Grid
            args={[20, 20]}
            cellSize={1}
            cellThickness={0.5}
            cellColor="#333333"
            sectionSize={5}
            sectionThickness={1}
            sectionColor="#444444"
            fadeDistance={30}
            fadeStrength={1}
            followCamera={false}
            infiniteGrid={true}
        />
    )
}

// Loading fallback
import { Html, Loader } from '@react-three/drei'

function LoadingFallback() {
    return (
        <Html center>
            <div className="loader">Loading...</div>
        </Html>
    )
}

export default function Viewport() {
    const controlsRef = useRef()
    const objectCount = useStore((state) => Object.keys(state.scene.objects).length)

    const handleResetCamera = useCallback(() => {
        if (controlsRef.current) {
            controlsRef.current.reset()
        }
    }, [])

    return (
        <div className="viewport-panel">
            <Canvas
                className="viewport-canvas"
                camera={{ position: [5, 5, 5], fov: 50 }}
                gl={{ antialias: true, alpha: true }}
                dpr={[1, 2]}
            >
                <color attach="background" args={['#0a0a0a']} />

                <Lights />

                <Suspense fallback={<LoadingFallback />}>
                    <SceneObjects />
                </Suspense>

                <AxesDisplay />
                <GridDisplay />

                <OrbitControls
                    ref={controlsRef}
                    enableDamping
                    dampingFactor={0.05}
                    minDistance={1}
                    maxDistance={50}
                />

                {/* Viewport gizmo in corner */}
                <GizmoHelper alignment="bottom-right" margin={[60, 60]}>
                    <GizmoViewport
                        axisColors={['#ff4444', '#44ff44', '#4444ff']}
                        labelColor="white"
                    />
                </GizmoHelper>
            </Canvas>

            <ViewportControls onResetCamera={handleResetCamera} />

            {/* Object Editor Panel */}
            <ObjectEditor />

            {/* Info overlay */}
            <div className="viewport-info">
                <div className="viewport-info-item">
                    <span>Objects: {objectCount}</span>
                </div>
            </div>
        </div>
    )
}
