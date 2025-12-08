import React, { useEffect, useRef } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import 'katex/dist/katex.min.css'

/**
 * MessageList Component
 * 
 * Renders chat messages with markdown and LaTeX support.
 * Differentiates between user and assistant messages.
 */

export default function MessageList({ messages, isLoading }) {
    const endRef = useRef(null)

    // Auto-scroll to bottom when messages change or isLoading changes
    useEffect(() => {
        endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
    }, [messages, isLoading])

    if (messages.length === 0) {
        return (
            <div className="empty-state">
                <svg
                    className="empty-state-icon"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                >
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
                <h4 className="empty-state-title">Start a Conversation</h4>
                <p className="empty-state-description">
                    Ask me to help you visualize and solve stereometry problems.
                    Try "Create a tetrahedron with vertices at..." or
                    "Show me a plane intersecting a cube"
                </p>
            </div>
        )
    }

    return (
        <div className="chat-messages">
            {messages.map((message) => (
                <div
                    key={message.id}
                    className={`chat-message chat-message-${message.role === 'assistant' ? 'assistant' : 'user'}`}
                >
                    <span className="chat-message-role">
                        {message.role === 'user' ? 'You' : 'StereoBuddy'}
                    </span>
                    <div className="chat-message-content">
                        <ReactMarkdown
                            remarkPlugins={[remarkMath]}
                            rehypePlugins={[rehypeKatex]}
                            components={{
                                // Custom renderers for markdown elements
                                p: ({ children }) => <p>{children}</p>,
                                code: ({ node, inline, className, children, ...props }) => {
                                    if (inline) {
                                        return <code {...props}>{children}</code>
                                    }
                                    return (
                                        <pre>
                                            <code className={className} {...props}>
                                                {children}
                                            </code>
                                        </pre>
                                    )
                                },
                                ul: ({ children }) => <ul style={{ marginLeft: '1rem', marginBottom: '0.5rem' }}>{children}</ul>,
                                ol: ({ children }) => <ol style={{ marginLeft: '1rem', marginBottom: '0.5rem' }}>{children}</ol>,
                                li: ({ children }) => <li style={{ marginBottom: '0.25rem' }}>{children}</li>,
                            }}
                        >
                            {message.content}
                        </ReactMarkdown>
                    </div>
                </div>
            ))}
            <div ref={endRef} />
        </div>
    )
}
