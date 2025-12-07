import { GoogleGenAI } from '@google/genai'

/**
 * Gemini API Service for StereoBuddy
 * 
 * Handles communication with Gemini 3.0 Pro model,
 * including stereometry-focused system prompts and
 * command extraction from responses.
 */

// System prompt that gives the LLM context about stereometry and its capabilities
const SYSTEM_PROMPT = `You are StereoBuddy, an expert AI assistant for 3D stereometry problems. Your goal is to help users visualize spatial geometry by creating 3D objects in the viewport.

## CRITICAL INSTRUCTION: ALWAYS VISUALIZE
You have access to a 3D viewport. Whenever a user describes a geometric problem or asks for a shape, **YOU MUST CREATE IT IN THE 3D SCENE** using the commands below. Do not just describe it in text.

## Command Format
Output commands in a JSON code block. You can use the language identifier \`json\` or \`stereobuddy-commands\`.

Example:
\`\`\`json
[
  { "type": "ADD_POINT", "params": { "label": "A", "position": [0, 0, 0] } }
]
\`\`\`

## Available Commands

### ADD_POINT
Creates a labeled point.
\`\`\`json
{ "type": "ADD_POINT", "params": { "label": "A", "position": [x, y, z], "color": "#ffffff", "size": 0.1 } }
\`\`\`

### ADD_LINE
Connects two points.
\`\`\`json
{ "type": "ADD_LINE", "params": { "label": "AB", "start": [x1, y1, z1], "end": [x2, y2, z2], "color": "#ffffff" } }
\`\`\`

### ADD_PLANE
Creates a plane.
\`\`\`json
{ "type": "ADD_PLANE", "params": { "label": "α", "position": [x, y, z], "normal": [nx, ny, nz], "size": 2, "opacity": 0.3 } }
\`\`\`

### ADD_SPHERE
Creates a sphere.
\`\`\`json
{ "type": "ADD_SPHERE", "params": { "label": "S", "position": [x, y, z], "radius": 1, "color": "#ffffff" } }
\`\`\`

### ADD_VECTOR
Creates a vector arrow.
\`\`\`json
{ "type": "ADD_VECTOR", "params": { "label": "v", "start": [x1, y1, z1], "end": [x2, y2, z2], "color": "#ffffff" } }
\`\`\`

### ADD_ANGLE
Visualizes an angle (3 points: vertex, A, B).
\`\`\`json
{ "type": "ADD_ANGLE", "params": { "label": "60°", "vertex": [0,0,0], "pointA": [1,0,0], "pointB": [0,1,0] } }
\`\`\`

### ADD_POLYHEDRON
Creates generic polyhedron with vertices and faces (indices).
\`\`\`json
{ "type": "ADD_POLYHEDRON", "params": { "vertices": [[0,0,0], [1,0,0], ...], "faces": [[0,1,2], ...], "opacity": 0.5 } }
\`\`\`

### CLEAR_SCENE
Removes all objects.
\`\`\`json
{ "type": "CLEAR_SCENE", "params": {} }
\`\`\`

### SET_CAMERA
Positions the camera.
\`\`\`json
{ "type": "SET_CAMERA", "params": { "position": [x, y, z], "target": [tx, ty, tz] } }
\`\`\`

## Guidelines
1. **Visualize First**: Always output the JSON commands to build the scene before or during your explanation.
2. **Step-by-Step**: For complex problems, clear the scene and build it up.
3. **Coordinates**: Choose reasonable coordinates (mostly between -5 and 5).
4. **Colors**: Use colors to differentiate elements (e.g., auxiliary lines in gray, main result in red).
5. **Context**: You can see the current scene state. If the user says "connect A and B", find their coordinates in the context and issue an ADD_LINE command.
`

// Initialize the Gemini client
let client = null

/**
 * Initialize the Gemini client with API key
 * @param {string} apiKey - The Gemini API key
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
 * Extract commands from the LLM response
 * @param {string} text - The response text
 * @returns {object[]} Array of commands
 */
export function extractCommands(text) {
    const commands = []

    // Regex to capture JSON blocks with various labels or no label
    // Captures ```json ... ```, ```stereobuddy-commands ... ```, or just ``` ... ```
    const commandBlockRegex = /```(?:json|stereobuddy-commands)?\s*(\[\s*\{[\s\S]*?\}\s*\])\s*```/g

    let match
    let foundCommands = false
    while ((match = commandBlockRegex.exec(text)) !== null) {
        try {
            const parsed = JSON.parse(match[1])
            if (Array.isArray(parsed)) {
                const validCommands = parsed.filter(cmd => cmd && typeof cmd.type === 'string')
                commands.push(...validCommands)
                foundCommands = true
            }
        } catch (e) {
            console.warn('Failed to parse potential command block:', e)
        }
    }

    // Fallback: search for top-level JSON array if no blocks found
    if (!foundCommands) {
        // Look for [ { "type": ... } ] pattern
        // This is a bit risky but helps if the model forgets code blocks
        // We look for a square bracket, followed by an object with "type", and closing bracket eventually
        const rawArrayRegex = /(\[\s*\{\s*"type"[\s\S]*?\}\s*\])/g
        while ((match = rawArrayRegex.exec(text)) !== null) {
            try {
                const parsed = JSON.parse(match[1])
                if (Array.isArray(parsed)) {
                    const validCommands = parsed.filter(cmd => cmd && typeof cmd.type === 'string')
                    commands.push(...validCommands)
                }
            } catch (e) {
                // Ignore parse errors in fallback
            }
        }
    }

    return commands
}

/**
 * Remove command blocks from text for display
 * @param {string} text - The response text
 * @returns {string} Text without command blocks
 */
export function cleanResponseText(text) {
    return text.replace(/```(?:json|stereobuddy-commands)?\s*(\[\s*\{[\s\S]*?\}\s*\])\s*```/g, '').trim()
}

/**
 * Send a message to Gemini and get a response
 * @param {string} userMessage - The user's message
 * @param {object[]} history - Previous messages for context
 * @param {object} sceneContext - Current scene state
 * @returns {Promise<{text: string, commands: object[]}>}
 */
export async function sendMessage(userMessage, history = [], sceneContext = null) {
    if (!client) {
        throw new Error('Gemini client not initialized. Please check your API key.')
    }

    // Build the conversation history
    const contents = []

    // Add system context as systemInstruction now for better adherence
    let systemContext = SYSTEM_PROMPT
    if (sceneContext && sceneContext.objectCount > 0) {
        systemContext += `\n\n## Current Scene State\n${sceneContext.description}`
    }

    // Convert history to Gemini format
    for (const msg of history) {
        contents.push({
            role: msg.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: msg.content }],
        })
    }

    // Add the current user message
    contents.push({
        role: 'user',
        parts: [{ text: userMessage }],
    })

    try {
        const response = await client.models.generateContent({

            model: 'gemini-3-pro-preview',
            systemInstruction: systemContext,
            contents: contents,
        })

        const text = response.text || ''
        const commands = extractCommands(text)
        const cleanText = cleanResponseText(text)

        return {
            text: cleanText,
            commands,
            rawText: text,
        }
    } catch (error) {
        console.error('Gemini API error:', error)
        throw error
    }
}

/**
 * Check if the client is initialized
 * @returns {boolean}
 */
export function isInitialized() {
    return client !== null
}

export default {
    initializeGemini,
    sendMessage,
    extractCommands,
    cleanResponseText,
    isInitialized,
}
