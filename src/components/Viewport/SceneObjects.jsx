import React, { useRef, useMemo } from 'react'
import * as THREE from 'three'
import { useStore } from '../../store/useStore'
import { Text, Billboard, TransformControls } from '@react-three/drei'

/**
 * SceneObjects Component
 * 
 * Renders all geometric objects from the store state.
 * Each object type has its own renderer component.
 */

/**
 * Normalize label text by converting Unicode subscripts/superscripts to regular characters.
 * This prevents font rendering issues with special Unicode characters.
 */
function normalizeLabel(label) {
    if (!label) return ''

    // Unicode subscript digits to regular digits
    const subscriptMap = {
        '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4',
        '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9',
        '₊': '+', '₋': '-', '₌': '=', '₍': '(', '₎': ')',
        'ₐ': 'a', 'ₑ': 'e', 'ₕ': 'h', 'ᵢ': 'i', 'ⱼ': 'j',
        'ₖ': 'k', 'ₗ': 'l', 'ₘ': 'm', 'ₙ': 'n', 'ₒ': 'o',
        'ₚ': 'p', 'ᵣ': 'r', 'ₛ': 's', 'ₜ': 't', 'ᵤ': 'u',
        'ᵥ': 'v', 'ₓ': 'x',
    }

    // Unicode superscript digits to regular digits  
    const superscriptMap = {
        '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4',
        '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9',
        '⁺': '+', '⁻': '-', '⁼': '=', '⁽': '(', '⁾': ')',
        'ⁿ': 'n', 'ⁱ': 'i',
    }

    let result = label
    for (const [unicode, replacement] of Object.entries(subscriptMap)) {
        result = result.replace(new RegExp(unicode, 'g'), replacement)
    }
    for (const [unicode, replacement] of Object.entries(superscriptMap)) {
        result = result.replace(new RegExp(unicode, 'g'), replacement)
    }

    return result
}

// Point renderer - renders as a small sphere with optional label
function PointObject({ object, isSelected }) {
    const { position, label, color, size = 0.1 } = object
    const updateObject = useStore((state) => state.updateObject)
    const selectObject = useStore((state) => state.selectObject)
    const groupRef = useRef()

    // Defensive check: ensure position is a valid array
    const validPosition = Array.isArray(position) && position.length === 3
    if (!validPosition) {
        console.warn('PointObject: Invalid position data', { position })
        return null
    }

    return (
        <>
            <group
                ref={groupRef}
                position={position}
                onClick={(e) => {
                    e.stopPropagation()
                    selectObject(object.id)
                }}
            >
                <mesh>
                    <sphereGeometry args={[size, 16, 16]} />
                    <meshStandardMaterial
                        color={isSelected ? '#3b82f6' : (color || '#ffffff')}
                        emissive={isSelected ? '#3b82f6' : (color || '#ffffff')}
                        emissiveIntensity={0.2}
                    />
                </mesh>
                {label && (
                    <Billboard position={[0, size + 0.15, 0]}>
                        <Text
                            fontSize={0.2}
                            color={color || '#ffffff'}
                            anchorX="center"
                            anchorY="bottom"
                        >
                            {normalizeLabel(label)}
                        </Text>
                    </Billboard>
                )}
            </group>
            {isSelected && (
                <TransformControls
                    object={groupRef}
                    mode="translate"
                    size={0.5}
                    onMouseUp={() => {
                        if (!groupRef.current) return
                        const { x, y, z } = groupRef.current.position
                        updateObject(object.id, { position: [x, y, z] })
                    }}
                />
            )}
        </>
    )
}


// Line renderer - renders as a line between two points, optionally dashed
// Line renderer - renders as a line between two points, optionally dashed
function LineObject({ object, isSelected }) {
    const { start, end, label, color, dashed } = object
    const updateObject = useStore((state) => state.updateObject)
    const selectObject = useStore((state) => state.selectObject)
    const lineRef = useRef()
    const groupRef = useRef()

    // Defensive check: ensure start and end are valid arrays
    const validStart = Array.isArray(start) && start.length === 3
    const validEnd = Array.isArray(end) && end.length === 3

    const geometry = useMemo(() => {
        if (!validStart || !validEnd) return null
        const points = [
            new THREE.Vector3(start[0], start[1], start[2]),
            new THREE.Vector3(end[0], end[1], end[2]),
        ]
        return new THREE.BufferGeometry().setFromPoints(points)
    }, [start, end, validStart, validEnd])

    // Compute line distances for dashed lines
    React.useLayoutEffect(() => {
        if (lineRef.current && dashed) {
            lineRef.current.computeLineDistances()
        }
    }, [dashed, geometry])

    const midpoint = useMemo(() => {
        if (!validStart || !validEnd) return [0, 0, 0]
        return [
            (start[0] + end[0]) / 2,
            (start[1] + end[1]) / 2 + 0.15,
            (start[2] + end[2]) / 2,
        ]
    }, [start, end, validStart, validEnd])

    if (!geometry) return null

    return (
        <>
            <group
                ref={groupRef}
                onClick={(e) => {
                    e.stopPropagation()
                    selectObject(object.id)
                }}
            >
                <line
                    ref={lineRef}
                    geometry={geometry}
                >
                    {dashed ? (
                        <lineDashedMaterial
                            color={isSelected ? '#3b82f6' : (color || '#888888')}
                            linewidth={2}
                            dashSize={0.15}
                            gapSize={0.1}
                        />
                    ) : (
                        <lineBasicMaterial
                            color={isSelected ? '#3b82f6' : (color || '#888888')}
                            linewidth={2}
                        />
                    )}
                </line>
                {label && (
                    <Billboard position={midpoint}>
                        <Text
                            fontSize={0.15}
                            color={color || '#888888'}
                            anchorX="center"
                            anchorY="bottom"
                        >
                            {normalizeLabel(label)}
                        </Text>
                    </Billboard>
                )}
            </group>
            {isSelected && (
                <TransformControls
                    object={groupRef}
                    mode="translate"
                    size={0.5}
                    onMouseUp={() => {
                        if (!groupRef.current) return
                        const { x, y, z } = groupRef.current.position

                        // Apply offset to start/end points
                        const newStart = [start[0] + x, start[1] + y, start[2] + z]
                        const newEnd = [end[0] + x, end[1] + y, end[2] + z]

                        updateObject(object.id, { start: newStart, end: newEnd })

                        // Reset group position to 0 since we updated the absolute coordinates
                        groupRef.current.position.set(0, 0, 0)
                    }}
                />
            )}
        </>
    )
}



// Plane renderer - renders as a semi-transparent rectangle
function PlaneObject({ object, isSelected }) {
    const { position, normal, size = 2, label, color, opacity = 0.3 } = object

    // Defensive check
    const validPosition = Array.isArray(position) && position.length === 3
    const validNormal = Array.isArray(normal) && normal.length === 3

    const quaternion = useMemo(() => {
        if (!validNormal) return new THREE.Quaternion()
        const q = new THREE.Quaternion()
        const up = new THREE.Vector3(0, 1, 0)
        const normalVec = new THREE.Vector3(...normal).normalize()
        q.setFromUnitVectors(up, normalVec)
        return q
    }, [normal, validNormal])

    if (!validPosition || !validNormal) return null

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
                <Billboard position={[size / 2 + 0.1, 0, 0]}>
                    <Text
                        fontSize={0.2}
                        color={color}
                        anchorX="left"
                        anchorY="middle"
                    >
                        {normalizeLabel(label)}
                    </Text>
                </Billboard>
            )}
        </group>
    )
}

// Sphere renderer
function SphereObject({ object, isSelected }) {
    const { position, radius = 0.5, label, color, opacity = 0.5 } = object
    const updateObject = useStore((state) => state.updateObject)
    const selectObject = useStore((state) => state.selectObject)
    const groupRef = useRef()

    // Defensive check
    const validPosition = Array.isArray(position) && position.length === 3
    if (!validPosition) return null

    return (
        <>
            <group
                ref={groupRef}
                position={position}
                onClick={(e) => {
                    e.stopPropagation()
                    selectObject(object.id)
                }}
            >
                <mesh>
                    <sphereGeometry args={[radius, 32, 32]} />
                    <meshStandardMaterial
                        color={isSelected ? '#3b82f6' : (color || '#ffffff')}
                        transparent
                        opacity={opacity}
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
                    <Billboard position={[0, radius + 0.2, 0]}>
                        <Text
                            fontSize={0.2}
                            color={color}
                            anchorX="center"
                            anchorY="bottom"
                        >
                            {normalizeLabel(label)}
                        </Text>
                    </Billboard>
                )}
            </group>
            {isSelected && (
                <TransformControls
                    object={groupRef}
                    mode="translate"
                    size={0.5}
                    onMouseUp={() => {
                        if (!groupRef.current) return
                        const { x, y, z } = groupRef.current.position
                        updateObject(object.id, { position: [x, y, z] })
                    }}
                />
            )}
        </>
    )
}

// Vector renderer - line with arrowhead
function VectorObject({ object, isSelected }) {
    const { start, end, label, color } = object

    // Defensive check
    const validStart = Array.isArray(start) && start.length === 3
    const validEnd = Array.isArray(end) && end.length === 3

    const arrowHelper = useMemo(() => {
        if (!validStart || !validEnd) return null
        const dir = new THREE.Vector3(...end).sub(new THREE.Vector3(...start)).normalize()
        const length = new THREE.Vector3(...end).sub(new THREE.Vector3(...start)).length()
        return { dir, length }
    }, [start, end, validStart, validEnd])

    const midpoint = useMemo(() => {
        if (!validStart || !validEnd) return [0, 0, 0]
        return [
            (start[0] + end[0]) / 2,
            (start[1] + end[1]) / 2 + 0.15,
            (start[2] + end[2]) / 2,
        ]
    }, [start, end, validStart, validEnd])

    if (!validStart || !validEnd || !arrowHelper) return null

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
                <Billboard position={[
                    midpoint[0] - start[0],
                    midpoint[1] - start[1],
                    midpoint[2] - start[2],
                ]}>
                    <Text
                        fontSize={0.15}
                        color={color}
                        anchorX="center"
                        anchorY="bottom"
                    >
                        {normalizeLabel(label)}
                    </Text>
                </Billboard>
            )}
        </group>
    )
}

// Angle renderer - arc between two rays from a vertex
function AngleObject({ object, isSelected }) {
    const { vertex, pointA, pointB, label, color } = object

    // Defensive checks
    const validVertex = Array.isArray(vertex) && vertex.length === 3
    const validPointA = Array.isArray(pointA) && pointA.length === 3
    const validPointB = Array.isArray(pointB) && pointB.length === 3

    const arcGeometry = useMemo(() => {
        if (!validVertex || !validPointA || !validPointB) return null

        try {
            const v = new THREE.Vector3(...vertex)
            const a = new THREE.Vector3(...pointA).sub(v).normalize()
            const b = new THREE.Vector3(...pointB).sub(v).normalize()

            const angle = a.angleTo(b)
            if (isNaN(angle)) return null

            const radius = 0.3

            // Create arc points
            const points = []
            const segments = 32

            // Handle collinear limit case
            const cross = new THREE.Vector3().crossVectors(a, b)
            if (cross.lengthSq() < 0.0001) return null

            const normal = cross.normalize()

            for (let i = 0; i <= segments; i++) {
                const t = i / segments
                const point = a.clone().applyAxisAngle(normal, angle * t).multiplyScalar(radius)
                points.push(point.add(v.clone()))
            }

            return new THREE.BufferGeometry().setFromPoints(points)
        } catch (e) {
            console.warn('AngleObject computation error', e)
            return null
        }
    }, [vertex, pointA, pointB, validVertex, validPointA, validPointB])

    if (!arcGeometry) return null

    return (
        <group>
            <line geometry={arcGeometry}>
                <lineBasicMaterial color={isSelected ? '#3b82f6' : color} />
            </line>
            {label && (
                <Billboard position={vertex}>
                    <Text
                        fontSize={0.15}
                        color={color}
                        anchorX="center"
                        anchorY="middle"
                    >
                        {normalizeLabel(label)}
                    </Text>
                </Billboard>
            )}
        </group>
    )
}

// Polyhedron renderer
function PolyhedronObject({ object, isSelected }) {
    const { vertices, faces, label, color, opacity = 0.5 } = object

    const geometry = useMemo(() => {
        if (!vertices || !Array.isArray(vertices) || vertices.length === 0) return null

        try {
            const geo = new THREE.BufferGeometry()
            const positions = []

            if (faces && Array.isArray(faces) && faces.length > 0) {
                // Use provided faces
                for (const face of faces) {
                    if (!Array.isArray(face)) continue
                    for (const idx of face) {
                        const v = vertices[idx]
                        if (v && Array.isArray(v) && v.length === 3) {
                            positions.push(...v)
                        }
                    }
                }
            } else {
                // Fallback: if no faces, maybe it's just a set of triangles (flat array logic would be complex), 
                // but for now let's just ignore or render points. 
                // Actually, usually polyhedrons come with faces. If not, we can't render a surface easily.
                return null
            }

            if (positions.length > 0) {
                geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
                geo.computeVertexNormals()
                return geo
            }
        } catch (e) {
            console.warn('PolyhedronObject construction error', e)
            return null
        }
        return null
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
                <Billboard position={[centroid[0], centroid[1] + 0.3, centroid[2]]}>
                    <Text
                        fontSize={0.2}
                        color={color}
                        anchorX="center"
                        anchorY="bottom"
                    >
                        {normalizeLabel(label)}
                    </Text>
                </Billboard>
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
