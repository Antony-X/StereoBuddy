import { GoogleGenAI } from '@google/genai'

/**
 * Gemini API Service for StereoBuddy
 * 
 * Uses structured output (JSON schema) to guarantee valid geometry commands.
 * This is much more reliable than regex-based parsing.
 */

// JSON Schema for the geometry response
// This forces the LLM to output valid, structured data
const GEOMETRY_RESPONSE_SCHEMA = {
    type: 'object',
    properties: {
        points: {
            type: 'array',
            description: 'All labeled points in the scene',
            items: {
                type: 'object',
                properties: {
                    label: { type: 'string', description: 'Point label like A, B, C, etc.' },
                    x: { type: 'number', description: 'X coordinate' },
                    y: { type: 'number', description: 'Y coordinate (vertical)' },
                    z: { type: 'number', description: 'Z coordinate' },
                    color: { type: 'string', description: 'Hex color like #ffffff' },
                },
                required: ['label', 'x', 'y', 'z'],
            },
        },
        lines: {
            type: 'array',
            description: 'Line segments connecting points',
            items: {
                type: 'object',
                properties: {
                    start: {
                        type: 'object',
                        properties: {
                            x: { type: 'number' },
                            y: { type: 'number' },
                            z: { type: 'number' },
                        },
                        required: ['x', 'y', 'z'],
                    },
                    end: {
                        type: 'object',
                        properties: {
                            x: { type: 'number' },
                            y: { type: 'number' },
                            z: { type: 'number' },
                        },
                        required: ['x', 'y', 'z'],
                    },
                    color: { type: 'string' },
                    dashed: { type: 'boolean' },
                },
                required: ['start', 'end'],
            },
        },
        planes: {
            type: 'array',
            description: 'Planes defined by vertices',
            items: {
                type: 'object',
                properties: {
                    label: { type: 'string' },
                    vertices: {
                        type: 'array',
                        items: {
                            type: 'object',
                            properties: {
                                x: { type: 'number' },
                                y: { type: 'number' },
                                z: { type: 'number' },
                            },
                            required: ['x', 'y', 'z'],
                        },
                    },
                    color: { type: 'string' },
                },
                required: ['vertices'],
            },
        },
        spheres: {
            type: 'array',
            description: 'Spheres',
            items: {
                type: 'object',
                properties: {
                    label: { type: 'string' },
                    center: {
                        type: 'object',
                        properties: {
                            x: { type: 'number' },
                            y: { type: 'number' },
                            z: { type: 'number' },
                        },
                        required: ['x', 'y', 'z'],
                    },
                    radius: { type: 'number' },
                    color: { type: 'string' },
                },
                required: ['center', 'radius'],
            },
        },
        explanation: {
            type: 'string',
            description: 'Brief explanation of the construction',
        },
    },
    required: ['points', 'lines', 'explanation'],
}

// System prompt optimized for structured output
const SYSTEM_PROMPT = `You are StereoBuddy, an expert 3D geometry assistant. Your job is to create accurate 3D visualizations of stereometry problems.

## COORDINATE SYSTEM
- X-axis: points RIGHT (red)
- Y-axis: points UP (green)  
- Z-axis: points TOWARD viewer (blue)
- Origin (0,0,0) is at center
- Use coordinates in range [-3, 3] for good visibility

## CONSTRUCTION RULES

### CUBE with side s (vertices ABCDEFGH):
Bottom face ABCD at y=0:
  A=(-s/2, 0, -s/2), B=(s/2, 0, -s/2), C=(s/2, 0, s/2), D=(-s/2, 0, s/2)
Top face EFGH at y=s:
  E=(-s/2, s, -s/2), F=(s/2, s, -s/2), G=(s/2, s, s/2), H=(-s/2, s, s/2)

For s=2: A=(-1,0,-1), B=(1,0,-1), C=(1,0,1), D=(-1,0,1), E=(-1,2,-1), F=(1,2,-1), G=(1,2,1), H=(-1,2,1)

### REGULAR TETRAHEDRON with edge a:
Place base triangle on XZ plane at y=0, apex above:
For a=2: A=(0, 0, 1.15), B=(1, 0, -0.58), C=(-1, 0, -0.58), D=(0, 1.63, 0)

### PYRAMID with square base side s, height h:
Base at y=0: A=(-s/2, 0, -s/2), B=(s/2, 0, -s/2), C=(s/2, 0, s/2), D=(-s/2, 0, s/2)
Apex: S=(0, h, 0)

### PRISM:
Two parallel congruent bases, connected by edges

## COLORS
- Main edges: #888888 (gray)
- Hidden/dashed edges: #444444 (dark gray)
- Special elements (diagonals, heights): #ff6666 (red)
- Auxiliary lines: #66ff66 (green)
- Section planes: #4488ff (blue) with low opacity

## IMPORTANT
1. Include ALL vertices as points with labels
2. Include ALL edges as line segments (12 for a cube, 6 for tetrahedron edges, etc.)
3. Mark hidden edges as dashed=true
4. Calculate coordinates precisely using the formulas above
5. If a midpoint M of edge AB is mentioned: M = ((Ax+Bx)/2, (Ay+By)/2, (Az+Bz)/2)`

// Initialize the Gemini client
let client = null

/**
 * Initialize the Gemini client with API key
 */
export function initializeGemini(apiKey) {
    if (!apiKey) {
        console.error('No API key provided for Gemini')
        return false
    }

    try {
        client = new GoogleGenAI({ apiKey })
        return true
    } catch (error) {
        console.error('Failed to initialize Gemini client:', error)
        return false
    }
}

/**
 * Convert structured geometry data to scene commands
 */
function geometryToCommands(geometry) {
    const commands = []

    // Clear the scene first
    commands.push({ type: 'CLEAR_SCENE', params: {} })

    // Add all points
    if (geometry.points && Array.isArray(geometry.points)) {
        for (const point of geometry.points) {
            commands.push({
                type: 'ADD_POINT',
                params: {
                    label: point.label || '',
                    position: [point.x, point.y, point.z],
                    color: point.color || '#ffffff',
                    size: 0.08,
                },
            })
        }
    }

    // Add all lines
    if (geometry.lines && Array.isArray(geometry.lines)) {
        for (const line of geometry.lines) {
            commands.push({
                type: 'ADD_LINE',
                params: {
                    start: [line.start.x, line.start.y, line.start.z],
                    end: [line.end.x, line.end.y, line.end.z],
                    color: line.color || '#888888',
                    dashed: line.dashed || false,
                },
            })
        }
    }

    // Add all planes
    if (geometry.planes && Array.isArray(geometry.planes)) {
        for (const plane of geometry.planes) {
            if (plane.vertices && plane.vertices.length >= 3) {
                // Calculate center and normal from vertices
                const center = {
                    x: plane.vertices.reduce((s, v) => s + v.x, 0) / plane.vertices.length,
                    y: plane.vertices.reduce((s, v) => s + v.y, 0) / plane.vertices.length,
                    z: plane.vertices.reduce((s, v) => s + v.z, 0) / plane.vertices.length,
                }

                // Calculate normal using first 3 vertices
                const v1 = plane.vertices[0]
                const v2 = plane.vertices[1]
                const v3 = plane.vertices[2]
                const edge1 = { x: v2.x - v1.x, y: v2.y - v1.y, z: v2.z - v1.z }
                const edge2 = { x: v3.x - v1.x, y: v3.y - v1.y, z: v3.z - v1.z }
                const normal = {
                    x: edge1.y * edge2.z - edge1.z * edge2.y,
                    y: edge1.z * edge2.x - edge1.x * edge2.z,
                    z: edge1.x * edge2.y - edge1.y * edge2.x,
                }

                commands.push({
                    type: 'ADD_PLANE',
                    params: {
                        label: plane.label || '',
                        position: [center.x, center.y, center.z],
                        normal: [normal.x, normal.y, normal.z],
                        size: 3,
                        opacity: 0.25,
                        color: plane.color || '#4488ff',
                    },
                })
            }
        }
    }

    // Add all spheres
    if (geometry.spheres && Array.isArray(geometry.spheres)) {
        for (const sphere of geometry.spheres) {
            commands.push({
                type: 'ADD_SPHERE',
                params: {
                    label: sphere.label || '',
                    position: [sphere.center.x, sphere.center.y, sphere.center.z],
                    radius: sphere.radius,
                    color: sphere.color || '#ffffff',
                },
            })
        }
    }

    return commands
}

/**
 * Send a message to Gemini and get structured geometry response
 */
export async function sendMessage(userMessage, history = [], sceneContext = null) {
    if (!client) {
        throw new Error('Gemini client not initialized. Please check your API key.')
    }

    // Build system context
    let systemContext = SYSTEM_PROMPT
    if (sceneContext && sceneContext.objectCount > 0) {
        systemContext += `\n\n## Current Scene\n${sceneContext.description}`
    }

    // Build conversation contents
    const contents = []

    // Add history
    for (const msg of history) {
        contents.push({
            role: msg.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: msg.content }],
        })
    }

    // Add current message
    contents.push({
        role: 'user',
        parts: [{ text: userMessage }],
    })

    try {
        console.log('Sending request with structured output schema...')

        const response = await client.models.generateContent({
            model: 'gemini-3-pro-preview', // UNDER NO CIRCUMSTANCES CHANGE THIS MODEL

            config: {
                systemInstruction: systemContext,
                responseMimeType: 'application/json',
                // FIXED: The documentation specifies 'responseJsonSchema' for the new SDK
                responseJsonSchema: GEOMETRY_RESPONSE_SCHEMA,
            },

            contents: contents,
        })

        // Extract response text
        let text = ''
        if (response?.text) {
            text = response.text
        } else if (response?.candidates?.[0]?.content?.parts?.[0]?.text) {
            text = response.candidates[0].content.parts[0].text
        } else if (typeof response?.text === 'function') {
            text = response.text()
        } else {
            console.warn('Unexpected response structure:', response)
            throw new Error('Could not extract response from Gemini')
        }

        console.log('Raw Gemini response:', text)

        // Parse the structured JSON response
        let geometry
        try {
            geometry = JSON.parse(text)
        } catch (e) {
            console.error('Failed to parse JSON response:', e)
            // Try to extract JSON from the response if it's wrapped in markdown
            const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/)
            if (jsonMatch) {
                geometry = JSON.parse(jsonMatch[1])
            } else {
                throw new Error('Invalid JSON response from Gemini')
            }
        }

        console.log('Parsed geometry:', geometry)

        // Convert geometry to scene commands
        const commands = geometryToCommands(geometry)
        console.log('Generated commands:', commands)

        return {
            text: geometry.explanation || 'Here is your geometry visualization.',
            commands,
            rawText: text,
            geometry,
        }
    } catch (error) {
        console.error('Gemini API error:', error)
        throw error
    }
}

/**
 * Check if the client is initialized
 */
export function isInitialized() {
    return client !== null
}

// Legacy exports for compatibility
export function extractCommands() { return [] }
export function cleanResponseText(text) { return text }

export default {
    initializeGemini,
    sendMessage,
    extractCommands,
    cleanResponseText,
    isInitialized,
}
