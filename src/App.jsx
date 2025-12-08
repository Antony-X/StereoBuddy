import React, { useState, useCallback, useRef, useEffect } from 'react'
import Viewport from './components/Viewport/Viewport'
import Chat from './components/Chat/Chat'
import { Box } from 'lucide-react'

/**
 * StereoBuddy - Main Application Component
 * 
 * A collaborative workspace combining an interactive 3D stereometry
 * visualization with an AI-powered assistant.
 */

// Panel resizer component
function PanelResizer({ onResize }) {
    const [isDragging, setIsDragging] = useState(false)
    const resizerRef = useRef(null)

    const handleMouseDown = useCallback((e) => {
        e.preventDefault()
        setIsDragging(true)
    }, [])

    useEffect(() => {
        if (!isDragging) return

        const handleMouseMove = (e) => {
            onResize(e.clientX)
        }

        const handleMouseUp = () => {
            setIsDragging(false)
        }

        document.addEventListener('mousemove', handleMouseMove)
        document.addEventListener('mouseup', handleMouseUp)

        return () => {
            document.removeEventListener('mousemove', handleMouseMove)
            document.removeEventListener('mouseup', handleMouseUp)
        }
    }, [isDragging, onResize])

    return (
        <div
            ref={resizerRef}
            className="panel-resizer"
            onMouseDown={handleMouseDown}
            style={{ cursor: isDragging ? 'col-resize' : undefined }}
        />
    )
}

export default function App() {
    const [chatWidth, setChatWidth] = useState(400)
    const containerRef = useRef(null)

    const handleResize = useCallback((clientX) => {
        if (!containerRef.current) return

        const containerRect = containerRef.current.getBoundingClientRect()
        // Chat is on the left, so width is clientX - left
        const newWidth = clientX - containerRect.left

        // Clamp between min and max
        const clampedWidth = Math.max(320, Math.min(600, newWidth))
        setChatWidth(clampedWidth)
    }, [])

    return (
        <div className="app-layout">
            {/* Header */}
            <header className="app-header">
                <div className="app-logo">
                    <Box size={24} strokeWidth={1.5} />
                    <span>StereoBuddy</span>
                </div>
                <div className="flex items-center gap-2">
                    <span className="text-muted" style={{ fontSize: 'var(--text-xs)' }}>
                        Stereometry Assistant
                    </span>
                </div>
            </header>

            {/* Main Content */}
            <main className="app-main" ref={containerRef}>
                {/* Chat Panel - Now on the LEFT */}
                <div style={{ width: chatWidth, minWidth: 320, maxWidth: 600, height: '100%' }}>
                    <Chat />
                </div>

                {/* Resizer */}
                <PanelResizer onResize={handleResize} />

                {/* 3D Viewport */}
                <Viewport />
            </main>
        </div>
    )
}
