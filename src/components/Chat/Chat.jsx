import React, { useState, useRef, useEffect, useCallback } from 'react'
import { Send, Loader2, Bug, X, ChevronDown, ChevronUp, RotateCcw } from 'lucide-react'
import { useStore } from '../../store/useStore'
import { sendMessage, initializeGemini, isInitialized } from '../../services/gemini'
import MessageList from './MessageList'
import Thinking from './Thinking'

/**
 * Chat Component
 * 
 * The chat interface panel that communicates with Gemini.
 * Handles message sending, command extraction, and scene updates.
 */

export default function Chat() {
    const [input, setInput] = useState('')
    const [error, setError] = useState(null)
    const [showDebug, setShowDebug] = useState(false)
    const textareaRef = useRef(null)

    // Store state and actions
    const messages = useStore((state) => state.messages)
    const isLoading = useStore((state) => state.isLoading)
    const lastGeometry = useStore((state) => state.lastGeometry)
    const addMessage = useStore((state) => state.addMessage)
    const setLoading = useStore((state) => state.setLoading)
    const setLastGeometry = useStore((state) => state.setLastGeometry)
    const executeCommand = useStore((state) => state.executeCommand)
    const getSceneContext = useStore((state) => state.getSceneContext)
    const clearLLMObjects = useStore((state) => state.clearLLMObjects)
    const resetAll = useStore((state) => state.resetAll)

    // Initialize Gemini on mount
    useEffect(() => {
        const apiKey = import.meta.env.VITE_GEMINI_API_KEY
        if (apiKey) {
            const success = initializeGemini(apiKey)
            if (!success) {
                setError('Failed to initialize Gemini API')
            }
        } else {
            setError('API key not found. Please set VITE_GEMINI_API_KEY in your .env file.')
        }
    }, [])

    // NOTE: Scroll handling moved to MessageList.jsx to prevent duplicate scroll conflicts

    // Auto-resize textarea
    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto'
            textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`
        }
    }, [input])

    const handleSend = useCallback(async () => {
        if (!input.trim() || isLoading) return

        const userMessage = input.trim()
        setInput('')
        setError(null)

        // Note: Scene clearing is now handled by CLEAR_LLM_OBJECTS command
        // which preserves user-created objects

        // Add user message
        addMessage('user', userMessage)
        setLoading(true)

        try {
            // Get current scene context
            const sceneContext = getSceneContext()

            // Send to Gemini
            const response = await sendMessage(userMessage, messages, sceneContext)

            // Store raw geometry for debugging
            if (response.geometry) {
                setLastGeometry(response.geometry)
            }

            // Add assistant message
            addMessage('assistant', response.text)

            // Execute any commands from the response
            if (response.commands && response.commands.length > 0) {
                // Delay slightly to allow UI to update
                setTimeout(() => {
                    console.log('Executing commands:', response.commands)
                    for (const command of response.commands) {
                        try {
                            const result = executeCommand(command)
                            console.log('Command result:', result)
                        } catch (e) {
                            console.error('Command execution failed:', e)
                        }
                    }
                }, 500)
            }
        } catch (err) {
            console.error('Chat error:', err)
            setError(err.message || 'Failed to get response')
            addMessage('assistant', 'I encountered an error processing your request. Please try again.')
        } finally {
            setLoading(false)
        }
    }, [input, isLoading, messages, addMessage, setLoading, setLastGeometry, executeCommand, getSceneContext])

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            handleSend()
        }
    }

    return (
        <div className="chat-panel panel">
            <div className="panel-header">
                <span className="panel-title">Assistant</span>
                <div style={{ display: 'flex', gap: 'var(--space-1)', marginLeft: 'auto' }}>
                    <button
                        className="btn btn-ghost btn-icon"
                        onClick={() => {
                            if (confirm('Reset chat and clear all objects?')) {
                                resetAll()
                            }
                        }}
                        title="Reset Chat & Scene"
                    >
                        <RotateCcw size={16} />
                    </button>
                    <button
                        className="btn btn-ghost btn-icon"
                        onClick={() => setShowDebug(!showDebug)}
                        title="Toggle Debug Panel"
                    >
                        {showDebug ? <X size={16} /> : <Bug size={16} />}
                    </button>
                </div>
            </div>

            {/* Debug Panel */}
            {showDebug && (
                <div style={{
                    maxHeight: '300px',
                    overflowY: 'auto',
                    padding: 'var(--space-3)',
                    background: 'var(--color-bg-primary)',
                    borderBottom: '1px solid var(--color-border)',
                    fontSize: 'var(--text-xs)',
                    fontFamily: 'var(--font-mono)',
                }}>
                    <div style={{ marginBottom: 'var(--space-2)', fontWeight: 'bold', color: 'var(--color-accent)' }}>
                        Raw LLM Geometry JSON:
                    </div>
                    <pre style={{
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-all',
                        margin: 0,
                        color: 'var(--color-text-secondary)',
                    }}>
                        {lastGeometry ? JSON.stringify(lastGeometry, null, 2) : 'No geometry data yet. Send a request first.'}
                    </pre>
                </div>
            )}

            <div className="panel-content">
                <MessageList messages={messages} isLoading={isLoading} />
                {isLoading && <Thinking />}
            </div>

            {error && (
                <div style={{
                    padding: 'var(--space-3) var(--space-4)',
                    background: 'rgba(239, 68, 68, 0.1)',
                    color: '#ef4444',
                    fontSize: 'var(--text-sm)',
                    borderTop: '1px solid var(--color-border)'
                }}>
                    {error}
                </div>
            )}

            <div className="chat-input-container" onClick={() => textareaRef.current?.focus()}>
                <div className="chat-input-wrapper">
                    <textarea
                        ref={textareaRef}
                        className="input chat-input"
                        placeholder="Ask about stereometry..."
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={handleKeyDown}
                        onClick={(e) => e.stopPropagation()}
                        disabled={!isInitialized()}
                        rows={1}
                    />
                    <button
                        className="btn btn-primary chat-send-btn"
                        onClick={(e) => { e.stopPropagation(); handleSend(); }}
                        disabled={!input.trim() || isLoading || !isInitialized()}
                        title="Send message"
                    >
                        {isLoading ? (
                            <Loader2 size={18} className="animate-spin" />
                        ) : (
                            <Send size={18} />
                        )}
                    </button>
                </div>
            </div>
        </div>
    )
}
