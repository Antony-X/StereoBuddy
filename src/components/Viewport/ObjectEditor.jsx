import React, { useState } from 'react'
import {
    Plus,
    Trash2,
    Eye,
    EyeOff,
    X,
    Circle,
    Minus,
    Box,
    ChevronDown,
    ChevronUp,
    MousePointer,
    Palette
} from 'lucide-react'
import { useStore } from '../../store/useStore'

/**
 * ObjectEditor Component
 * 
 * A comprehensive panel for adding, editing, and managing scene objects.
 * Features forms for precise object creation and a list of all objects.
 */

// Color presets for quick selection
const COLOR_PRESETS = [
    '#ffffff', '#ff4444', '#44ff44', '#4488ff',
    '#ffff44', '#ff44ff', '#44ffff', '#ff8844',
    '#888888', '#ff6666', '#66ff66', '#6666ff'
]

export default function ObjectEditor({ onClose }) {
    const [activeTab, setActiveTab] = useState('add') // 'add' | 'objects'
    const [addMode, setAddMode] = useState('point') // 'point' | 'line' | 'sphere'
    const [isExpanded, setIsExpanded] = useState(true)

    // Form states
    const [pointForm, setPointForm] = useState({ x: 0, y: 0, z: 0, label: '', color: '#ffffff' })
    const [lineForm, setLineForm] = useState({
        startX: 0, startY: 0, startZ: 0,
        endX: 1, endY: 1, endZ: 0,
        color: '#888888', dashed: false
    })
    const [sphereForm, setSphereForm] = useState({ x: 0, y: 0, z: 0, radius: 0.5, label: '', color: '#ffffff' })

    // Store state and actions
    const objects = useStore((state) => state.scene.objects)
    const selectedId = useStore((state) => state.scene.selectedId)
    const addObject = useStore((state) => state.addObject)
    const removeObject = useStore((state) => state.removeObject)
    const updateObject = useStore((state) => state.updateObject)
    const selectObject = useStore((state) => state.selectObject)

    const objectList = Object.values(objects)

    const handleAddPoint = () => {
        addObject('point', {
            position: [parseFloat(pointForm.x) || 0, parseFloat(pointForm.y) || 0, parseFloat(pointForm.z) || 0],
            label: pointForm.label || `P${objectList.length + 1}`,
            color: pointForm.color,
        }, 'user')
        setPointForm({ x: 0, y: 0, z: 0, label: '', color: pointForm.color })
    }

    const handleAddLine = () => {
        addObject('line', {
            start: [parseFloat(lineForm.startX) || 0, parseFloat(lineForm.startY) || 0, parseFloat(lineForm.startZ) || 0],
            end: [parseFloat(lineForm.endX) || 0, parseFloat(lineForm.endY) || 0, parseFloat(lineForm.endZ) || 0],
            color: lineForm.color,
            dashed: lineForm.dashed,
        }, 'user')
    }

    const handleAddSphere = () => {
        addObject('sphere', {
            position: [parseFloat(sphereForm.x) || 0, parseFloat(sphereForm.y) || 0, parseFloat(sphereForm.z) || 0],
            radius: parseFloat(sphereForm.radius) || 0.5,
            label: sphereForm.label || '',
            color: sphereForm.color,
        }, 'user')
        setSphereForm({ x: 0, y: 0, z: 0, radius: 0.5, label: '', color: sphereForm.color })
    }

    const toggleVisibility = (id, currentVisible) => {
        updateObject(id, { visible: !currentVisible })
    }

    const getObjectIcon = (type) => {
        switch (type) {
            case 'point': return <Circle size={12} />
            case 'line': return <Minus size={12} />
            case 'sphere': return <Box size={12} />
            default: return <Box size={12} />
        }
    }

    const getObjectSummary = (obj) => {
        switch (obj.type) {
            case 'point':
                return `(${obj.position?.map(v => v.toFixed(1)).join(', ')})`
            case 'line':
                return `→`
            case 'sphere':
                return `r=${obj.radius?.toFixed(1)}`
            default:
                return ''
        }
    }

    if (!isExpanded) {
        return (
            <div className="object-editor-collapsed" onClick={() => setIsExpanded(true)}>
                <Plus size={16} />
                <span>Editor</span>
            </div>
        )
    }

    return (
        <div className="object-editor">
            <div className="object-editor-header">
                <span>Object Editor</span>
                <div style={{ display: 'flex', gap: '4px' }}>
                    <button
                        className="btn btn-ghost btn-icon"
                        onClick={() => setIsExpanded(false)}
                        title="Collapse"
                    >
                        <ChevronDown size={14} />
                    </button>
                    {onClose && (
                        <button className="btn btn-ghost btn-icon" onClick={onClose}>
                            <X size={14} />
                        </button>
                    )}
                </div>
            </div>

            {/* Tabs */}
            <div className="object-editor-tabs">
                <button
                    className={`object-editor-tab ${activeTab === 'add' ? 'active' : ''}`}
                    onClick={() => setActiveTab('add')}
                >
                    <Plus size={14} /> Add
                </button>
                <button
                    className={`object-editor-tab ${activeTab === 'objects' ? 'active' : ''}`}
                    onClick={() => setActiveTab('objects')}
                >
                    <Box size={14} /> Objects ({objectList.length})
                </button>
            </div>

            <div className="object-editor-content">
                {activeTab === 'add' && (
                    <div className="object-add-panel">
                        {/* Object type selector */}
                        <div className="object-type-selector">
                            <button
                                className={`object-type-btn ${addMode === 'point' ? 'active' : ''}`}
                                onClick={() => setAddMode('point')}
                            >
                                <Circle size={14} /> Point
                            </button>
                            <button
                                className={`object-type-btn ${addMode === 'line' ? 'active' : ''}`}
                                onClick={() => setAddMode('line')}
                            >
                                <Minus size={14} /> Line
                            </button>
                            <button
                                className={`object-type-btn ${addMode === 'sphere' ? 'active' : ''}`}
                                onClick={() => setAddMode('sphere')}
                            >
                                <Box size={14} /> Sphere
                            </button>
                        </div>

                        {/* Point form */}
                        {addMode === 'point' && (
                            <div className="object-form">
                                <div className="form-row">
                                    <label>Position</label>
                                    <div className="coord-inputs">
                                        <input
                                            type="number"
                                            placeholder="X"
                                            value={pointForm.x}
                                            onChange={(e) => setPointForm({ ...pointForm, x: e.target.value })}
                                            step="0.1"
                                        />
                                        <input
                                            type="number"
                                            placeholder="Y"
                                            value={pointForm.y}
                                            onChange={(e) => setPointForm({ ...pointForm, y: e.target.value })}
                                            step="0.1"
                                        />
                                        <input
                                            type="number"
                                            placeholder="Z"
                                            value={pointForm.z}
                                            onChange={(e) => setPointForm({ ...pointForm, z: e.target.value })}
                                            step="0.1"
                                        />
                                    </div>
                                </div>
                                <div className="form-row">
                                    <label>Label</label>
                                    <input
                                        type="text"
                                        placeholder="e.g. A, B, C..."
                                        value={pointForm.label}
                                        onChange={(e) => setPointForm({ ...pointForm, label: e.target.value })}
                                        className="label-input"
                                    />
                                </div>
                                <div className="form-row">
                                    <label>Color</label>
                                    <div className="color-picker">
                                        {COLOR_PRESETS.slice(0, 6).map(c => (
                                            <button
                                                key={c}
                                                className={`color-swatch ${pointForm.color === c ? 'active' : ''}`}
                                                style={{ background: c }}
                                                onClick={() => setPointForm({ ...pointForm, color: c })}
                                            />
                                        ))}
                                    </div>
                                </div>
                                <button className="btn btn-primary add-btn" onClick={handleAddPoint}>
                                    <Plus size={14} /> Add Point
                                </button>
                            </div>
                        )}

                        {/* Line form */}
                        {addMode === 'line' && (
                            <div className="object-form">
                                <div className="form-row">
                                    <label>Start</label>
                                    <div className="coord-inputs">
                                        <input
                                            type="number"
                                            placeholder="X"
                                            value={lineForm.startX}
                                            onChange={(e) => setLineForm({ ...lineForm, startX: e.target.value })}
                                            step="0.1"
                                        />
                                        <input
                                            type="number"
                                            placeholder="Y"
                                            value={lineForm.startY}
                                            onChange={(e) => setLineForm({ ...lineForm, startY: e.target.value })}
                                            step="0.1"
                                        />
                                        <input
                                            type="number"
                                            placeholder="Z"
                                            value={lineForm.startZ}
                                            onChange={(e) => setLineForm({ ...lineForm, startZ: e.target.value })}
                                            step="0.1"
                                        />
                                    </div>
                                </div>
                                <div className="form-row">
                                    <label>End</label>
                                    <div className="coord-inputs">
                                        <input
                                            type="number"
                                            placeholder="X"
                                            value={lineForm.endX}
                                            onChange={(e) => setLineForm({ ...lineForm, endX: e.target.value })}
                                            step="0.1"
                                        />
                                        <input
                                            type="number"
                                            placeholder="Y"
                                            value={lineForm.endY}
                                            onChange={(e) => setLineForm({ ...lineForm, endY: e.target.value })}
                                            step="0.1"
                                        />
                                        <input
                                            type="number"
                                            placeholder="Z"
                                            value={lineForm.endZ}
                                            onChange={(e) => setLineForm({ ...lineForm, endZ: e.target.value })}
                                            step="0.1"
                                        />
                                    </div>
                                </div>
                                <div className="form-row">
                                    <label>Style</label>
                                    <div className="style-options">
                                        <label className="checkbox-label">
                                            <input
                                                type="checkbox"
                                                checked={lineForm.dashed}
                                                onChange={(e) => setLineForm({ ...lineForm, dashed: e.target.checked })}
                                            />
                                            Dashed
                                        </label>
                                    </div>
                                </div>
                                <div className="form-row">
                                    <label>Color</label>
                                    <div className="color-picker">
                                        {COLOR_PRESETS.slice(0, 6).map(c => (
                                            <button
                                                key={c}
                                                className={`color-swatch ${lineForm.color === c ? 'active' : ''}`}
                                                style={{ background: c }}
                                                onClick={() => setLineForm({ ...lineForm, color: c })}
                                            />
                                        ))}
                                    </div>
                                </div>
                                <button className="btn btn-primary add-btn" onClick={handleAddLine}>
                                    <Plus size={14} /> Add Line
                                </button>
                            </div>
                        )}

                        {/* Sphere form */}
                        {addMode === 'sphere' && (
                            <div className="object-form">
                                <div className="form-row">
                                    <label>Center</label>
                                    <div className="coord-inputs">
                                        <input
                                            type="number"
                                            placeholder="X"
                                            value={sphereForm.x}
                                            onChange={(e) => setSphereForm({ ...sphereForm, x: e.target.value })}
                                            step="0.1"
                                        />
                                        <input
                                            type="number"
                                            placeholder="Y"
                                            value={sphereForm.y}
                                            onChange={(e) => setSphereForm({ ...sphereForm, y: e.target.value })}
                                            step="0.1"
                                        />
                                        <input
                                            type="number"
                                            placeholder="Z"
                                            value={sphereForm.z}
                                            onChange={(e) => setSphereForm({ ...sphereForm, z: e.target.value })}
                                            step="0.1"
                                        />
                                    </div>
                                </div>
                                <div className="form-row">
                                    <label>Radius</label>
                                    <input
                                        type="number"
                                        value={sphereForm.radius}
                                        onChange={(e) => setSphereForm({ ...sphereForm, radius: e.target.value })}
                                        step="0.1"
                                        min="0.1"
                                        className="radius-input"
                                    />
                                </div>
                                <div className="form-row">
                                    <label>Label</label>
                                    <input
                                        type="text"
                                        placeholder="Optional"
                                        value={sphereForm.label}
                                        onChange={(e) => setSphereForm({ ...sphereForm, label: e.target.value })}
                                        className="label-input"
                                    />
                                </div>
                                <div className="form-row">
                                    <label>Color</label>
                                    <div className="color-picker">
                                        {COLOR_PRESETS.slice(0, 6).map(c => (
                                            <button
                                                key={c}
                                                className={`color-swatch ${sphereForm.color === c ? 'active' : ''}`}
                                                style={{ background: c }}
                                                onClick={() => setSphereForm({ ...sphereForm, color: c })}
                                            />
                                        ))}
                                    </div>
                                </div>
                                <button className="btn btn-primary add-btn" onClick={handleAddSphere}>
                                    <Plus size={14} /> Add Sphere
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'objects' && (
                    <div className="object-list-panel">
                        {objectList.length === 0 ? (
                            <div className="object-list-empty">
                                No objects in scene. Use the Add tab to create objects.
                            </div>
                        ) : (
                            <div className="object-list">
                                {objectList.map(obj => (
                                    <div
                                        key={obj.id}
                                        className={`object-list-item ${selectedId === obj.id ? 'selected' : ''} ${obj.source === 'user' ? 'user-object' : ''}`}
                                        onClick={() => selectObject(obj.id)}
                                    >
                                        <div className="object-info">
                                            <span className="object-icon" style={{ color: obj.color }}>
                                                {getObjectIcon(obj.type)}
                                            </span>
                                            <span className="object-label">
                                                {obj.label || obj.type}
                                            </span>
                                            <span className="object-summary">
                                                {getObjectSummary(obj)}
                                            </span>
                                            {obj.source === 'user' && (
                                                <span className="object-badge">user</span>
                                            )}
                                        </div>
                                        <div className="object-actions">
                                            <button
                                                className="btn btn-ghost btn-icon btn-tiny"
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    toggleVisibility(obj.id, obj.visible !== false)
                                                }}
                                                title={obj.visible !== false ? 'Hide' : 'Show'}
                                            >
                                                {obj.visible !== false ? <Eye size={12} /> : <EyeOff size={12} />}
                                            </button>
                                            <button
                                                className="btn btn-ghost btn-icon btn-tiny btn-danger"
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    removeObject(obj.id)
                                                }}
                                                title="Delete"
                                            >
                                                <Trash2 size={12} />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    )
}
