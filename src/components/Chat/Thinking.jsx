import React from 'react'
import { motion } from 'framer-motion'

export default function Thinking() {
    return (
        <div className="flex items-center gap-3 p-4 text-xs font-medium text-muted uppercase tracking-wider">
            <div className="flex items-center gap-1">
                <motion.div
                    animate={{
                        scale: [1, 1.5, 1],
                        opacity: [0.5, 1, 0.5],
                        background: ["var(--color-gray-500)", "var(--color-accent)", "var(--color-gray-500)"]
                    }}
                    transition={{ duration: 1, repeat: Infinity, delay: 0 }}
                    className="w-1.5 h-1.5 rounded-full bg-gray-500"
                />
                <motion.div
                    animate={{
                        scale: [1, 1.5, 1],
                        opacity: [0.5, 1, 0.5],
                        background: ["var(--color-gray-500)", "var(--color-accent)", "var(--color-gray-500)"]
                    }}
                    transition={{ duration: 1, repeat: Infinity, delay: 0.2 }}
                    className="w-1.5 h-1.5 rounded-full bg-gray-500"
                />
                <motion.div
                    animate={{
                        scale: [1, 1.5, 1],
                        opacity: [0.5, 1, 0.5],
                        background: ["var(--color-gray-500)", "var(--color-accent)", "var(--color-gray-500)"]
                    }}
                    transition={{ duration: 1, repeat: Infinity, delay: 0.4 }}
                    className="w-1.5 h-1.5 rounded-full bg-gray-500"
                />
            </div>
            <motion.span
                animate={{ opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 1.5, repeat: Infinity }}
            >
                StereoBuddy is thinking...
            </motion.span>
        </div>
    )
}
