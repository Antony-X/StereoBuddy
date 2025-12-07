import React, { useRef, useMemo } from 'react'
import * as THREE from 'three'
import { useStore } from '../../store/useStore'
import { Text } from '@react-three/drei'

/**
 * SceneObjects Component
 * 
 * Renders all geometric objects from the store state.
 * Each object type has its own renderer component.
 */

// Point renderer - renders as a small sphere with optional label
function PointObject({ object, isSelected }) {
    const { position, label, color, size = 0.1 } = object

    return (
        <group position={position}>
            <mesh>
                <sphereGeometry args={[size, 16, 16]} />
                <meshStandardMaterial
                    color={isSelected ? '#3b82f6' : color}
                    emissive={isSelected ? '#3b82f6' : color}
                    emissiveIntensity={0.2}
                />
            </mesh>
            {label && (
                <Text
                    position={[0, size + 0.15, 0]}
                    fontSize={0.2}
                    color={color}
                    anchorX="center"
                    anchorY="bottom"
                    font="/fonts/inter-medium.woff"
                >
                    {label}
                </Text>
            )}
        </group>
    )
}

// Line renderer - renders as a tube between two points
function LineObject({ object, isSelected }) {
    const { start, end, label, color } = object

    const geometry = useMemo(() => {
        const points = [
            new THREE.Vector3(...start),
            new THREE.Vector3(...end),
        ]
        return new THREE.BufferGeometry().setFromPoints(points)
    }, [start, end])

    const midpoint = useMemo(() => {
        return [
            (start[0] + end[0]) / 2,
            (start[1] + end[1]) / 2 + 0.15,
            (start[2] + end[2]) / 2,
        ]
    }, [start, end])

    return (
        <group>
            <line geometry={geometry}>
                <lineBasicMaterial
                    color={isSelected ? '#3b82f6' : color}
                    linewidth={2}
                />
            </line>
            {label && (
                <Text
                    position={midpoint}
                    fontSize={0.15}
                    color={color}
                    anchorX="center"
                    anchorY="bottom"
                >
                    {label}
                </Text>
            )}
        </group>
    )
}

// Plane renderer - renders as a semi-transparent rectangle
function PlaneObject({ object, isSelected }) {
    const { position, normal, size = 2, label, color, opacity = 0.3 } = object

    const quaternion = useMemo(() => {
        const q = new THREE.Quaternion()
        const up = new THREE.Vector3(0, 1, 0)
        const normalVec = new THREE.Vector3(...normal).normalize()
        q.setFromUnitVectors(up, normalVec)
        return q
    }, [normal])

    return (
        <group position={position} quaternion={quaternion}>
            <mesh>
                <planeGeometry args={[size, size]} />
                <meshStandardMaterial
                    color={isSelected ? '#3b82f6' : color}
                    transparent
                    opacity={opacity}
                    side={THREE.DoubleSide}
                />
            </mesh>
            {/* Grid lines on the plane */}
            <gridHelper
                args={[size, 4, color, color]}
                rotation={[Math.PI / 2, 0, 0]}
                position={[0, 0.001, 0]}
            />
            {label && (
                <Text
                    position={[size / 2 + 0.1, 0, 0]}
                    fontSize={0.2}
                    color={color}
                    anchorX="left"
                    anchorY="middle"
                >
                    {label}
                </Text>
            )}
        </group>
    )
}

// Sphere renderer
function SphereObject({ object, isSelected }) {
    const { position, radius = 0.5, label, color } = object

    return (
        <group position={position}>
            <mesh>
                <sphereGeometry args={[radius, 32, 32]} />
                <meshStandardMaterial
                    color={isSelected ? '#3b82f6' : color}
                    transparent
                    opacity={0.6}
                    wireframe={false}
                />
            </mesh>
            <mesh>
                <sphereGeometry args={[radius, 16, 16]} />
                <meshBasicMaterial
                    color={color}
                    wireframe
                    transparent
                    opacity={0.3}
                />
            </mesh>
            {label && (
                <Text
                    position={[0, radius + 0.2, 0]}
                    fontSize={0.2}
                    color={color}
                    anchorX="center"
                    anchorY="bottom"
                >
                    {label}
                </Text>
            )}
        </group>
    )
}

// Vector renderer - line with arrowhead
function VectorObject({ object, isSelected }) {
    const { start, end, label, color } = object

    const arrowHelper = useMemo(() => {
        const dir = new THREE.Vector3(...end).sub(new THREE.Vector3(...start)).normalize()
        const length = new THREE.Vector3(...end).sub(new THREE.Vector3(...start)).length()
        return { dir, length }
    }, [start, end])

    const midpoint = useMemo(() => {
        return [
            (start[0] + end[0]) / 2,
            (start[1] + end[1]) / 2 + 0.15,
            (start[2] + end[2]) / 2,
        ]
    }, [start, end])

    return (
        <group position={start}>
            <arrowHelper
                args={[
                    arrowHelper.dir,
                    new THREE.Vector3(0, 0, 0),
                    arrowHelper.length,
                    isSelected ? '#3b82f6' : color,
                    arrowHelper.length * 0.15,
                    arrowHelper.length * 0.08,
                ]}
            />
            {label && (
                <Text
                    position={[
                        midpoint[0] - start[0],
                        midpoint[1] - start[1],
                        midpoint[2] - start[2],
                    ]}
                    fontSize={0.15}
                    color={color}
                    anchorX="center"
                    anchorY="bottom"
                >
                    {label}
                </Text>
            )}
        </group>
    )
}

// Angle renderer - arc between two rays from a vertex
function AngleObject({ object, isSelected }) {
    const { vertex, pointA, pointB, label, color } = object

    const arcGeometry = useMemo(() => {
        const v = new THREE.Vector3(...vertex)
        const a = new THREE.Vector3(...pointA).sub(v).normalize()
        const b = new THREE.Vector3(...pointB).sub(v).normalize()

        const angle = a.angleTo(b)
        const radius = 0.3

        // Create arc points
        const points = []
        const segments = 32
        const normal = new THREE.Vector3().crossVectors(a, b).normalize()

        for (let i = 0; i <= segments; i++) {
            const t = i / segments
            const point = a.clone().applyAxisAngle(normal, angle * t).multiplyScalar(radius)
            points.push(point.add(v.clone()))
        }

        return new THREE.BufferGeometry().setFromPoints(points)
    }, [vertex, pointA, pointB])

    return (
        <group>
            <line geometry={arcGeometry}>
                <lineBasicMaterial color={isSelected ? '#3b82f6' : color} />
            </line>
            {label && (
                <Text
                    position={vertex}
                    fontSize={0.15}
                    color={color}
                    anchorX="center"
                    anchorY="middle"
                >
                    {label}
                </Text>
            )}
        </group>
    )
}

// Polyhedron renderer
function PolyhedronObject({ object, isSelected }) {
    const { vertices, faces, label, color, opacity = 0.5 } = object

    const geometry = useMemo(() => {
        if (!vertices || vertices.length === 0) return null

        const geo = new THREE.BufferGeometry()
        const positions = []

        if (faces && faces.length > 0) {
            // Use provided faces
            for (const face of faces) {
                for (const idx of face) {
                    if (vertices[idx]) {
                        positions.push(...vertices[idx])
                    }
                }
            }
        }

        if (positions.length > 0) {
            geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
            geo.computeVertexNormals()
        }

        return geo
    }, [vertices, faces])

    const edgeGeometry = useMemo(() => {
        if (!vertices || vertices.length < 2) return null

        const points = vertices.map((v) => new THREE.Vector3(...v))
        return new THREE.BufferGeometry().setFromPoints(points)
    }, [vertices])

    const centroid = useMemo(() => {
        if (!vertices || vertices.length === 0) return [0, 0, 0]
        const sum = vertices.reduce(
            (acc, v) => [acc[0] + v[0], acc[1] + v[1], acc[2] + v[2]],
            [0, 0, 0]
        )
        return sum.map((s) => s / vertices.length)
    }, [vertices])

    if (!geometry) return null

    return (
        <group>
            <mesh geometry={geometry}>
                <meshStandardMaterial
                    color={isSelected ? '#3b82f6' : color}
                    transparent
                    opacity={opacity}
                    side={THREE.DoubleSide}
                />
            </mesh>
            {edgeGeometry && (
                <lineSegments geometry={edgeGeometry}>
                    <lineBasicMaterial color={color} />
                </lineSegments>
            )}
            {label && (
                <Text
                    position={[centroid[0], centroid[1] + 0.3, centroid[2]]}
                    fontSize={0.2}
                    color={color}
                    anchorX="center"
                    anchorY="bottom"
                >
                    {label}
                </Text>
            )}
        </group>
    )
}

// Main SceneObjects component
export default function SceneObjects() {
    const objects = useStore((state) => state.scene.objects)
    const selectedId = useStore((state) => state.scene.selectedId)
    const selectObject = useStore((state) => state.selectObject)

    const objectList = Object.values(objects)

    if (objectList.length === 0) {
        return null
    }

    return (
        <group>
            {objectList.map((obj) => {
                const isSelected = obj.id === selectedId
                const props = { object: obj, isSelected, key: obj.id }

                switch (obj.type) {
                    case 'point':
                        return <PointObject {...props} />
                    case 'line':
                        return <LineObject {...props} />
                    case 'plane':
                        return <PlaneObject {...props} />
                    case 'sphere':
                        return <SphereObject {...props} />
                    case 'vector':
                        return <VectorObject {...props} />
                    case 'angle':
                        return <AngleObject {...props} />
                    case 'polyhedron':
                        return <PolyhedronObject {...props} />
                    default:
                        console.warn(`Unknown object type: ${obj.type}`)
                        return null
                }
            })}
        </group>
    )
}
