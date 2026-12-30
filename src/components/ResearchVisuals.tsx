import { useContext, useEffect, useRef } from 'react'
import { Tour } from './tourMode'

type VisualProps = {
  kind: 'affective' | 'long-context' | 'audio'
  active: boolean
  light: boolean
}

export default function ResearchVisual({ kind, active, light }: VisualProps) {
  const { mode } = useContext(Tour)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const activeRef = useRef(active)
  const lightRef = useRef(light)
  const hoverRef = useRef({ inside: false, x: 0.5, y: 0.5 })

  useEffect(() => {
    activeRef.current = active
  }, [active])

  useEffect(() => {
    lightRef.current = light
  }, [light])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const animate = mode !== 'still'
    let w = 0
    let h = 0
    let rafId = 0
    let visible = true
    let t = kind === 'affective' ? 1.2 : kind === 'long-context' ? 3.5 : 0.4
    let prev = 0

    function resize() {
      if (!canvas || !ctx) return
      // The live illustration is printed at page size even during a 3D turn.
      w = Math.max(1, canvas.clientWidth)
      h = Math.max(1, canvas.clientHeight)
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      schedule()
    }

    function onMove(e: PointerEvent) {
      const rect = canvas!.getBoundingClientRect()
      hoverRef.current = {
        inside: true,
        x: Math.min(1, Math.max(0, (e.clientX - rect.left) / Math.max(rect.width, 1))),
        y: Math.min(1, Math.max(0, (e.clientY - rect.top) / Math.max(rect.height, 1))),
      }
    }

    function onLeave() {
      hoverRef.current.inside = false
    }

    function drawAffective(c: CanvasRenderingContext2D, time: number, isLight: boolean, isActive: boolean) {
      const accent = isLight ? '#224538' : '#e2a258'
      const warm = isLight ? '#b86b35' : '#e8b97c'
      const cool = isLight ? 'rgba(34,69,56,0.34)' : 'rgba(136,184,204,0.42)'
      const grid = isLight ? 'rgba(26,36,32,0.08)' : 'rgba(236,234,228,0.08)'
      const label = isLight ? 'rgba(26,36,32,0.58)' : 'rgba(200,212,216,0.58)'

      const padX = 14
      const plotW = w * 0.68
      const midY = h * 0.52

      // Subtle baseline & guide grid
      c.strokeStyle = grid
      c.lineWidth = 1
      c.beginPath()
      c.moveTo(padX, midY)
      c.lineTo(padX + plotW, midY)
      c.moveTo(padX, h * 0.25)
      c.lineTo(padX + plotW, h * 0.25)
      c.moveTo(padX, h * 0.79)
      c.lineTo(padX + plotW, h * 0.79)
      c.stroke()

      const probeX = hoverRef.current.inside
        ? Math.min(padX + plotW, Math.max(padX, hoverRef.current.x * w))
        : padX + plotW * (0.55 + 0.22 * Math.sin(time * 0.45))

      // Secondary arousal curve
      c.beginPath()
      for (let i = 0; i <= 48; i++) {
        const u = i / 48
        const x = padX + u * plotW
        const y =
          midY -
          Math.sin(u * 5.2 - time * 1.15) * (h * 0.16) -
          Math.cos(u * 10.4 + time * 0.65) * (h * 0.06)
        if (i === 0) c.moveTo(x, y)
        else c.lineTo(x, y)
      }
      c.strokeStyle = cool
      c.lineWidth = 1.25
      c.stroke()

      // Primary streaming valence emotion curve
      let probeValY = midY
      c.beginPath()
      for (let i = 0; i <= 60; i++) {
        const u = i / 60
        const x = padX + u * plotW
        const y =
          midY -
          (Math.sin(u * 4.4 - time * 1.45) * 0.55 +
            Math.sin(u * 8.6 - time * 0.9 + 1.1) * 0.28 +
            Math.cos(u * 2.1 + time * 0.4) * 0.17) *
            (h * 0.32)
        if (i === 0) c.moveTo(x, y)
        else c.lineTo(x, y)
        if (Math.abs(x - probeX) < plotW / 55) probeValY = y
      }
      c.strokeStyle = accent
      c.lineWidth = isActive ? 2 : 1.6
      c.stroke()

      // Live streaming probe vertical line + transition dot
      c.strokeStyle = isLight ? 'rgba(184,107,53,0.35)' : 'rgba(226,162,88,0.38)'
      c.setLineDash([2, 3])
      c.beginPath()
      c.moveTo(probeX, h * 0.16)
      c.lineTo(probeX, h * 0.86)
      c.stroke()
      c.setLineDash([])

      c.fillStyle = warm
      c.beginPath()
      c.arc(probeX, probeValY, 3.6, 0, Math.PI * 2)
      c.fill()

      // Right-hand multimodal channels (A / V / T fusion weights)
      const barX = padX + plotW + 16
      const barW = Math.max(36, w - barX - 14)
      const channels = [
        { k: 'A', v: 0.58 + 0.28 * Math.sin(time * 1.3 + (hoverRef.current.inside ? hoverRef.current.x * 4 : 0)) },
        { k: 'V', v: 0.48 + 0.3 * Math.cos(time * 0.95 + 1.4) },
        { k: 'T', v: 0.62 + 0.24 * Math.sin(time * 0.78 + 2.6) },
      ]
      c.font = '10px "JetBrains Mono", monospace'
      c.textBaseline = 'middle'
      channels.forEach((ch, idx) => {
        const y = h * (0.28 + idx * 0.24)
        c.fillStyle = label
        c.fillText(ch.k, barX, y)
        const trackX = barX + 14
        const trackW = Math.max(18, barW - 14)
        c.fillStyle = grid
        c.fillRect(trackX, y - 2, trackW, 4)
        c.fillStyle = idx === 0 ? accent : idx === 1 ? cool : warm
        c.fillRect(trackX, y - 2, trackW * Math.max(0.15, Math.min(1, ch.v)), 4)
      })
    }

    function drawLongContext(c: CanvasRenderingContext2D, time: number, isLight: boolean, isActive: boolean) {
      const accent = isLight ? [34, 69, 56] : [226, 162, 88]
      const warm = isLight ? [184, 107, 53] : [235, 190, 120]
      const muted = isLight ? 'rgba(26,36,32,0.12)' : 'rgba(236,234,228,0.11)'
      const textCol = isLight ? 'rgba(26,36,32,0.52)' : 'rgba(200,212,216,0.52)'

      // Left: sliding long-context token stream (256K window)
      const streamLeft = 14
      const streamW = w * 0.44
      const rows = 4
      const cols = 10
      const cellW = (streamW - (cols - 1) * 3) / cols
      const cellH = 8
      const startY = (h - (rows * cellH + (rows - 1) * 6)) * 0.5
      const activeCol = hoverRef.current.inside
        ? Math.floor(hoverRef.current.x * cols)
        : Math.floor((time * 2.2) % cols)

      for (let r = 0; r < rows; r++) {
        for (let col = 0; col < cols; col++) {
          const x = streamLeft + col * (cellW + 3)
          const y = startY + r * (cellH + 6)
          const wave = 0.5 + 0.5 * Math.sin(col * 0.7 - time * 1.9 + r * 1.3)
          const isHot = col === activeCol % cols
          c.fillStyle = isHot
            ? `rgba(${accent[0]},${accent[1]},${accent[2]},${isActive ? 0.85 : 0.65})`
            : `rgba(${accent[0]},${accent[1]},${accent[2]},${(0.1 + wave * 0.24).toFixed(3)})`
          c.fillRect(x, y, cellW, cellH)
        }
      }

      // Middle: compression projection arcs from stream -> fixed persistent state matrix S
      const matCols = 6
      const matRows = 6
      const matSize = Math.min(h * 0.68, w * 0.26)
      const matLeft = w - matSize - 16
      const matTop = (h - matSize) * 0.5
      const gap = 3
      const sCell = (matSize - (matCols - 1) * gap) / matCols

      c.lineWidth = 1
      for (let k = 0; k < 4; k++) {
        const sy = startY + k * (cellH + 6) + cellH / 2
        const ty = matTop + ((k + 1) / 5) * matSize
        const pulse = 0.22 + 0.45 * (0.5 + 0.5 * Math.sin(time * 2.4 - k * 0.9))
        c.strokeStyle = `rgba(${warm[0]},${warm[1]},${warm[2]},${pulse.toFixed(3)})`
        c.beginPath()
        c.moveTo(streamLeft + streamW + 6, sy)
        c.bezierCurveTo(
          streamLeft + streamW + (matLeft - streamLeft - streamW) * 0.5,
          sy,
          streamLeft + streamW + (matLeft - streamLeft - streamW) * 0.5,
          ty,
          matLeft - 6,
          ty,
        )
        c.stroke()
      }

      // Right: fixed-size persistent state matrix S
      for (let r = 0; r < matRows; r++) {
        for (let col = 0; col < matCols; col++) {
          const x = matLeft + col * (sCell + gap)
          const y = matTop + r * (sCell + gap)
          const energy =
            0.5 +
            0.5 *
              Math.sin(
                (r * 0.9 + col * 0.7) +
                  time * 1.15 +
                  (hoverRef.current.inside ? hoverRef.current.x * 3.5 : 0),
              )
          c.fillStyle =
            energy > 0.72
              ? `rgba(${warm[0]},${warm[1]},${warm[2]},${(0.45 + energy * 0.48).toFixed(3)})`
              : energy > 0.35
                ? `rgba(${accent[0]},${accent[1]},${accent[2]},${(0.18 + energy * 0.32).toFixed(3)})`
                : muted
          c.fillRect(x, y, sCell, sCell)
        }
      }

      c.font = '9.5px "JetBrains Mono", monospace'
      c.fillStyle = textCol
      c.textBaseline = 'top'
      c.fillText('256K', streamLeft, 10)
      c.fillText('S', matLeft, 10)
    }

    function drawAudio(c: CanvasRenderingContext2D, time: number, isLight: boolean, isActive: boolean) {
      const accent = isLight ? '#224538' : '#e2a258'
      const subtle = isLight ? 'rgba(34,69,56,0.22)' : 'rgba(156,192,208,0.26)'
      const barCol = isLight ? 'rgba(34,69,56,0.16)' : 'rgba(236,234,228,0.12)'
      const padX = 14
      const span = w - padX * 2
      const midY = h * 0.54

      const freqMod = hoverRef.current.inside ? 0.65 + hoverRef.current.x * 1.15 : 1.0
      const ampMod = hoverRef.current.inside ? 0.75 + (1 - hoverRef.current.y) * 0.55 : 1.0

      // Fine acoustic spectrum ticks behind waveform
      const bars = 36
      const step = span / bars
      c.fillStyle = barCol
      for (let i = 0; i < bars; i++) {
        const u = i / (bars - 1)
        const env = Math.sin(u * Math.PI) ** 1.25
        const mag =
          env *
          ampMod *
          (0.3 +
            0.7 *
              Math.abs(
                Math.sin(u * 9.5 * freqMod - time * 2.1) * Math.cos(u * 4.2 + time * 1.1),
              )) *
          (h * 0.34)
        c.fillRect(padX + i * step, midY - mag, Math.max(1.5, step * 0.42), mag * 2)
      }

      // Secondary harmonic ribbon
      c.beginPath()
      for (let i = 0; i <= 72; i++) {
        const u = i / 72
        const env = Math.sin(u * Math.PI) ** 1.3
        const x = padX + u * span
        const y =
          midY +
          env *
            ampMod *
            Math.sin(u * 11 * freqMod + time * 1.8) *
            Math.cos(u * 3.5 - time * 0.7) *
            (h * 0.28)
        if (i === 0) c.moveTo(x, y)
        else c.lineTo(x, y)
      }
      c.strokeStyle = subtle
      c.lineWidth = 1.2
      c.stroke()

      // Primary prosody contour (pitch/energy line)
      c.beginPath()
      for (let i = 0; i <= 80; i++) {
        const u = i / 80
        const env = Math.sin(u * Math.PI) ** 1.15
        const x = padX + u * span
        const y =
          midY -
          env *
            ampMod *
            (0.65 * Math.sin(u * 7.5 * freqMod - time * 2.35) +
              0.35 * Math.sin(u * 14.2 * freqMod + time * 1.45)) *
            (h * 0.34)
        if (i === 0) c.moveTo(x, y)
        else c.lineTo(x, y)
      }
      c.strokeStyle = accent
      c.lineWidth = isActive ? 2 : 1.65
      c.stroke()
    }

    function tick(ts: number) {
      if (!ctx) return
      const dt = prev ? Math.min((ts - prev) / 1000, 0.05) : 0.016
      prev = ts
      if (animate) t += dt

      ctx.clearRect(0, 0, w, h)
      const isLight = lightRef.current
      const isActive = activeRef.current

      if (kind === 'affective') drawAffective(ctx, t, isLight, isActive)
      else if (kind === 'long-context') drawLongContext(ctx, t, isLight, isActive)
      else drawAudio(ctx, t, isLight, isActive)

      if (visible && !document.hidden && animate) {
        rafId = requestAnimationFrame(tick)
      }
    }

    function schedule() {
      cancelAnimationFrame(rafId)
      if (visible && !document.hidden) {
        prev = 0
        rafId = requestAnimationFrame(tick)
      }
    }

    const io = new IntersectionObserver(
      (entries) => {
        visible = Boolean(entries[0]?.isIntersecting)
        schedule()
      },
      { threshold: 0.05 },
    )
    io.observe(canvas)

    resize()

    canvas.addEventListener('pointermove', onMove, { passive: true })
    canvas.addEventListener('pointerleave', onLeave, { passive: true })
    window.addEventListener('resize', resize)
    document.addEventListener('visibilitychange', schedule)

    return () => {
      cancelAnimationFrame(rafId)
      io.disconnect()
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', schedule)
    }
  }, [kind, mode])

  return (
    <div className="research-visual" aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  )
}
