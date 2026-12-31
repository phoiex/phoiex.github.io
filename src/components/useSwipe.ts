import { useRef, type TouchEvent } from 'react'
import { softMotion } from './tourMode'

// Let the browser own vertical scrolling and pinch zoom. During a horizontal
// gesture only the touched surface moves, without rendering React per frame.
export function useSwipe(
  turn: (step: 1 | -1) => void,
  surface: (el: HTMLElement) => HTMLElement | null,
  horizontal: (dx: number) => number,
) {
  const start = useRef<{ x: number; y: number; el: HTMLElement | null } | null>(null)
  function clear() {
    start.current?.el?.removeAttribute('data-swiping')
    start.current?.el?.style.removeProperty('--drag-x')
    start.current = null
  }
  return {
    onTouchStart(e: TouchEvent<HTMLElement>) {
      clear()
      if (e.touches.length !== 1 || (e.target as Element).closest('.viewer-filmstrip')) return
      const p = e.touches[0]
      start.current = {
        x: p.clientX,
        y: p.clientY,
        el: softMotion() ? surface(e.currentTarget) : null,
      }
    },
    onTouchMove(e: TouchEvent<HTMLElement>) {
      const origin = start.current
      if (!origin?.el) return
      const dx = e.touches[0].clientX - origin.x
      const dy = e.touches[0].clientY - origin.y
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 7) return
      if (Math.abs(dx) < Math.abs(dy) * 1.3) return clear()
      origin.el.setAttribute('data-swiping', '')
      origin.el.style.setProperty('--drag-x', horizontal(dx) + 'px')
    },
    onTouchEnd(e: TouchEvent<HTMLElement>) {
      if (!start.current) return
      const dx = e.changedTouches[0].clientX - start.current.x
      const dy = e.changedTouches[0].clientY - start.current.y
      clear()
      if (Math.abs(dx) > Math.max(40, Math.abs(dy) * 1.4)) turn(dx < 0 ? 1 : -1)
    },
    onTouchCancel: clear,
  }
}
