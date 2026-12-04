import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Move, RotateCcw, X, ZoomIn } from 'lucide-react'

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

const ImageCropper = ({ file, aspectRatio = 1, onCancel, onComplete }) => {
  const imageUrl = useMemo(() => URL.createObjectURL(file), [file])
  const stageRef = useRef(null)
  const dragStartRef = useRef(null)
  const [image, setImage] = useState(null)
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 })
  const [zoom, setZoom] = useState(1)
  const [offsetX, setOffsetX] = useState(0)
  const [offsetY, setOffsetY] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    return () => URL.revokeObjectURL(imageUrl)
  }, [imageUrl])

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return undefined

    const updateSize = () => {
      const { width, height } = stage.getBoundingClientRect()
      setStageSize({ width, height })
    }

    updateSize()
    const observer = new ResizeObserver(updateSize)
    observer.observe(stage)
    return () => observer.disconnect()
  }, [])

  const geometry = useMemo(() => {
    if (!image || stageSize.width === 0 || stageSize.height === 0) return null

    const scale = Math.max(
      stageSize.width / image.naturalWidth,
      stageSize.height / image.naturalHeight,
    )
    const displayWidth = image.naturalWidth * scale * zoom
    const displayHeight = image.naturalHeight * scale * zoom
    const maxOffsetX = Math.max(0, (displayWidth - stageSize.width) / 2)
    const maxOffsetY = Math.max(0, (displayHeight - stageSize.height) / 2)
    const panX = (offsetX / 100) * maxOffsetX
    const panY = (offsetY / 100) * maxOffsetY

    return {
      scale,
      displayWidth,
      displayHeight,
      maxOffsetX,
      maxOffsetY,
      panX,
      panY,
      cropWidth: stageSize.width / (scale * zoom),
      cropHeight: stageSize.height / (scale * zoom),
    }
  }, [image, offsetX, offsetY, stageSize, zoom])

  const handlePointerDown = (event) => {
    if (!geometry) return

    event.currentTarget.setPointerCapture(event.pointerId)
    dragStartRef.current = {
      pointerId: event.pointerId,
      clientX: event.clientX,
      clientY: event.clientY,
      offsetX,
      offsetY,
      maxOffsetX: geometry.maxOffsetX,
      maxOffsetY: geometry.maxOffsetY,
    }
    setIsDragging(true)
  }

  const handlePointerMove = (event) => {
    const dragStart = dragStartRef.current
    if (!dragStart || dragStart.pointerId !== event.pointerId) return

    const deltaX = dragStart.maxOffsetX
      ? ((event.clientX - dragStart.clientX) / dragStart.maxOffsetX) * 100
      : 0
    const deltaY = dragStart.maxOffsetY
      ? ((event.clientY - dragStart.clientY) / dragStart.maxOffsetY) * 100
      : 0

    setOffsetX(clamp(dragStart.offsetX + deltaX, -100, 100))
    setOffsetY(clamp(dragStart.offsetY + deltaY, -100, 100))
  }

  const handlePointerUp = (event) => {
    dragStartRef.current = null
    setIsDragging(false)
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  const resetCrop = () => {
    setZoom(1)
    setOffsetX(0)
    setOffsetY(0)
    setError('')
  }

  const handleComplete = () => {
    if (!image || !geometry) return

    setIsProcessing(true)
    setError('')
    const canvas = document.createElement('canvas')
    const outputWidth = 1200
    canvas.width = outputWidth
    canvas.height = Math.round(outputWidth / aspectRatio)
    const context = canvas.getContext('2d')

    if (!context) {
      setIsProcessing(false)
      setError('Could not prepare the crop. Please try another image.')
      return
    }

    const sourceScale = geometry.scale * zoom
    const sourceX = clamp(
      (image.naturalWidth - geometry.cropWidth) / 2 - geometry.panX / sourceScale,
      0,
      image.naturalWidth - geometry.cropWidth,
    )
    const sourceY = clamp(
      (image.naturalHeight - geometry.cropHeight) / 2 - geometry.panY / sourceScale,
      0,
      image.naturalHeight - geometry.cropHeight,
    )

    context.drawImage(
      image,
      sourceX,
      sourceY,
      geometry.cropWidth,
      geometry.cropHeight,
      0,
      0,
      canvas.width,
      canvas.height,
    )

    canvas.toBlob((blob) => {
      setIsProcessing(false)
      if (!blob) {
        setError('Could not create the cropped image. Please try again.')
        return
      }

      onComplete(new File(
        [blob],
        `${file.name.replace(/\.[^/.]+$/, '')}-cropped.webp`,
        { type: 'image/webp' },
      ))
    }, 'image/webp', 0.9)
  }

  return (
    <div className="admin-login-overlay px-3 sm:px-4">
      <div
        className="login-card large w-full max-w-3xl max-h-[92vh] overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="image-crop-title"
      >
        <div className="mb-6 flex items-center gap-4 text-primary sm:mb-8">
          <Move size={26} />
          <div className="flex-grow">
            <h3 id="image-crop-title" className="text-xl font-black uppercase sm:text-2xl">Crop Image</h3>
            <p className="text-[10px] text-white/40 uppercase tracking-[0.3em]">
              Drag the image to frame it. The preview matches the saved crop.
            </p>
          </div>
          <button type="button" onClick={onCancel} aria-label="Cancel crop" className="text-3xl text-white/40 hover:text-white">
            <X />
          </button>
        </div>

        <div className="mb-6 flex justify-center sm:mb-8">
          <div
            ref={stageRef}
            className={`relative touch-none select-none overflow-hidden rounded-xl bg-black/60 ring-1 ring-primary/40 shadow-[0_0_30px_rgba(0,122,204,0.12)] ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
            style={{
              aspectRatio,
              width: `min(100%, ${50 * aspectRatio}vh)`,
            }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
          >
            {imageUrl && (
              <img
                src={imageUrl}
                alt="Crop preview"
                draggable="false"
                onLoad={(event) => {
                  setImage(event.currentTarget)
                  setError('')
                }}
                onError={() => setError('This image could not be opened. Please choose another file.')}
                className="pointer-events-none absolute max-w-none"
                style={geometry ? {
                  width: geometry.displayWidth,
                  height: geometry.displayHeight,
                  left: `calc(50% + ${geometry.panX}px)`,
                  top: `calc(50% + ${geometry.panY}px)`,
                  transform: 'translate(-50%, -50%)',
                } : {
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                }}
              />
            )}
            <div className="pointer-events-none absolute inset-0 border border-white/10" />
          </div>
        </div>

        <div className="mb-6 flex items-center justify-between gap-4">
          <p className="text-xs leading-relaxed text-white/50">
            Drag to reposition, then adjust zoom and framing below.
          </p>
          <button
            type="button"
            onClick={resetCrop}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-[10px] font-black uppercase tracking-widest text-white/60 transition hover:border-primary/40 hover:text-white"
          >
            <RotateCcw size={13} /> Reset
          </button>
        </div>

        <div className="space-y-4 sm:space-y-5">
          <div>
            <label htmlFor="crop-zoom" className="field-label flex items-center gap-2">
              <ZoomIn size={14} /> Zoom
            </label>
            <input
              id="crop-zoom"
              type="range"
              min="1"
              max="3"
              step="0.01"
              value={zoom}
              onChange={(event) => setZoom(Number(event.target.value))}
              className="w-full accent-primary"
            />
          </div>
          <div>
            <label htmlFor="crop-horizontal" className="field-label">Horizontal position</label>
            <input
              id="crop-horizontal"
              type="range"
              min="-100"
              max="100"
              value={offsetX}
              onChange={(event) => setOffsetX(Number(event.target.value))}
              className="w-full accent-primary"
            />
          </div>
          <div>
            <label htmlFor="crop-vertical" className="field-label">Vertical position</label>
            <input
              id="crop-vertical"
              type="range"
              min="-100"
              max="100"
              value={offsetY}
              onChange={(event) => setOffsetY(Number(event.target.value))}
              className="w-full accent-primary"
            />
          </div>
        </div>

        {error && (
          <p role="alert" className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
            {error}
          </p>
        )}

        <button
          type="button"
          onClick={handleComplete}
          disabled={!image || !geometry || isProcessing}
          className="admin-action-btn mt-6 w-full justify-center py-4 sm:mt-8"
        >
          <Check size={16} /> {isProcessing ? 'Preparing Image...' : 'Use Cropped Image'}
        </button>
      </div>
    </div>
  )
}

export default ImageCropper
