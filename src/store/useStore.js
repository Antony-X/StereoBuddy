import { create } from 'zustand'
import { subscribeWithSelector } from 'zustand/middleware'

/**
 * StereoBuddy Central Store
 * 
 * Manages the bidirectional state between 3D viewport and chat.
 * All scene modifications flow through this store, enabling
 * both LLM commands and direct user interactions.
 */

// Generate unique IDs for objects
const generateId = () => `obj_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

// Default scene objects for demonstration
const createDefaultScene = () => ({
    objects: {},
    selectedId: null,
    cameraPosition: [5, 5, 5],
    cameraTarget: [0, 0, 0],
    showGrid: true,
    showAxes: true,
})

// Initial state
const initialState = {
    // Scene state
    scene: createDefaultScene(),

    // Chat state
    messages: [],
    isLoading: false,

    // Debug: last geometry JSON from LLM
    lastGeometry: null,

    // Command queue for LLM -> 3D operations
    pendingCommands: [],
    lastCommandResult: null,
}

export const useStore = create(
    subscribeWithSelector((set, get) => ({
        ...initialState,

        // ==========================================
        // Scene Actions
        // ==========================================

        /**
         * Add a new object to the scene
         * @param {string} type - Object type (point, line, plane, sphere, etc.)
         * @param {object} params - Object parameters
         * @param {string} source - Source of the object: 'user' or 'llm' (default: 'user')
         * @returns {string} The ID of the created object
         */
        addObject: (type, params = {}, source = 'user') => {
            const id = params.id || generateId()
            const object = {
                id,
                type,
                label: params.label || '',
                color: params.color || '#ffffff',
                visible: params.visible !== false,
                createdAt: Date.now(),
                source, // Track whether object was created by user or LLM
                ...params,
            }

            set((state) => ({
                scene: {
                    ...state.scene,
                    objects: {
                        ...state.scene.objects,
                        [id]: object,
                    },
                },
                lastCommandResult: { success: true, objectId: id, action: 'add' },
            }))

            return id
        },

        /**
         * Update an existing object
         * @param {string} id - Object ID
         * @param {object} updates - Properties to update
         */
        updateObject: (id, updates) => {
            set((state) => {
                if (!state.scene.objects[id]) {
                    return { lastCommandResult: { success: false, error: `Object ${id} not found` } }
                }
                return {
                    scene: {
                        ...state.scene,
                        objects: {
                            ...state.scene.objects,
                            [id]: { ...state.scene.objects[id], ...updates },
                        },
                    },
                    lastCommandResult: { success: true, objectId: id, action: 'update' },
                }
            })
        },

        /**
         * Remove an object from the scene
         * @param {string} id - Object ID
         */
        removeObject: (id) => {
            set((state) => {
                const { [id]: removed, ...remaining } = state.scene.objects
                if (!removed) {
                    return { lastCommandResult: { success: false, error: `Object ${id} not found` } }
                }
                return {
                    scene: {
                        ...state.scene,
                        objects: remaining,
                        selectedId: state.scene.selectedId === id ? null : state.scene.selectedId,
                    },
                    lastCommandResult: { success: true, objectId: id, action: 'remove' },
                }
            })
        },

        /**
         * Clear all objects from the scene
         */
        clearScene: () => {
            set((state) => ({
                scene: {
                    ...state.scene,
                    objects: {},
                    selectedId: null,
                },
                lastCommandResult: { success: true, action: 'clear' },
            }))
        },

        /**
         * Clear only LLM-created objects, preserving user modifications
         */
        clearLLMObjects: () => {
            set((state) => {
                const userObjects = {}
                for (const [id, obj] of Object.entries(state.scene.objects)) {
                    if (obj.source === 'user') {
                        userObjects[id] = obj
                    }
                }
                return {
                    scene: {
                        ...state.scene,
                        objects: userObjects,
                        selectedId: userObjects[state.scene.selectedId] ? state.scene.selectedId : null,
                    },
                    lastCommandResult: { success: true, action: 'clearLLM' },
                }
            })
        },

        /**
         * Reset entire application state (chat + scene)
         */
        resetAll: () => {
            set({
                scene: createDefaultScene(),
                messages: [],
                isLoading: false,
                lastGeometry: null,
                pendingCommands: [],
                lastCommandResult: null,
            })
        },

        /**
         * Select an object
         * @param {string|null} id - Object ID or null to deselect
         */
        selectObject: (id) => {
            set((state) => ({
                scene: { ...state.scene, selectedId: id },
            }))
        },

        /**
         * Toggle grid visibility
         */
        toggleGrid: () => {
            set((state) => ({
                scene: { ...state.scene, showGrid: !state.scene.showGrid },
            }))
        },

        /**
         * Toggle axes visibility
         */
        toggleAxes: () => {
            set((state) => ({
                scene: { ...state.scene, showAxes: !state.scene.showAxes },
            }))
        },

        /**
         * Set camera position
         * @param {number[]} position - [x, y, z] position
         * @param {number[]} target - [x, y, z] look-at target
         */
        setCamera: (position, target) => {
            set((state) => ({
                scene: {
                    ...state.scene,
                    cameraPosition: position || state.scene.cameraPosition,
                    cameraTarget: target || state.scene.cameraTarget,
                },
            }))
        },

        // ==========================================
        // Chat Actions
        // ==========================================

        /**
         * Add a message to the chat
         * @param {string} role - 'user' or 'assistant'
         * @param {string} content - Message content
         */
        addMessage: (role, content) => {
            const message = {
                id: generateId(),
                role,
                content,
                timestamp: Date.now(),
            }
            set((state) => ({
                messages: [...state.messages, message],
            }))
            return message.id
        },

        /**
         * Update the last assistant message (for streaming)
         * @param {string} content - Updated content
         */
        updateLastAssistantMessage: (content) => {
            set((state) => {
                const messages = [...state.messages]
                const lastIndex = messages.findLastIndex((m) => m.role === 'assistant')
                if (lastIndex !== -1) {
                    messages[lastIndex] = { ...messages[lastIndex], content }
                }
                return { messages }
            })
        },

        /**
         * Set loading state
         * @param {boolean} isLoading
         */
        setLoading: (isLoading) => {
            set({ isLoading })
        },

        /**
         * Clear chat history
         */
        clearChat: () => {
            set({ messages: [], pendingCommands: [] })
        },

        /**
         * Set the last geometry object (for debugging)
         * @param {object|null} geometry
         */
        setLastGeometry: (geometry) => {
            set({ lastGeometry: geometry })
        },

        // ==========================================
        // Command System (LLM <-> 3D Bridge)
        // ==========================================

        /**
         * Execute a command from the LLM
         * Command format: { type: string, params: object }
         * @param {object} command
         * @returns {object} Result of command execution
         */
        executeCommand: (command) => {
            const { addObject, updateObject, removeObject, clearScene, clearLLMObjects, setCamera } = get()

            try {
                switch (command.type) {
                    case 'ADD_POINT':
                        return addObject('point', {
                            position: command.params.position || [0, 0, 0],
                            label: command.params.label || '',
                            color: command.params.color || '#ffffff',
                            size: command.params.size || 0.1,
                        }, 'llm')

                    case 'ADD_LINE':
                        return addObject('line', {
                            start: command.params.start || [0, 0, 0],
                            end: command.params.end || [1, 1, 1],
                            label: command.params.label || '',
                            color: command.params.color || '#ffffff',
                            dashed: command.params.dashed || false,
                        }, 'llm')

                    case 'ADD_PLANE':
                        return addObject('plane', {
                            position: command.params.position || [0, 0, 0],
                            normal: command.params.normal || [0, 1, 0],
                            size: command.params.size || 2,
                            label: command.params.label || '',
                            color: command.params.color || '#ffffff',
                            opacity: command.params.opacity || 0.3,
                        }, 'llm')

                    case 'ADD_SPHERE':
                        return addObject('sphere', {
                            position: command.params.position || [0, 0, 0],
                            radius: command.params.radius || 0.5,
                            label: command.params.label || '',
                            color: command.params.color || '#ffffff',
                        }, 'llm')

                    case 'ADD_VECTOR':
                        return addObject('vector', {
                            start: command.params.start || [0, 0, 0],
                            end: command.params.end || [1, 0, 0],
                            label: command.params.label || '',
                            color: command.params.color || '#ffffff',
                        }, 'llm')

                    case 'ADD_ANGLE':
                        return addObject('angle', {
                            vertex: command.params.vertex || [0, 0, 0],
                            pointA: command.params.pointA || [1, 0, 0],
                            pointB: command.params.pointB || [0, 1, 0],
                            label: command.params.label || '',
                            color: command.params.color || '#ffffff',
                        }, 'llm')

                    case 'ADD_POLYHEDRON':
                        return addObject('polyhedron', {
                            vertices: command.params.vertices || [],
                            faces: command.params.faces || [],
                            label: command.params.label || '',
                            color: command.params.color || '#ffffff',
                            opacity: command.params.opacity || 0.5,
                        }, 'llm')

                    case 'UPDATE_OBJECT':
                        updateObject(command.params.id, command.params.updates)
                        return get().lastCommandResult

                    case 'REMOVE_OBJECT':
                        removeObject(command.params.id)
                        return get().lastCommandResult

                    case 'CLEAR_SCENE':
                        clearScene()
                        return { success: true, action: 'clear' }

                    case 'CLEAR_LLM_OBJECTS':
                        clearLLMObjects()
                        return { success: true, action: 'clearLLM' }

                    case 'SET_CAMERA':
                        setCamera(command.params.position, command.params.target)
                        return { success: true, action: 'camera' }

                    default:
                        return { success: false, error: `Unknown command type: ${command.type}` }
                }
            } catch (error) {
                return { success: false, error: error.message }
            }
        },

        /**
         * Get the current scene as context for the LLM
         * @returns {object} Scene context
         */
        getSceneContext: () => {
            const { scene } = get()
            const objects = Object.values(scene.objects)

            if (objects.length === 0) {
                return {
                    description: 'The scene is empty.',
                    objectCount: 0,
                    objects: [],
                }
            }

            const summary = objects.map((obj) => {
                switch (obj.type) {
                    case 'point':
                        return `Point "${obj.label || obj.id}" at (${obj.position.join(', ')})`
                    case 'line':
                        return `Line "${obj.label || obj.id}" from (${obj.start.join(', ')}) to (${obj.end.join(', ')})`
                    case 'plane':
                        return `Plane "${obj.label || obj.id}" at (${obj.position.join(', ')}) with normal (${obj.normal.join(', ')})`
                    case 'sphere':
                        return `Sphere "${obj.label || obj.id}" at (${obj.position.join(', ')}) with radius ${obj.radius}`
                    case 'vector':
                        return `Vector "${obj.label || obj.id}" from (${obj.start.join(', ')}) to (${obj.end.join(', ')})`
                    default:
                        return `${obj.type} "${obj.label || obj.id}"`
                }
            })

            return {
                description: `The scene contains ${objects.length} object(s): ${summary.join('; ')}`,
                objectCount: objects.length,
                objects: objects.map((obj) => ({
                    id: obj.id,
                    type: obj.type,
                    label: obj.label,
                    ...obj,
                })),
            }
        },

        // ==========================================
        // Reset
        // ==========================================

        /**
         * Reset the entire store to initial state
         */
        reset: () => {
            set(initialState)
        },
    }))
)

export default useStore
