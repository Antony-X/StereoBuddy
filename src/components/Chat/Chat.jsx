import React, { useState, useRef, useEffect, useCallback } from 'react'
import { Send, Loader2 } from 'lucide-react'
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
    const textareaRef = useRef(null)
    const scrollRef = useRef(null)

    // Store state and actions
    const messages = useStore((state) => state.messages)
    const isLoading = useStore((state) => state.isLoading)
    const addMessage = useStore((state) => state.addMessage)
    const setLoading = useStore((state) => state.setLoading)
    const executeCommand = useStore((state) => state.executeCommand)
    const getSceneContext = useStore((state) => state.getSceneContext)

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

    // Auto-scroll to bottom when loading starts or messages change
    useEffect(() => {
        if (isLoading || messages.length > 0) {
            setTimeout(() => {
                scrollRef.current?.scrollIntoView({ behavior: 'smooth' })
            }, 100)
        }
    }, [messages, isLoading])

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

        // Add user message
        addMessage('user', userMessage)
        setLoading(true)

        try {
            // Get current scene context
            const sceneContext = getSceneContext()

            // Send to Gemini
            const response = await sendMessage(userMessage, messages, sceneContext)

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
    }, [input, isLoading, messages, addMessage, setLoading, executeCommand, getSceneContext])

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
            </div>

            <div className="panel-content">
                <MessageList messages={messages} />
                {isLoading && <Thinking />}
                <div ref={scrollRef} style={{ height: 1 }} />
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

            <div className="chat-input-container">
                <div className="chat-input-wrapper">
                    <textarea
                        ref={textareaRef}
                        className="input chat-input"
                        placeholder="Ask about stereometry..."
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={handleKeyDown}
                        disabled={!isInitialized()}
                        /* Kept enabled during loading so user can type next thought, but button won't send */
                        rows={1}
                        style={{ pointerEvents: 'auto' }} /* Ensure clickable */
                    />
                    <button
                        className="btn btn-primary chat-send-btn"
                        onClick={handleSend}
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
