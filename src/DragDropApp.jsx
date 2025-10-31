import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { DndProvider, useDrag, useDrop } from 'react-dnd'
import { HTML5Backend } from 'react-dnd-html5-backend'
import OpenAI from 'openai'
import './styles/App.css'

// Layout configurations for manual mode
const LAYOUT_CONFIGS = {
  // Square layouts
  'square-4': {
    name: '4x4 Square - 4 Partitions',
    type: 'square',
    partitions: 4,
    gridTemplate: 'repeat(2, 1fr) / repeat(2, 1fr)',
    aspectRatio: '1/1'
  },
  'square-8': {
    name: 'Square - 8 Equal Partitions',
    type: 'square',
    partitions: 8,
    gridTemplate: 'repeat(2, 1fr) / repeat(4, 1fr)',
    aspectRatio: '1/1'
  },
  'square-mixed': {
    name: 'Square - 2 Large + 2 Small Rectangles',
    type: 'square',
    partitions: 4,
    gridTemplate: 'repeat(2, 1fr) / repeat(2, 1fr)',
    aspectRatio: '1/1',
    customLayout: true
  },
  // Rectangle layouts
  'rectangle-uniform': {
    name: 'Rectangle - 4x4 Uniform',
    type: 'rectangle',
    partitions: 16,
    gridTemplate: 'repeat(4, 1fr) / repeat(4, 1fr)',
    aspectRatio: '4/3'
  },
  'rectangle-mixed': {
    name: 'Rectangle - 2 Large + 2 Small',
    type: 'rectangle',
    partitions: 4,
    gridTemplate: 'repeat(2, 1fr) / repeat(2, 1fr)',
    aspectRatio: '4/3',
    customLayout: true
  },
  'rectangle-left': {
    name: 'Rectangle - 1 Large Left + 3 Small Right',
    type: 'rectangle',
    partitions: 4,
    gridTemplate: 'repeat(3, 1fr) / repeat(2, 1fr)',
    aspectRatio: '4/3',
    customLayout: true
  },
  'rectangle-right': {
    name: 'Rectangle - 1 Large Right + 3 Small Left',
    type: 'rectangle',
    partitions: 4,
    gridTemplate: 'repeat(3, 1fr) / repeat(2, 1fr)',
    aspectRatio: '4/3',
    customLayout: true
  },
  'rectangle-16': {
    name: 'Rectangle - 16 Equal Sections',
    type: 'rectangle',
    partitions: 16,
    gridTemplate: 'repeat(4, 1fr) / repeat(4, 1fr)',
    aspectRatio: '4/3'
  },
  // Portrait layouts
  'portrait-8': {
    name: 'Portrait - 8 Equal Sections',
    type: 'portrait',
    partitions: 8,
    gridTemplate: 'repeat(4, 1fr) / repeat(2, 1fr)',
    aspectRatio: '3/4'
  },
  'portrait-16': {
    name: 'Portrait - 16 Equal Sections',
    type: 'portrait',
    partitions: 16,
    gridTemplate: 'repeat(8, 1fr) / repeat(2, 1fr)',
    aspectRatio: '3/4'
  }
}

// Initialize OpenAI client safely
let openai = null
try {
  if (import.meta.env.VITE_OPENAI_API_KEY && import.meta.env.VITE_OPENAI_API_KEY !== 'your_openai_api_key_here') {
    openai = new OpenAI({
      apiKey: import.meta.env.VITE_OPENAI_API_KEY,
      dangerouslyAllowBrowser: true
    })
    console.log('✅ OpenAI initialized successfully')
  } else {
    console.warn('⚠️ OpenAI API key not found or invalid')
  }
} catch (error) {
  console.warn('❌ OpenAI initialization failed:', error)
}

// Comprehensive Settings Panel Component
const SettingsPanel = ({ 
  showSettings, 
  onClose, 
  aiSettings, 
  onAiSettingsChange,
  interfaceMode,
  onInterfaceModeChange,
  partitionContents,
  onClearContent,
  onExport
}) => {
  if (!showSettings) return null

  return (
    <motion.div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0, 0, 0, 0.8)',
        backdropFilter: 'blur(20px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 2000,
        padding: '2rem'
      }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        style={{
          background: 'linear-gradient(135deg, rgba(255,255,255,0.15) 0%, rgba(255,234,167,0.15) 100%)',
          borderRadius: '24px',
          padding: '2rem',
          maxWidth: '600px',
          width: '100%',
          maxHeight: '80vh',
          overflowY: 'auto',
          border: '2px solid rgba(255,234,167,0.3)',
          backdropFilter: 'blur(20px)'
        }}
        initial={{ scale: 0.8, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          marginBottom: '2rem'
        }}>
          <h2 style={{ color: 'white', margin: 0, fontSize: '1.5rem', fontWeight: '700' }}>
            ⚙️ Settings & Preferences
          </h2>
          <motion.button
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.1)',
              border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: '50%',
              width: '40px',
              height: '40px',
              color: 'white',
              fontSize: '1.2rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
            whileHover={{ scale: 1.1, background: 'rgba(255,255,255,0.2)' }}
            whileTap={{ scale: 0.9 }}
          >
            ×
          </motion.button>
        </div>

        {/* Interface Mode Settings */}
        <div style={{ marginBottom: '2rem' }}>
          <h3 style={{ color: 'white', marginBottom: '1rem', fontSize: '1.1rem' }}>
            📱 Interface Mode
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem' }}>
            {[
              { 
                key: 'drag-drop', 
                name: 'Free Drag & Drop', 
                desc: 'Creative overlapping canvas',
                icon: '🎨',
                features: ['No boundaries', 'Overlapping effects', 'Creative freedom']
              },
              { 
                key: 'manual', 
                name: 'Manual Grid', 
                desc: 'Structured partition layouts',
                icon: '🗺️',
                features: ['Multiple layouts', 'File uploads', 'Organized structure']
              },
              { 
                key: 'dynamic', 
                name: 'AI Dynamic', 
                desc: 'Smart adaptive content',
                icon: '🤖',
                features: ['Time-based updates', 'Smart triggers', 'Auto-generation']
              }
            ].map(({ key, name, desc, icon, features }) => (
              <motion.div
                key={key}
                style={{
                  background: interfaceMode === key 
                    ? 'rgba(255,234,167,0.2)' 
                    : 'rgba(255,255,255,0.05)',
                  border: interfaceMode === key 
                    ? '2px solid rgba(255,234,167,0.5)' 
                    : '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '12px',
                  padding: '1rem',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease'
                }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onInterfaceModeChange(key)}
              >
                <div style={{ fontSize: '2rem', textAlign: 'center', marginBottom: '0.5rem' }}>
                  {icon}
                </div>
                <h4 style={{ color: 'white', margin: '0 0 0.5rem 0', fontSize: '0.9rem', textAlign: 'center' }}>
                  {name}
                </h4>
                <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.8rem', margin: '0 0 1rem 0', textAlign: 'center' }}>
                  {desc}
                </p>
                <div style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.6)' }}>
                  {features.map((feature, idx) => (
                    <div key={idx} style={{ marginBottom: '0.25rem' }}>
                      • {feature}
                    </div>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* AI Settings (shown only if dynamic mode is available) */}
        <div style={{ marginBottom: '2rem' }}>
          <h3 style={{ color: 'white', marginBottom: '1rem', fontSize: '1.1rem' }}>
            🤖 AI Configuration
          </h3>
          
          {/* AI Intensity */}
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.9rem', marginBottom: '0.5rem', display: 'block' }}>
              💪 Content Intensity
            </label>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              {['low', 'medium', 'high'].map(intensity => (
                <motion.button
                  key={intensity}
                  onClick={() => onAiSettingsChange('preferences', { 
                    ...aiSettings.preferences, 
                    intensity 
                  })}
                  style={{
                    background: aiSettings.preferences.intensity === intensity 
                      ? 'rgba(255,234,167,0.3)' 
                      : 'rgba(255,255,255,0.1)',
                    border: aiSettings.preferences.intensity === intensity 
                      ? '2px solid rgba(255,234,167,0.6)' 
                      : '1px solid rgba(255,255,255,0.2)',
                    borderRadius: '6px',
                    padding: '0.5rem 1rem',
                    color: 'white',
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                    flex: 1,
                    textTransform: 'capitalize'
                  }}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  {intensity}
                </motion.button>
              ))}
            </div>
          </div>

          {/* Content Style */}
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.9rem', marginBottom: '0.5rem', display: 'block' }}>
              🎨 Content Style
            </label>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              {['minimal', 'mixed', 'rich'].map(style => (
                <motion.button
                  key={style}
                  onClick={() => onAiSettingsChange('preferences', { 
                    ...aiSettings.preferences, 
                    style 
                  })}
                  style={{
                    background: aiSettings.preferences.style === style 
                      ? 'rgba(255,234,167,0.3)' 
                      : 'rgba(255,255,255,0.1)',
                    border: aiSettings.preferences.style === style 
                      ? '2px solid rgba(255,234,167,0.6)' 
                      : '1px solid rgba(255,255,255,0.2)',
                    borderRadius: '6px',
                    padding: '0.5rem 1rem',
                    color: 'white',
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                    flex: 1,
                    textTransform: 'capitalize'
                  }}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  {style}
                </motion.button>
              ))}
            </div>
          </div>
          
          {/* Include Images Toggle */}
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.9rem', marginBottom: '0.5rem', display: 'block' }}>
              🖼️ Include AI Images
            </label>
            <motion.button
              onClick={() => onAiSettingsChange('preferences', { 
                ...aiSettings.preferences, 
                includeImages: !aiSettings.preferences.includeImages 
              })}
              style={{
                background: aiSettings.preferences.includeImages 
                  ? 'rgba(34,197,94,0.2)' 
                  : 'rgba(239,68,68,0.2)',
                border: aiSettings.preferences.includeImages 
                  ? '2px solid rgba(34,197,94,0.5)' 
                  : '2px solid rgba(239,68,68,0.5)',
                borderRadius: '8px',
                padding: '0.75rem 1rem',
                color: 'white',
                fontSize: '0.9rem',
                cursor: 'pointer',
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem'
              }}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              {aiSettings.preferences.includeImages ? '✅ Images Enabled' : '❌ Images Disabled'}
            </motion.button>
          </div>
        </div>

        {/* Data Management */}
        <div style={{ marginBottom: '2rem' }}>
          <h3 style={{ color: 'white', marginBottom: '1rem', fontSize: '1.1rem' }}>
            📁 Data Management
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '0.5rem' }}>
            <motion.button
              onClick={() => onClearContent('all')}
              style={{
                background: 'rgba(239,68,68,0.2)',
                border: '1px solid rgba(239,68,68,0.4)',
                borderRadius: '8px',
                padding: '0.75rem',
                color: 'white',
                fontSize: '0.8rem',
                cursor: 'pointer'
              }}
              whileHover={{ scale: 1.02, background: 'rgba(239,68,68,0.3)' }}
              whileTap={{ scale: 0.98 }}
            >
              🗑️ Clear All
            </motion.button>
            
            <motion.button
              onClick={() => onExport('png')}
              style={{
                background: 'rgba(34,197,94,0.2)',
                border: '1px solid rgba(34,197,94,0.4)',
                borderRadius: '8px',
                padding: '0.75rem',
                color: 'white',
                fontSize: '0.8rem',
                cursor: 'pointer'
              }}
              whileHover={{ scale: 1.02, background: 'rgba(34,197,94,0.3)' }}
              whileTap={{ scale: 0.98 }}
            >
              💾 Export PNG
            </motion.button>
            
            <motion.button
              onClick={() => onExport('pdf')}
              style={{
                background: 'rgba(59,130,246,0.2)',
                border: '1px solid rgba(59,130,246,0.4)',
                borderRadius: '8px',
                padding: '0.75rem',
                color: 'white',
                fontSize: '0.8rem',
                cursor: 'pointer'
              }}
              whileHover={{ scale: 1.02, background: 'rgba(59,130,246,0.3)' }}
              whileTap={{ scale: 0.98 }}
            >
              📄 Export PDF
            </motion.button>
          </div>
        </div>

        {/* App Info */}
        <div style={{ 
          background: 'rgba(255,255,255,0.05)',
          borderRadius: '12px',
          padding: '1rem',
          textAlign: 'center'
        }}>
          <h4 style={{ color: 'white', margin: '0 0 0.5rem 0', fontSize: '1rem' }}>
            ✨ Dynamic Moodboard v2.0
          </h4>
          <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.8rem', margin: 0 }}>
            Complete moodboard and vision board generator with AI-powered dynamic updates,
            manual grid layouts, and free-form creative canvas.
          </p>
        </div>
      </motion.div>
    </motion.div>
  )
}

// Manual Mode Layout Selector Component
const LayoutSelector = ({ selectedLayout, onLayoutChange }) => {
  const layoutCategories = {
    'Square Layouts': ['square-4', 'square-8', 'square-mixed'],
    'Rectangle Layouts': ['rectangle-uniform', 'rectangle-mixed', 'rectangle-left', 'rectangle-right', 'rectangle-16'],
    'Portrait Layouts': ['portrait-8', 'portrait-16']
  }

  return (
    <div style={{
      background: 'rgba(255,255,255,0.1)',
      borderRadius: '12px',
      padding: '1rem',
      marginBottom: '1rem'
    }}>
      <h4 style={{ color: 'white', marginBottom: '1rem', fontSize: '0.9rem' }}>
        📐 Select Layout
      </h4>
      {Object.entries(layoutCategories).map(([category, layouts]) => (
        <div key={category} style={{ marginBottom: '1rem' }}>
          <div style={{ 
            color: 'rgba(255,255,255,0.8)', 
            fontSize: '0.8rem', 
            marginBottom: '0.5rem',
            fontWeight: '600'
          }}>
            {category}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {layouts.map(layoutKey => (
              <motion.button
                key={layoutKey}
                onClick={() => onLayoutChange(layoutKey)}
                style={{
                  background: selectedLayout === layoutKey 
                    ? 'rgba(255,234,167,0.3)' 
                    : 'rgba(255,255,255,0.1)',
                  border: selectedLayout === layoutKey 
                    ? '2px solid rgba(255,234,167,0.6)' 
                    : '1px solid rgba(255,255,255,0.2)',
                  borderRadius: '8px',
                  padding: '0.5rem',
                  color: 'white',
                  fontSize: '0.7rem',
                  cursor: 'pointer',
                  minWidth: '120px',
                  textAlign: 'center'
                }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                {LAYOUT_CONFIGS[layoutKey]?.name}
              </motion.button>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

// Manual Mode Partition Component
const ManualPartition = ({ partitionIndex, content, onContentChange }) => {
  const [dragOver, setDragOver] = useState(false)

  const handleFileUpload = (e) => {
    const file = e.target.files[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (event) => {
        const content = {
          type: file.type.startsWith('image/') ? 'image' : file.type.startsWith('video/') ? 'video' : 'file',
          data: event.target.result,
          fileName: file.name
        }
        onContentChange(partitionIndex, content)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleTextChange = (text) => {
    onContentChange(partitionIndex, { type: 'text', data: text })
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragOver(false)
    const files = Array.from(e.dataTransfer.files)
    if (files.length > 0) {
      const file = files[0]
      const reader = new FileReader()
      reader.onload = (event) => {
        const content = {
          type: file.type.startsWith('image/') ? 'image' : file.type.startsWith('video/') ? 'video' : 'file',
          data: event.target.result,
          fileName: file.name
        }
        onContentChange(partitionIndex, content)
      }
      reader.readAsDataURL(file)
    }
  }

  const renderContent = () => {
    if (!content) {
      return (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100%',
          color: 'rgba(255,255,255,0.6)',
          fontSize: '0.8rem',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>📎</div>
          <div>Drop files or click to add</div>
          <div style={{ fontSize: '0.7rem', marginTop: '0.25rem' }}>Images, Videos, Text</div>
        </div>
      )
    }

    switch (content.type) {
      case 'image':
        return (
          <img 
            src={content.data} 
            alt={content.fileName}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              borderRadius: '8px'
            }}
          />
        )
      case 'video':
        return (
          <video 
            src={content.data}
            controls
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              borderRadius: '8px'
            }}
          />
        )
      case 'text':
        return (
          <textarea
            value={content.data || ''}
            onChange={(e) => handleTextChange(e.target.value)}
            placeholder="Enter your text here..."
            style={{
              width: '100%',
              height: '100%',
              background: 'transparent',
              border: 'none',
              color: 'white',
              fontSize: '0.8rem',
              resize: 'none',
              outline: 'none',
              padding: '0.5rem'
            }}
          />
        )
      default:
        return (
          <div style={{ 
            color: 'white', 
            fontSize: '0.8rem', 
            textAlign: 'center',
            padding: '0.5rem'
          }}>
            📄 {content.fileName}
          </div>
        )
    }
  }

  return (
    <motion.div
      style={{
        background: dragOver 
          ? 'rgba(255,234,167,0.2)' 
          : 'rgba(255,255,255,0.1)',
        border: dragOver 
          ? '2px dashed rgba(255,234,167,0.6)' 
          : '2px dashed rgba(255,255,255,0.3)',
        borderRadius: '12px',
        padding: '0.5rem',
        minHeight: '120px',
        position: 'relative',
        cursor: 'pointer',
        transition: 'all 0.3s ease'
      }}
      onDragOver={(e) => {
        e.preventDefault()
        setDragOver(true)
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      onClick={() => document.getElementById(`file-input-${partitionIndex}`).click()}
      whileHover={{ scale: 1.02 }}
    >
      {renderContent()}
      
      <input
        id={`file-input-${partitionIndex}`}
        type="file"
        accept="image/*,video/*,.txt,.pdf"
        onChange={handleFileUpload}
        style={{ display: 'none' }}
      />
      
      {content && (
        <motion.button
          onClick={(e) => {
            e.stopPropagation()
            onContentChange(partitionIndex, null)
          }}
          style={{
            position: 'absolute',
            top: '5px',
            right: '5px',
            background: 'rgba(255,0,0,0.7)',
            border: 'none',
            borderRadius: '50%',
            width: '20px',
            height: '20px',
            color: 'white',
            fontSize: '0.7rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
          whileHover={{ scale: 1.1 }}
        >
          ×
        </motion.button>
      )}
    </motion.div>
  )
}

// Manual Mode Canvas Component
const ManualModeCanvas = ({ selectedLayout, partitionContents, onContentChange }) => {
  const config = LAYOUT_CONFIGS[selectedLayout]
  
  if (!config) return null

  const partitions = Array.from({ length: config.partitions }, (_, i) => i)

  return (
    <div style={{
      width: '100%',
      maxWidth: '800px',
      aspectRatio: config.aspectRatio,
      background: 'rgba(255,255,255,0.05)',
      borderRadius: '16px',
      padding: '1rem',
      display: 'grid',
      gridTemplate: config.gridTemplate,
      gap: '0.5rem',
      border: '2px solid rgba(255,255,255,0.2)'
    }}>
      {partitions.map(index => (
        <ManualPartition
          key={`${selectedLayout}-${index}`}
          partitionIndex={index}
          content={partitionContents[index]}
          onContentChange={onContentChange}
        />
      ))}
    </div>
  )
}

// Enhanced Draggable Item Component with better overlapping effects
const DraggableItem = ({ item, index, position, onMove }) => {
  const [{ isDragging }, drag] = useDrag({
    type: 'content-item',
    item: { id: item.id, index, position },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  })

  // Enhanced animations and visual effects
  const [isHovered, setIsHovered] = useState(false)
  const [rotation] = useState(Math.random() * 16 - 8) // Random initial rotation
  const [randomDelay] = useState(Math.random() * 0.5) // Staggered animations

  return (
    <motion.div
      ref={drag}
      initial={{ 
        scale: 0.6, 
        opacity: 0, 
        rotate: rotation + (Math.random() * 20 - 10),
        y: -50
      }}
      animate={{ 
        scale: isDragging ? 1.15 : isHovered ? 1.08 : 1, 
        opacity: isDragging ? 0.9 : 1,
        rotate: isDragging ? 0 : isHovered ? rotation * 0.5 : rotation,
        y: 0,
        filter: isDragging ? 'brightness(1.1)' : 'brightness(1)'
      }}
      transition={{ 
        delay: randomDelay, 
        duration: 0.6,
        type: 'spring',
        stiffness: 100,
        damping: 15
      }}
      whileHover={{ 
        scale: 1.08, 
        rotate: rotation * 0.3,
        transition: { duration: 0.2 }
      }}
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
      style={{
        position: 'absolute',
        left: position.x,
        top: position.y,
        width: '220px',
        minHeight: '140px',
        background: item.aiGenerated 
          ? `linear-gradient(135deg, 
              rgba(255,234,167,0.95) 0%, 
              rgba(251,177,160,0.95) 50%,
              rgba(255,206,167,0.95) 100%)`
          : `linear-gradient(135deg, 
              rgba(255,255,255,0.95) 0%, 
              rgba(240,248,255,0.95) 100%)`,
        border: item.aiGenerated 
          ? `3px solid rgba(255,234,167,${isDragging ? 0.8 : 0.6})`
          : `3px solid rgba(255,255,255,${isDragging ? 0.6 : 0.4})`,
        borderRadius: '20px',
        padding: '1.2rem',
        backdropFilter: 'blur(20px)',
        cursor: isDragging ? 'grabbing' : 'grab',
        zIndex: isDragging ? 1000 : isHovered ? 500 : 10 + index,
        boxShadow: isDragging 
          ? `0 25px 50px rgba(0,0,0,0.4), 0 0 20px rgba(255,234,167,0.3)`
          : isHovered
          ? `0 15px 35px rgba(0,0,0,0.25), 0 5px 15px rgba(0,0,0,0.1)`
          : `0 8px 25px rgba(0,0,0,0.15), 0 2px 8px rgba(0,0,0,0.05)`,
        transition: isDragging ? 'none' : 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        // Enhanced mixing and overlapping effects
        mixBlendMode: isDragging ? 'normal' : 'multiply',
        filter: `${isDragging ? 'brightness(1.1) saturate(1.1)' : 'brightness(1)'} drop-shadow(0 4px 8px rgba(0,0,0,0.1))`,
        // Subtle glow effect
        '&::before': {
          content: '""',
          position: 'absolute',
          top: '-2px',
          left: '-2px',
          right: '-2px',
          bottom: '-2px',
          background: `linear-gradient(45deg, ${item.aiGenerated ? 'rgba(255,234,167,0.3)' : 'rgba(255,255,255,0.2)'}, transparent)`,
          borderRadius: '22px',
          zIndex: -1,
          opacity: isHovered ? 1 : 0,
          transition: 'opacity 0.3s ease'
        }
      }}
    >
      <div style={{
        color: item.aiGenerated ? '#2c3e50' : '#34495e',
        textAlign: 'center',
        fontSize: '0.9rem',
        fontWeight: '700',
        lineHeight: '1.4',
        textShadow: '0 1px 2px rgba(255,255,255,0.8)',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center'
      }}>
        {/* Render image or text content */}
        {item.type === 'image' ? (
          <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            <img 
              src={item.content} 
              alt={item.title || 'AI Generated Image'}
              style={{
                width: '100%',
                height: '60%',
                objectFit: 'cover',
                borderRadius: '8px',
                marginBottom: '0.5rem'
              }}
              onError={(e) => {
                e.target.style.display = 'none'
                e.target.parentElement.innerHTML = `<div style="font-size: 2rem; margin: 1rem 0;">🇿</div><div>${item.title || 'AI Image'}</div>`
              }}
            />
            {item.title && (
              <div style={{ 
                fontSize: '0.8rem',
                fontWeight: '600',
                marginBottom: '0.3rem'
              }}>
                {item.title}
              </div>
            )}
          </div>
        ) : (
          <div style={{ 
            marginBottom: item.details ? '0.6rem' : '0',
            fontSize: '1rem',
            letterSpacing: '0.5px'
          }}>
            {item.content}
          </div>
        )}
        
        {item.details && item.details.length > 0 && (
          <div style={{ 
            fontSize: '0.75rem', 
            opacity: 0.85,
            lineHeight: '1.3',
            color: item.aiGenerated ? 'rgba(44,62,80,0.8)' : 'rgba(52,73,94,0.8)',
            fontWeight: '500',
            marginTop: 'auto'
          }}>
            {item.details.map((detail, idx) => (
              <motion.div 
                key={idx} 
                style={{ marginBottom: '0.3rem' }}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: randomDelay + (idx * 0.1) }}
              >
                ✨ {detail}
              </motion.div>
            ))}
          </div>
        )}
        
        {/* Enhanced AI badge */}
        {item.aiGenerated && (
          <motion.div
            style={{
              position: 'absolute',
              top: '-12px',
              right: '-12px',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: 'white',
              fontSize: '0.65rem',
              padding: '4px 10px',
              borderRadius: '16px',
              fontWeight: 'bold',
              boxShadow: '0 4px 12px rgba(102,126,234,0.4)',
              border: '2px solid rgba(255,255,255,0.3)'
            }}
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ delay: randomDelay + 0.3, type: 'spring' }}
            whileHover={{ scale: 1.1, rotate: 5 }}
          >
            🤖 AI
          </motion.div>
        )}
        
        {/* Subtle corner accent */}
        <div style={{
          position: 'absolute',
          bottom: '8px',
          right: '8px',
          width: '8px',
          height: '8px',
          borderRadius: '50%',
          background: item.aiGenerated 
            ? 'linear-gradient(45deg, #ffeaa7, #fab1a0)'
            : 'linear-gradient(45deg, #ddd, #bbb)',
          opacity: 0.6
        }} />
      </div>
    </motion.div>
  )
}

// Enhanced Drop Zone Canvas with better overlapping effects
const DropCanvas = ({ items, onItemMove, currentMood, mode }) => {
  const [canvasHover, setCanvasHover] = useState(false)
  const [dropZones, setDropZones] = useState([])
  
  const [, drop] = useDrop({
    accept: 'content-item',
    drop: (draggedItem, monitor) => {
      const offset = monitor.getSourceClientOffset()
      const canvasRect = monitor.getDropResult()?.getBoundingClientRect?.()
      if (offset && canvasRect) {
        // Add some randomness for more organic placement
        const randomOffsetX = (Math.random() - 0.5) * 20
        const randomOffsetY = (Math.random() - 0.5) * 20
        
        const newPosition = {
          x: Math.max(0, Math.min(offset.x - canvasRect.left - 110 + randomOffsetX, canvasRect.width - 220)),
          y: Math.max(0, Math.min(offset.y - canvasRect.top - 70 + randomOffsetY, canvasRect.height - 140))
        }
        onItemMove(draggedItem.id, newPosition)
      }
    },
    hover: (draggedItem, monitor) => {
      const offset = monitor.getClientOffset()
      const canvasRect = monitor.getDropResult()?.getBoundingClientRect?.()
      if (offset && canvasRect) {
        // Create dynamic drop zones for better visual feedback
        const zones = items.filter(item => item.id !== draggedItem.id).map(item => ({
          x: item.position?.x || 0,
          y: item.position?.y || 0,
          id: item.id
        }))
        setDropZones(zones)
      }
    }
  })

  // Enhanced canvas background with dynamic effects
  const canvasStyle = {
    position: 'relative',
    width: '100%',
    minHeight: '600px',
    background: canvasHover 
      ? `linear-gradient(135deg, 
          rgba(102,126,234,0.15) 0%, 
          rgba(118,75,162,0.15) 50%, 
          rgba(255,234,167,0.1) 100%)`
      : `linear-gradient(135deg, 
          rgba(102,126,234,0.08) 0%, 
          rgba(118,75,162,0.08) 50%, 
          rgba(255,234,167,0.05) 100%)`,
    borderRadius: '24px',
    border: canvasHover 
      ? '3px dashed rgba(255,234,167,0.6)'
      : '2px dashed rgba(255,255,255,0.3)',
    overflow: 'hidden',
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    // Enhanced backdrop and layering
    backdropFilter: 'blur(10px)',
    boxShadow: canvasHover
      ? '0 20px 40px rgba(0,0,0,0.1), inset 0 1px 0 rgba(255,255,255,0.1)'
      : '0 10px 30px rgba(0,0,0,0.05), inset 0 1px 0 rgba(255,255,255,0.05)',
    // Subtle texture overlay
    '&::before': {
      content: '""',
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundImage: `radial-gradient(circle at 20% 50%, rgba(255,255,255,0.1) 1px, transparent 1px),
                        radial-gradient(circle at 40% 20%, rgba(255,234,167,0.1) 1px, transparent 1px),
                        radial-gradient(circle at 90% 80%, rgba(102,126,234,0.1) 1px, transparent 1px)`,
      backgroundSize: '50px 50px, 80px 80px, 60px 60px',
      opacity: 0.3,
      pointerEvents: 'none'
    }
  }

  return (
    <motion.div 
      ref={drop}
      style={canvasStyle}
      onHoverStart={() => setCanvasHover(true)}
      onHoverEnd={() => setCanvasHover(false)}
      initial={{ scale: 0.95, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1] }}
    >
      {/* Enhanced header with mood indicator */}
      {currentMood && (
        <motion.div 
          style={{ 
            position: 'absolute',
            top: '24px',
            left: '24px',
            right: '24px',
            color: 'white', 
            textAlign: 'center',
            background: `linear-gradient(135deg, 
              rgba(255,234,167,0.2) 0%, 
              rgba(102,126,234,0.2) 100%)`,
            padding: '1.2rem',
            borderRadius: '16px',
            border: '2px solid rgba(255,234,167,0.3)',
            backdropFilter: 'blur(20px)',
            zIndex: 5,
            boxShadow: '0 8px 25px rgba(0,0,0,0.1)'
          }}
          initial={{ opacity: 0, y: -30, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.8, ease: [0.4, 0, 0.2, 1] }}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            <strong style={{ fontSize: '1.1rem', letterSpacing: '0.5px' }}>
              🎯 Free-form {mode === 'moodboard' ? 'Aesthetic' : 'Vision'} Board: {currentMood}
            </strong>
            <div style={{ 
              fontSize: '0.85rem', 
              marginTop: '0.8rem', 
              opacity: 0.9,
              fontWeight: '500'
            }}>
              ✨ Drag items anywhere • Create overlapping compositions • No boundaries • Let creativity flow
            </div>
          </motion.div>
        </motion.div>
      )}

      {/* Dynamic drop zones for better visual feedback */}
      {dropZones.map((zone, index) => (
        <motion.div
          key={`zone-${zone.id}`}
          style={{
            position: 'absolute',
            left: zone.x - 10,
            top: zone.y - 10,
            width: '240px',
            height: '160px',
            border: '2px dashed rgba(255,234,167,0.4)',
            borderRadius: '24px',
            background: 'rgba(255,234,167,0.05)',
            pointerEvents: 'none',
            zIndex: 1
          }}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.8 }}
          transition={{ duration: 0.2 }}
        />
      ))}

      {/* Enhanced items with better positioning */}
      {items.map((item, index) => {
        // Calculate enhanced positioning with collision avoidance
        const basePosition = item.position || { 
          x: 60 + (index % 3) * 180 + Math.random() * 40 - 20, 
          y: 140 + Math.floor(index / 3) * 180 + Math.random() * 40 - 20
        }
        
        return (
          <DraggableItem 
            key={item.id} 
            item={item} 
            index={index} 
            position={basePosition}
            onMove={onItemMove}
          />
        )
      })}
      
      {/* Enhanced empty state */}
      {items.length === 0 && (
        <motion.div
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            textAlign: 'center',
            color: 'rgba(255,255,255,0.7)',
            fontSize: '1.2rem',
            maxWidth: '400px'
          }}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5, duration: 0.6 }}
        >
          <motion.div 
            style={{ fontSize: '4rem', marginBottom: '1.5rem' }}
            animate={{ 
              rotate: [0, 10, -10, 0],
              scale: [1, 1.1, 1]
            }}
            transition={{ 
              duration: 4, 
              repeat: Infinity, 
              ease: "easeInOut" 
            }}
          >
            🎨
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
          >
            <div style={{ fontWeight: '600', marginBottom: '0.5rem' }}>
              Generate content to start creating
            </div>
            <div style={{ 
              fontSize: '0.9rem', 
              opacity: 0.8,
              lineHeight: '1.4'
            }}>
              Items will appear here for free-form arrangement
              <br />
              <span style={{ fontSize: '0.8rem' }}>
                ✨ Perfect for overlapping, mixing, and creative compositions
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
      
      {/* Subtle corner indicators */}
      <div style={{
        position: 'absolute',
        top: '12px',
        right: '12px',
        display: 'flex',
        gap: '6px'
      }}>
        {[1, 2, 3].map(i => (
          <motion.div
            key={i}
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: 'rgba(255,234,167,0.4)'
            }}
            animate={{
              opacity: [0.4, 0.8, 0.4],
              scale: [1, 1.2, 1]
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              delay: i * 0.3
            }}
          />
        ))}
      </div>
    </motion.div>
  )
}

function DragDropMoodboardApp() {
  const [mode, setMode] = useState('moodboard')
  const [interfaceMode, setInterfaceMode] = useState('drag-drop') // 'drag-drop', 'manual', 'dynamic'
  const [currentMood, setCurrentMood] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [items, setItems] = useState([])
  const [selectedLayout, setSelectedLayout] = useState('square-4') // Layout for manual mode
  const [partitionContents, setPartitionContents] = useState({}) // Content for manual mode partitions
  
  // Dynamic AI Mode state
  const [aiSettings, setAiSettings] = useState({
    frequency: 'daily', // 'realtime', 'hourly', 'daily', 'weekly', 'smart', 'custom'
    customInterval: 60, // minutes for custom frequency
    triggers: {
      timeOfDay: true,
      mood: true,
      lifestyle: false,
      weather: false
    },
    preferences: {
      contentTypes: ['text', 'inspiration'],
      style: 'mixed',
      intensity: 'medium',
      includeImages: true // New setting to control image generation
    },
    customPrompt: ''
  })
  const [aiActive, setAiActive] = useState(false)
  const [lastAiUpdate, setLastAiUpdate] = useState(null)
  const [aiUpdateHistory, setAiUpdateHistory] = useState([])
  const [showSettings, setShowSettings] = useState(false)

  // Content persistence functions
  const saveToStorage = () => {
    const dataToSave = {
      mode,
      interfaceMode,
      currentMood,
      items,
      selectedLayout,
      partitionContents,
      aiSettings,
      aiUpdateHistory,
      lastSaveTime: new Date().toISOString()
    }
    localStorage.setItem('moodboard-data', JSON.stringify(dataToSave))
  }

  const loadFromStorage = () => {
    try {
      const savedData = localStorage.getItem('moodboard-data')
      if (savedData) {
        const parsed = JSON.parse(savedData)
        setMode(parsed.mode || 'moodboard')
        setInterfaceMode(parsed.interfaceMode || 'drag-drop')
        setCurrentMood(parsed.currentMood || '')
        setItems(parsed.items || [])
        setSelectedLayout(parsed.selectedLayout || 'square-4')
        setPartitionContents(parsed.partitionContents || {})
        setAiSettings(parsed.aiSettings || aiSettings)
        setAiUpdateHistory(parsed.aiUpdateHistory || [])
        return true
      }
    } catch (error) {
      console.error('Error loading saved data:', error)
    }
    return false
  }

  // Auto-save effect
  useEffect(() => {
    const autoSaveInterval = setInterval(() => {
      saveToStorage()
    }, 30000) // Auto-save every 30 seconds

    return () => clearInterval(autoSaveInterval)
  }, [mode, interfaceMode, currentMood, items, selectedLayout, partitionContents, aiSettings])

  // Load saved data on component mount
  useEffect(() => {
    loadFromStorage()
  }, [])

  const handleItemMove = (itemId, newPosition) => {
    setItems(prev => prev.map(item => 
      item.id === itemId 
        ? { ...item, position: newPosition }
        : item
    ))
  }

  const handlePartitionContentChange = (partitionIndex, content) => {
    setPartitionContents(prev => ({
      ...prev,
      [partitionIndex]: content
    }))
  }

  // AI Dynamic Mode Functions
  const getCurrentTimeContext = () => {
    const now = new Date()
    const hour = now.getHours()
    const day = now.getDay()
    
    let timeOfDay = 'morning'
    if (hour >= 12 && hour < 17) timeOfDay = 'afternoon'
    else if (hour >= 17 && hour < 21) timeOfDay = 'evening'
    else if (hour >= 21 || hour < 6) timeOfDay = 'night'
    
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
    
    return {
      timeOfDay,
      dayOfWeek: dayNames[day],
      hour,
      isWeekend: day === 0 || day === 6
    }
  }

  const generateDynamicContent = async (context = {}) => {
    setIsLoading(true)
    const timeContext = getCurrentTimeContext()
    
    try {
      let prompt = ''
      if (aiSettings.customPrompt) {
        prompt = aiSettings.customPrompt
      } else {
        const basePrompt = mode === 'moodboard' 
          ? 'Create aesthetic and inspirational content for a moodboard'
          : 'Create motivational and goal-oriented content for a vision board'
        
        const timePrompt = aiSettings.triggers.timeOfDay 
          ? ` optimized for ${timeContext.timeOfDay} on a ${timeContext.dayOfWeek}`
          : ''
        
        const stylePrompt = ` with ${aiSettings.preferences.intensity} intensity and ${aiSettings.preferences.style} style`
        
        prompt = basePrompt + timePrompt + stylePrompt
      }
      
      // Generate AI images using OpenAI DALL-E (if available)
      const generateAIImage = async (imagePrompt) => {
        if (openai) {
          try {
            console.log('🖼️ Generating AI image with prompt:', imagePrompt)
            const response = await openai.images.generate({
              model: "dall-e-3",
              prompt: `${imagePrompt} for a ${mode}, ${aiSettings.preferences.style} style, ${aiSettings.preferences.intensity} intensity, suitable for ${timeContext.timeOfDay}`,
              size: "1024x1024",
              quality: "standard",
              n: 1,
            })
            console.log('✅ AI image generated successfully')
            return response.data[0]?.url
          } catch (error) {
            console.error('❌ AI image generation failed:', error)
            return null
          }
        }
        console.log('⚠️ OpenAI client not available, skipping image generation')
        return null
      }
      
      // Simulate AI content generation with enhanced variety
      await new Promise(resolve => setTimeout(resolve, 2000))
      
      const themes = {
        morning: ['Fresh Start', 'Energy', 'Productivity', 'New Beginnings'],
        afternoon: ['Focus', 'Achievement', 'Progress', 'Momentum'],
        evening: ['Reflection', 'Gratitude', 'Peace', 'Completion'],
        night: ['Dreams', 'Rest', 'Planning', 'Inspiration']
      }
      
      const currentThemes = themes[timeContext.timeOfDay] || themes.morning
      const selectedTheme = currentThemes[Math.floor(Math.random() * currentThemes.length)]
      
      // Generate AI images for different themes
      const imagePrompts = {
        moodboard: {
          colors: `Abstract ${selectedTheme.toLowerCase()} color palette, aesthetic gradient, vibrant mood`,
          textures: `${selectedTheme.toLowerCase()} textures and materials, artistic composition, creative surface`,
          vibes: `${selectedTheme.toLowerCase()} mood and atmosphere, ethereal aesthetic, inspiring scene`,
          elements: `${selectedTheme.toLowerCase()} design elements, minimalist composition, modern aesthetic`
        },
        visionboard: {
          goals: `${selectedTheme.toLowerCase()} achievement and success visualization, motivational imagery`,
          aspirations: `${selectedTheme.toLowerCase()} dreams and aspirations, inspiring lifestyle scene`,
          lifestyle: `${selectedTheme.toLowerCase()} lifestyle and wellness, beautiful living space`,
          future: `${selectedTheme.toLowerCase()} future vision, goal achievement representation`
        }
      }
      
      const modePrompts = imagePrompts[mode] || imagePrompts.moodboard
      
      // Generate images concurrently
      console.log('🎨 Starting AI image generation for', Object.keys(modePrompts).length, 'prompts')
      const imagePromisesList = Object.values(modePrompts).map(prompt => generateAIImage(prompt))
      const generatedImages = await Promise.all(imagePromisesList)
      console.log('🖼️ Generated images:', generatedImages.filter(img => img).length, 'successful out of', generatedImages.length)
      
      // For testing purposes, add placeholder images if API fails
      const placeholderImages = [
        'https://images.unsplash.com/photo-1541701494587-cb58502866ab?w=400&h=400&fit=crop',
        'https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=400&h=400&fit=crop', 
        'https://images.unsplash.com/photo-1486312338219-ce68e2c6098d?w=400&h=400&fit=crop',
        'https://images.unsplash.com/photo-1611224923853-80b023f02d71?w=400&h=400&fit=crop'
      ]
      
      // Use AI images if available, otherwise use placeholders for testing
      const finalImages = generatedImages.map((img, index) => {
        if (img) return img // Use real AI image if available
        if (aiSettings.preferences.includeImages && aiSettings.preferences.style === 'rich') {
          return placeholderImages[index] // Use placeholder for testing
        }
        return null // No image
      })
      
      const newItems = [
        {
          id: Date.now() + 1,
          content: `🌟 ${selectedTheme} ${mode === 'moodboard' ? 'Aesthetics' : 'Goals'}`,
          details: [
            `Perfect for ${timeContext.timeOfDay} ${mode} sessions`,
            `Designed for ${timeContext.dayOfWeek} motivation`,
            `${aiSettings.preferences.intensity} intensity focus`
          ],
          aiGenerated: true,
          timestamp: new Date().toISOString(),
          context: timeContext,
          position: { x: 60 + Math.random() * 100, y: 140 + Math.random() * 50 },
          type: 'text'
        },
        {
          id: Date.now() + 2,
          content: `✨ ${timeContext.isWeekend ? 'Weekend' : 'Weekday'} ${selectedTheme}`,
          details: [
            `Tailored for ${timeContext.hour}:00 ${timeContext.timeOfDay}`,
            `${mode} content that adapts to your schedule`,
            `Dynamic ${aiSettings.preferences.style} styling`
          ],
          aiGenerated: true,
          timestamp: new Date().toISOString(),
          context: timeContext,
          position: { x: 300 + Math.random() * 100, y: 160 + Math.random() * 50 },
          type: 'text'
        }
      ]
      
      // Add AI-generated images if available
      console.log('📷 Processing images for display...')
      if (finalImages.some(img => img)) {
        console.log('✅ Adding', finalImages.filter(img => img).length, 'images to the board')
        finalImages.forEach((imageUrl, index) => {
          if (imageUrl) {
            const imageLabels = Object.keys(modePrompts)
            newItems.push({
              id: Date.now() + 10 + index,
              content: imageUrl,
              title: `AI ${selectedTheme} ${imageLabels[index] || 'Visual'}`,
              details: [
                `AI-generated ${imageLabels[index] || 'visual'} content`,
                `Created for ${timeContext.timeOfDay} ${mode}`,
                `${aiSettings.preferences.style} artistic style`
              ],
              aiGenerated: true,
              timestamp: new Date().toISOString(),
              context: timeContext,
              position: { 
                x: 150 + (index * 200) + Math.random() * 50, 
                y: 300 + Math.random() * 100 
              },
              type: 'image'
            })
          }
        })
      } else {
        console.log('⚠️ No images available, using text fallback content')
        // Fallback content when AI images are not available
        newItems.push(
          {
            id: Date.now() + 3,
            content: `🎯 ${selectedTheme} Vibes`,
            details: [
              `AI-powered ${mode} for ${timeContext.timeOfDay}`,
              `Contextual content for better engagement`,
              `Updates based on time and lifestyle patterns`
            ],
            aiGenerated: true,
            timestamp: new Date().toISOString(),
            context: timeContext,
            position: { x: 150 + Math.random() * 100, y: 300 + Math.random() * 50 },
            type: 'text'
          },
          {
            id: Date.now() + 4,
            content: `💫 Dynamic ${selectedTheme}`,
            details: [
              `Smart content that evolves with your needs`,
              `${timeContext.dayOfWeek} ${timeContext.timeOfDay} optimization`,
              `Personalized ${mode} experience`
            ],
            aiGenerated: true,
            timestamp: new Date().toISOString(),
            context: timeContext,
            position: { x: 420 + Math.random() * 100, y: 280 + Math.random() * 50 },
            type: 'text'
          }
        )
      }
      
      setItems(newItems)
      setCurrentMood(`Dynamic ${selectedTheme} (${timeContext.timeOfDay})`)
      setLastAiUpdate(new Date())
      setAiUpdateHistory(prev => [...prev.slice(-9), {
        timestamp: new Date(),
        theme: selectedTheme,
        context: timeContext,
        itemCount: newItems.length,
        hasImages: finalImages.some(img => img),
        imageCount: finalImages.filter(img => img).length
      }])
      
    } catch (error) {
      console.error('Error generating dynamic content:', error)
    } finally {
      setIsLoading(false)
    }
  }

  // Auto-update effect for dynamic mode
  useEffect(() => {
    let interval
    
    if (interfaceMode === 'dynamic' && aiActive && aiSettings.frequency !== 'manual') {
      let intervalMs = 60000 // default 1 minute
      
      switch (aiSettings.frequency) {
        case 'realtime':
          intervalMs = 30000 // 30 seconds
          break
        case 'hourly':
          intervalMs = 3600000 // 1 hour
          break
        case 'daily':
          intervalMs = 86400000 // 24 hours
          break
        case 'weekly':
          intervalMs = 604800000 // 7 days
          break
        case 'smart':
          // Smart mode: more frequent during active hours, less during night
          const hour = new Date().getHours()
          if (hour >= 9 && hour <= 18) {
            intervalMs = 1800000 // 30 minutes during work hours
          } else if (hour >= 19 && hour <= 22) {
            intervalMs = 3600000 // 1 hour during evening
          } else {
            intervalMs = 14400000 // 4 hours during night/early morning
          }
          break
        case 'custom':
          intervalMs = aiSettings.customInterval * 60000
          break
      }
      
      interval = setInterval(() => {
        generateDynamicContent()
      }, intervalMs)
    }
    
    return () => {
      if (interval) clearInterval(interval)
    }
  }, [interfaceMode, aiActive, aiSettings.frequency, aiSettings.customInterval])

  // Settings handlers
  const handleAiSettingsChange = (category, newSettings) => {
    setAiSettings(prev => ({
      ...prev,
      [category]: newSettings
    }))
  }

  const handleClearContent = (type) => {
    if (type === 'all') {
      setItems([])
      setPartitionContents({})
      setCurrentMood('')
      setAiUpdateHistory([])
      setLastAiUpdate(null)
    }
  }

  const handleModeChange = (newMode) => {
    if (newMode !== mode) {
      // Clear all content when switching modes
      setItems([])
      setPartitionContents({})
      setCurrentMood('')
      setAiUpdateHistory([])
      setLastAiUpdate(null)
      setMode(newMode)
      console.log(`🔄 Switched to ${newMode} mode and cleared all content`)
    }
  }

  const handleExport = (format) => {
    // Export functionality placeholder
    console.log(`Exporting as ${format}...`)
    // In a real implementation, this would capture the canvas and export it
    alert(`Export as ${format.toUpperCase()} coming soon!`)
  }

  const generateContent = async (mood) => {
    setIsLoading(true)
    setCurrentMood(mood)
    
    try {
      await new Promise(resolve => setTimeout(resolve, 1500))
      
      const newItems = [
        {
          id: 1,
          content: `🎨 ${mood} Colors`,
          details: ['Vibrant color palette', 'Inspiring combinations'],
          aiGenerated: true,
          position: { x: 50, y: 120 }
        },
        {
          id: 2,
          content: `✨ ${mood} Textures`,
          details: ['Rich surface materials', 'Tactile experiences'],
          aiGenerated: true,
          position: { x: 300, y: 150 }
        },
        {
          id: 3,
          content: `🌈 ${mood} Vibes`,
          details: ['Emotional atmosphere', 'Feeling and mood'],
          aiGenerated: true,
          position: { x: 150, y: 280 }
        },
        {
          id: 4,
          content: `💫 ${mood} Elements`,
          details: ['Key design components', 'Visual focal points'],
          aiGenerated: true,
          position: { x: 400, y: 250 }
        }
      ]
      
      setItems(newItems)
    } catch (error) {
      console.error('Error generating content:', error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="app">
        <div className="app-container">
          {/* Header */}
          <motion.header
            className="app-header glass-effect"
            initial={{ y: -50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.6 }}
          >
            <div className="header-content">
              <div className="header-left">
                <h1 className="app-title">
                  <span className="title-gradient">{mode === 'moodboard' ? 'Moodboard' : 'Vision Board'}</span>
                </h1>
              </div>
              
              <div className="header-right">
                <div className="header-controls">
                  {/* Interface Mode Selector */}
                  <div style={{ marginBottom: '1rem' }}>
                    <div style={{ 
                      display: 'flex', 
                      gap: '0.5rem', 
                      background: 'rgba(255,255,255,0.1)',
                      borderRadius: '8px',
                      padding: '0.25rem'
                    }}>
                      {[
                        { key: 'drag-drop', label: '🎨 Free Drag', icon: '🔄' },
                        { key: 'manual', label: '📐 Manual Grid', icon: '🗺️' },
                        { key: 'dynamic', label: '🤖 AI Dynamic', icon: '✨' }
                      ].map(({ key, label, icon }) => (
                        <motion.button
                          key={key}
                          className={`mode-btn ${interfaceMode === key ? 'active' : ''}`}
                          onClick={() => setInterfaceMode(key)}
                          style={{
                            background: interfaceMode === key 
                              ? 'rgba(255,234,167,0.3)' 
                              : 'transparent',
                            border: interfaceMode === key 
                              ? '2px solid rgba(255,234,167,0.6)' 
                              : '1px solid rgba(255,255,255,0.2)',
                            borderRadius: '6px',
                            padding: '0.5rem 0.75rem',
                            color: 'white',
                            fontSize: '0.8rem',
                            fontWeight: '600',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.25rem'
                          }}
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                        >
                          <span>{icon}</span>
                          <span>{label}</span>
                        </motion.button>
                      ))}
                    </div>
                  </div>
                  
                  {/* Board Type Selector */}
                  <motion.button
                    className={`mode-btn ${mode === 'moodboard' ? 'active' : ''}`}
                    onClick={() => handleModeChange('moodboard')}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    🎨 Moodboard
                  </motion.button>
                  <motion.button
                    className={`mode-btn ${mode === 'visionboard' ? 'active' : ''}`}
                    onClick={() => handleModeChange('visionboard')}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    🎯 Vision Board
                  </motion.button>
                  
                  {/* Settings Button */}
                  <motion.button
                    onClick={() => setShowSettings(true)}
                    style={{
                      background: 'rgba(255,255,255,0.1)',
                      border: '1px solid rgba(255,255,255,0.2)',
                      borderRadius: '8px',
                      padding: '0.5rem',
                      color: 'white',
                      fontSize: '1.2rem',
                      cursor: 'pointer',
                      width: '40px',
                      height: '40px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                    whileHover={{ scale: 1.05, background: 'rgba(255,234,167,0.2)' }}
                    whileTap={{ scale: 0.95 }}
                    title="Settings"
                  >
                    ⚙️
                  </motion.button>
                </div>
              </div>
            </div>
          </motion.header>

          {/* Main Content */}
          <main className="app-main">
            <div className="main-content">
              {/* Conditional Interface Rendering */}
              {interfaceMode === 'drag-drop' && (
                <>
                  {/* Controls for Drag & Drop Mode */}
                  <motion.div
                    className="controls-panel"
                    initial={{ x: -50, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ delay: 0.3, duration: 0.6 }}
                  >
                    <div className="mood-input-container glass-effect" style={{ padding: '1.5rem', borderRadius: '16px' }}>
                      <h3 style={{ color: 'white', marginBottom: '1rem' }}>
                        🎯 {mode === 'moodboard' ? 'Aesthetic Generator' : 'Goal Setter'}
                      </h3>
                      <input 
                        type="text" 
                        placeholder={`Describe your ${mode === 'moodboard' ? 'aesthetic vision' : 'life goals'}...`}
                        onKeyPress={(e) => {
                          if (e.key === 'Enter' && e.target.value.trim()) {
                            generateContent(e.target.value.trim())
                            e.target.value = ''
                          }
                        }}
                        style={{
                          width: '100%',
                          padding: '0.75rem',
                          borderRadius: '8px',
                          border: '1px solid rgba(255,255,255,0.3)',
                          background: 'rgba(255,255,255,0.1)',
                          color: 'white',
                          marginBottom: '1rem',
                          fontSize: '1rem'
                        }}
                        disabled={isLoading}
                      />
                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
                        {['Bold & Energetic', 'Calm & Peaceful', 'Creative & Inspiring', 'Professional'].map((suggestion) => (
                          <motion.button 
                            key={suggestion}
                            type="button"
                            onClick={() => generateContent(suggestion)}
                            style={{
                              background: 'rgba(255,255,255,0.1)',
                              border: '1px solid rgba(255,255,255,0.2)',
                              borderRadius: '16px',
                              padding: '0.375rem 0.75rem',
                              color: 'rgba(255,255,255,0.8)',
                              fontSize: '0.8rem',
                              cursor: 'pointer',
                              transition: 'all 0.2s ease'
                            }}
                            disabled={isLoading}
                            whileHover={{ scale: 1.05, background: 'rgba(255,234,167,0.2)' }}
                            whileTap={{ scale: 0.95 }}
                          >
                            {suggestion}
                          </motion.button>
                        ))}
                      </div>
                      <motion.button 
                        onClick={() => generateContent('creative and inspiring')}
                        disabled={isLoading}
                        style={{
                          background: isLoading ? 'rgba(150,150,150,0.5)' : 'linear-gradient(135deg, #ffeaa7 0%, #fab1a0 100%)',
                          border: 'none',
                          borderRadius: '8px',
                          padding: '0.75rem 1.5rem',
                          color: 'white',
                          fontWeight: '600',
                          cursor: isLoading ? 'not-allowed' : 'pointer',
                          width: '100%',
                          fontSize: '1rem'
                        }}
                        whileHover={!isLoading ? { scale: 1.02 } : {}}
                        whileTap={!isLoading ? { scale: 0.98 } : {}}
                      >
                        {isLoading ? '🎨 Generating...' : '✨ Generate Drag & Drop Content'}
                      </motion.button>
                    </div>
                  </motion.div>

                  {/* Canvas for Drag & Drop */}
                  <motion.div
                    className="canvas-section"
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 0.5, duration: 0.6 }}
                  >
                    <DropCanvas 
                      items={items}
                      onItemMove={handleItemMove}
                      currentMood={currentMood}
                      mode={mode}
                    />
                  </motion.div>
                </>
              )}

              {/* Manual Mode Interface */}
              {interfaceMode === 'manual' && (
                <>
                  <motion.div
                    className="controls-panel"
                    initial={{ x: -50, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ delay: 0.3, duration: 0.6 }}
                  >
                    <div className="mood-input-container glass-effect" style={{ padding: '1.5rem', borderRadius: '16px' }}>
                      <h3 style={{ color: 'white', marginBottom: '1rem' }}>
                        📐 Manual {mode === 'moodboard' ? 'Moodboard' : 'Vision Board'}
                      </h3>
                      <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.9rem', marginBottom: '1rem' }}>
                        Create your {mode} by adding content to individual partitions. Upload images, videos, or add text to each section.
                      </p>
                      
                      <LayoutSelector 
                        selectedLayout={selectedLayout}
                        onLayoutChange={setSelectedLayout}
                      />
                    </div>
                  </motion.div>

                  <motion.div
                    className="canvas-section"
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 0.5, duration: 0.6 }}
                    style={{ display: 'flex', justifyContent: 'center' }}
                  >
                    <ManualModeCanvas
                      selectedLayout={selectedLayout}
                      partitionContents={partitionContents}
                      onContentChange={handlePartitionContentChange}
                    />
                  </motion.div>
                </>
              )}

              {/* Dynamic AI Mode Interface */}
              {interfaceMode === 'dynamic' && (
                <>
                  <motion.div
                    className="controls-panel"
                    initial={{ x: -50, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ delay: 0.3, duration: 0.6 }}
                  >
                    <div className="mood-input-container glass-effect" style={{ padding: '1.5rem', borderRadius: '16px' }}>
                      <h3 style={{ color: 'white', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        🤖 AI Dynamic {mode === 'moodboard' ? 'Moodboard' : 'Vision Board'}
                        <div style={{
                          background: aiActive ? 'rgba(34,197,94,0.3)' : 'rgba(239,68,68,0.3)',
                          color: aiActive ? '#22c55e' : '#ef4444',
                          padding: '0.25rem 0.5rem',
                          borderRadius: '12px',
                          fontSize: '0.7rem',
                          fontWeight: 'bold'
                        }}>
                          {aiActive ? '• ACTIVE' : '• INACTIVE'}
                        </div>
                      </h3>
                      
                      {/* AI Toggle */}
                      <div style={{ marginBottom: '1.5rem' }}>
                        <motion.button
                          onClick={() => setAiActive(!aiActive)}
                          style={{
                            background: aiActive 
                              ? 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)'
                              : 'linear-gradient(135deg, #6b7280 0%, #4b5563 100%)',
                            border: 'none',
                            borderRadius: '8px',
                            padding: '0.75rem 1.5rem',
                            color: 'white',
                            fontWeight: '600',
                            cursor: 'pointer',
                            width: '100%',
                            fontSize: '1rem',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '0.5rem'
                          }}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                        >
                          {aiActive ? '⏸️ Pause AI Updates' : '▶️ Start AI Updates'}
                        </motion.button>
                      </div>

                      {/* Frequency Settings */}
                      <div style={{ marginBottom: '1rem' }}>
                        <label style={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.9rem', marginBottom: '0.5rem', display: 'block' }}>
                          🔄 Update Frequency
                        </label>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem' }}>
                          {[
                            { key: 'realtime', label: 'Real-time', desc: '30s' },
                            { key: 'hourly', label: 'Hourly', desc: '1h' },
                            { key: 'daily', label: 'Daily', desc: '24h' },
                            { key: 'weekly', label: 'Weekly', desc: '7d' },
                            { key: 'smart', label: 'Smart', desc: 'Auto' },
                            { key: 'custom', label: 'Custom', desc: 'Set' }
                          ].map(({ key, label, desc }) => (
                            <motion.button
                              key={key}
                              onClick={() => setAiSettings(prev => ({ ...prev, frequency: key }))}
                              style={{
                                background: aiSettings.frequency === key 
                                  ? 'rgba(255,234,167,0.3)' 
                                  : 'rgba(255,255,255,0.1)',
                                border: aiSettings.frequency === key 
                                  ? '2px solid rgba(255,234,167,0.6)' 
                                  : '1px solid rgba(255,255,255,0.2)',
                                borderRadius: '8px',
                                padding: '0.5rem',
                                color: 'white',
                                fontSize: '0.75rem',
                                cursor: 'pointer',
                                minWidth: '60px',
                                textAlign: 'center',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '0.25rem'
                              }}
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                            >
                              <span>{label}</span>
                              <span style={{ opacity: 0.7, fontSize: '0.65rem' }}>{desc}</span>
                            </motion.button>
                          ))}
                        </div>
                        
                        {aiSettings.frequency === 'custom' && (
                          <input
                            type="number"
                            value={aiSettings.customInterval}
                            onChange={(e) => setAiSettings(prev => ({ ...prev, customInterval: parseInt(e.target.value) || 60 }))}
                            placeholder="Minutes"
                            style={{
                              width: '100%',
                              padding: '0.5rem',
                              borderRadius: '6px',
                              border: '1px solid rgba(255,255,255,0.3)',
                              background: 'rgba(255,255,255,0.1)',
                              color: 'white',
                              fontSize: '0.9rem'
                            }}
                          />
                        )}
                      </div>

                      {/* AI Triggers */}
                      <div style={{ marginBottom: '1rem' }}>
                        <label style={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.9rem', marginBottom: '0.5rem', display: 'block' }}>
                          🎯 AI Triggers
                        </label>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.5rem' }}>
                          {[
                            { key: 'timeOfDay', label: 'Time of Day', icon: '🕰️' },
                            { key: 'mood', label: 'Mood Changes', icon: '🌈' },
                            { key: 'lifestyle', label: 'Lifestyle', icon: '🏃' },
                            { key: 'weather', label: 'Weather', icon: '☁️' }
                          ].map(({ key, label, icon }) => (
                            <motion.button
                              key={key}
                              onClick={() => setAiSettings(prev => ({
                                ...prev,
                                triggers: { ...prev.triggers, [key]: !prev.triggers[key] }
                              }))}
                              style={{
                                background: aiSettings.triggers[key] 
                                  ? 'rgba(34,197,94,0.2)' 
                                  : 'rgba(255,255,255,0.1)',
                                border: aiSettings.triggers[key] 
                                  ? '2px solid rgba(34,197,94,0.5)' 
                                  : '1px solid rgba(255,255,255,0.2)',
                                borderRadius: '6px',
                                padding: '0.5rem',
                                color: 'white',
                                fontSize: '0.75rem',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.25rem'
                              }}
                              whileHover={{ scale: 1.02 }}
                              whileTap={{ scale: 0.98 }}
                            >
                              <span>{icon}</span>
                              <span>{label}</span>
                            </motion.button>
                          ))}
                        </div>
                      </div>

                      {/* Custom Prompt */}
                      <div style={{ marginBottom: '1rem' }}>
                        <label style={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.9rem', marginBottom: '0.5rem', display: 'block' }}>
                          ✍️ Custom AI Instructions (Optional)
                        </label>
                        <textarea
                          value={aiSettings.customPrompt}
                          onChange={(e) => setAiSettings(prev => ({ ...prev, customPrompt: e.target.value }))}
                          placeholder={`Tell the AI how you want your ${mode} to be customized...`}
                          style={{
                            width: '100%',
                            height: '80px',
                            padding: '0.75rem',
                            borderRadius: '8px',
                            border: '1px solid rgba(255,255,255,0.3)',
                            background: 'rgba(255,255,255,0.1)',
                            color: 'white',
                            fontSize: '0.9rem',
                            resize: 'vertical'
                          }}
                        />
                      </div>

                      {/* Generate Now Button */}
                      <motion.button 
                        onClick={() => generateDynamicContent()}
                        disabled={isLoading}
                        style={{
                          background: isLoading 
                            ? 'rgba(150,150,150,0.5)' 
                            : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                          border: 'none',
                          borderRadius: '8px',
                          padding: '0.75rem 1.5rem',
                          color: 'white',
                          fontWeight: '600',
                          cursor: isLoading ? 'not-allowed' : 'pointer',
                          width: '100%',
                          fontSize: '1rem'
                        }}
                        whileHover={!isLoading ? { scale: 1.02 } : {}}
                        whileTap={!isLoading ? { scale: 0.98 } : {}}
                      >
                        {isLoading ? '🤖 AI Generating...' : '⚡ Generate Dynamic Content Now'}
                      </motion.button>

                      {/* Status Info */}
                      {lastAiUpdate && (
                        <div style={{ 
                          marginTop: '1rem', 
                          padding: '0.75rem',
                          background: 'rgba(255,255,255,0.05)',
                          borderRadius: '8px',
                          fontSize: '0.8rem',
                          color: 'rgba(255,255,255,0.8)'
                        }}>
                          <div style={{ marginBottom: '0.5rem' }}>
                            🔄 Last Update: {lastAiUpdate.toLocaleTimeString()}
                          </div>
                          <div>
                            📈 Total Updates: {aiUpdateHistory.length}
                          </div>
                        </div>
                      )}
                    </div>
                  </motion.div>

                  <motion.div
                    className="canvas-section"
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 0.5, duration: 0.6 }}
                  >
                    <DropCanvas 
                      items={items}
                      onItemMove={handleItemMove}
                      currentMood={currentMood}
                      mode={mode}
                    />
                  </motion.div>
                </>
              )}
            </div>
          </main>

          {/* Settings Panel Overlay */}
          <AnimatePresence>
            <SettingsPanel
              showSettings={showSettings}
              onClose={() => setShowSettings(false)}
              aiSettings={aiSettings}
              onAiSettingsChange={handleAiSettingsChange}
              interfaceMode={interfaceMode}
              onInterfaceModeChange={setInterfaceMode}
              partitionContents={partitionContents}
              onClearContent={handleClearContent}
              onExport={handleExport}
            />
          </AnimatePresence>

          {/* Loading Overlay */}
          <AnimatePresence>
            {isLoading && (
              <motion.div
                style={{
                  position: 'fixed',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  background: 'rgba(0, 0, 0, 0.6)',
                  backdropFilter: 'blur(15px)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  zIndex: 1000
                }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
              >
                <motion.div 
                  className="loading-content glass-effect" 
                  style={{ padding: '3rem', borderRadius: '24px', textAlign: 'center', minWidth: '320px' }}
                  initial={{ scale: 0.8, y: 20 }}
                  animate={{ scale: 1, y: 0 }}
                  transition={{ delay: 0.1, duration: 0.4 }}
                >
                  <motion.div 
                    style={{
                      width: '60px',
                      height: '60px',
                      border: '4px solid rgba(255, 255, 255, 0.2)',
                      borderTop: '4px solid #ffeaa7',
                      borderRadius: '50%',
                      margin: '0 auto 2rem'
                    }}
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                  />
                  <motion.p 
                    style={{ color: 'white', margin: 0, fontSize: '1.2rem', fontWeight: '600' }}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.3 }}
                  >
                    🎨 Creating Drag & Drop Content...
                  </motion.p>
                  <motion.p 
                    style={{ color: 'rgba(255,255,255,0.7)', margin: '0.5rem 0 0 0', fontSize: '0.95rem' }}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.5 }}
                  >
                    Theme: {currentMood}
                  </motion.p>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </DndProvider>
  )
}

function App() {
  return <DragDropMoodboardApp />
}

export default App