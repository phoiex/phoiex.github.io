import RoomImage from './RoomImage'
import { useEffect, useRef } from 'react'

import Snow from './Snow'
import DeskLaptop from './DeskLaptop'
import DeskClick from './DeskClick'
import { openBook } from './cabinTour'
import { controls } from '../data/controls'
import { headings, type Lang } from '../data/profile'
import './interior.css'

type Props = {
  lang: Lang
  light: boolean
  animated: boolean
}

// Snow and morning mist are clipped to the A-frame window.
export default function CabinInterior({ light, lang, animated }: Props) {
  const plate = useRef<HTMLDivElement>(null)
  const hostRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const lightRef = useRef(light)
  const redraw = useRef<() => void>(() => {})

  useEffect(() => {
    const host = hostRef.current
    const canvas = canvasRef.current
    if (!host) return
    const surface = plate.current!
    const ctx = canvas?.getContext('2d')

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    let w = 0
    let h = 0
    let rafId = 0
    let visible = true
    let t = 0
    let prev = 0

    const flakes = Array.from({ length: 58 }, () => ({
      x: Math.random(),
      y: Math.random(),
      depth: 0.3 + Math.random() * 0.7,
      phase: Math.random() * Math.PI * 2,
    }))

    function resize() {
      if (!host) return
      // The right edge of the composition falls between the cup and the former
      // album position. Use one crop for the illustration, the glass and hit areas.
      const right = Number(getComputedStyle(host).getPropertyValue('--desk-edge')) || 0.839
      const aspect = 16 / 9
      w = Math.max(host.clientWidth / right, host.clientHeight * aspect)
      h = w / aspect
      Object.assign(surface.style, {
        width: w + 'px',
        height: h + 'px',
        left: host.clientWidth - w * right + 'px',
        top: (host.clientHeight - h) * 0.72 + 'px',
      })
      if (!ctx || !canvas) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2, 2200 / w)
      canvas.width = Math.max(1, Math.round(w * dpr))
      canvas.height = Math.max(1, Math.round(h * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    function draw(ts: number) {
      if (!ctx || !host) return
      const dt = prev ? Math.min((ts - prev) / 1000, 0.05) : 0.016
      prev = ts
      if (!motionQuery.matches) t += dt

      ctx.clearRect(0, 0, w, h)
      const isLight = lightRef.current

      // Window bounds in the 16:9 source, independent of the viewport crop.
      const winLeft = w * 0.47
      const winRight = w * 0.99
      const winTop = h * 0.02
      const winBottom = h * 0.73
      const winW = winRight - winLeft
      const winH = winBottom - winTop

      if (w > 0) {
        ctx.save()
        // Clip particles strictly inside the right A-frame window glass region
        ctx.beginPath()
        ctx.moveTo(w * 0.65, winTop)
        ctx.lineTo(w * 0.86, winTop)
        ctx.lineTo(winRight, h * 0.24)
        ctx.lineTo(winRight, winBottom)
        ctx.lineTo(winLeft, winBottom)
        ctx.lineTo(winLeft, h * 0.44)
        ctx.closePath()
        ctx.clip()

        if (!isLight) {
          // Crisp slow snowfall seen outside the cabin glass
          for (const f of flakes) {
            const fx =
              winLeft +
              ((((f.x * winW + t * (5 + f.depth * 8) + Math.sin(t * 0.5 + f.phase) * 12) % winW) +
                winW) %
                winW)
            const fy = winTop + ((f.y * winH + t * (12 + f.depth * 18)) % winH)
            ctx.fillStyle = `rgba(232, 242, 255, ${(0.18 + f.depth * 0.36).toFixed(3)})`
            ctx.beginPath()
            ctx.arc(fx, fy, 0.55 + f.depth * 1.05, 0, Math.PI * 2)
            ctx.fill()
          }
        } else {
          // Soft pale morning mist drifting past the alpine lake outside the glass
          for (let i = 0; i < 3; i++) {
            const drift = Math.sin(t * 0.14 + i * 2.1) * winW * 0.08
            const mxPos = winLeft + winW * (0.28 + i * 0.24) + drift
            const myPos = winTop + winH * (0.64 - i * 0.04)
            ctx.save()
            ctx.translate(mxPos, myPos)
            ctx.scale(winW * 0.36, winH * 0.1)
            const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
            g.addColorStop(0, 'rgba(255, 252, 245, 0.18)')
            g.addColorStop(1, 'rgba(255, 252, 245, 0)')
            ctx.fillStyle = g
            ctx.fillRect(-1, -1, 2, 2)
            ctx.restore()
          }
        }
        ctx.restore()
      }

      if (visible && !document.hidden && !motionQuery.matches) {
        rafId = requestAnimationFrame(draw)
      }
    }

    function schedule() {
      cancelAnimationFrame(rafId)
      if (visible && !document.hidden) {
        prev = 0
        rafId = requestAnimationFrame(draw)
      }
    }

    const observer = new ResizeObserver(() => {
      resize()
      if (ctx) schedule()
    })
    observer.observe(host)
    if (!ctx) {
      resize()
      return () => observer.disconnect()
    }
    const io = new IntersectionObserver(
      (entries) => {
        visible = Boolean(entries[0]?.isIntersecting)
        host.toggleAttribute('data-arrived', visible)
        schedule()
      },
      { threshold: 0.02 },
    )
    io.observe(host)

    motionQuery.addListener(schedule)
    redraw.current = schedule
    resize()
    schedule()

    document.addEventListener('visibilitychange', schedule)

    return () => {
      cancelAnimationFrame(rafId)
      io.disconnect()
      observer.disconnect()
      motionQuery.removeListener(schedule)
      redraw.current = () => {}
      document.removeEventListener('visibilitychange', schedule)
    }
  }, [animated])

  useEffect(() => {
    lightRef.current = light
    redraw.current()
  }, [light])

  return (
    <div className="cabin-interior" ref={hostRef}>
      <div className="interior-media" ref={plate}>
        <RoomImage src={light ? '/scenes/interior-morning.webp' : '/scenes/interior-night.webp'} />
        {!animated && <Snow windowOnly />}
        {animated && <canvas ref={canvasRef} className="interior-fx" aria-hidden="true" />}
        <DeskLaptop lang={lang} />
        <button
          className="desk-object notebook-hotspot"
          type="button"
          aria-label={animated ? controls.notebook[lang] : controls.researchBook[lang]}
          aria-controls="pillars"
          onClick={openBook}
        >
          <DeskClick label={headings.research[lang]} />
        </button>
      </div>
      <div className="interior-veil" aria-hidden="true" />
    </div>
  )
}
