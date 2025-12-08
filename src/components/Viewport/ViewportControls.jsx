import React from 'react'
import {
    RotateCcw,
    Grid3X3,
    Axis3D,
    Trash2
} from 'lucide-react'
import { useStore } from '../../store/useStore'

/**
 * ViewportControls Component
 * 
 * Toolbar with viewport manipulation controls.
 * Includes view presets, grid/axes toggles, and clear scene.
 */

export default function ViewportControls({ onResetCamera }) {
    const showGrid = useStore((state) => state.scene.showGrid)
    const showAxes = useStore((state) => state.scene.showAxes)
    const toggleGrid = useStore((state) => state.toggleGrid)
    const toggleAxes = useStore((state) => state.toggleAxes)
    const clearScene = useStore((state) => state.clearScene)
    const objectCount = useStore((state) => Object.keys(state.scene.objects).length)

    return (
        <div className="viewport-toolbar">
            {/* View Controls */}
            <div className="viewport-toolbar-group">
                <button
                    className="btn btn-ghost btn-icon"
                    onClick={onResetCamera}
                    title="Reset Camera"
                >
                    <RotateCcw size={16} />
                </button>
            </div>

            {/* Display Toggles */}
            <div className="viewport-toolbar-group">
                <button
                    className={`btn btn-ghost btn-icon ${showGrid ? 'active' : ''}`}
                    onClick={toggleGrid}
                    title="Toggle Grid"
                >
                    <Grid3X3 size={16} />
                </button>
                <button
                    className={`btn btn-ghost btn-icon ${showAxes ? 'active' : ''}`}
                    onClick={toggleAxes}
                    title="Toggle Axes"
                >
                    <Axis3D size={16} />
                </button>
            </div>

            {/* Clear */}
            {objectCount > 0 && (
                <div className="viewport-toolbar-group">
                    <button
                        className="btn btn-ghost btn-icon"
                        onClick={() => {
                            if (confirm('Clear all objects from scene?')) {
                                clearScene()
                            }
                        }}
                        title="Clear Scene"
                    >
                        <Trash2 size={16} />
                    </button>
                </div>
            )}
        </div>
    )
}
