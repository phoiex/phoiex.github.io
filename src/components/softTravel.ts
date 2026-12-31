import { softMotion } from './tourMode'

// Only the visible viewport is dissolved, even when two rooms are thousands
// of pixels apart. No scroll lock or queue: another tap can interrupt the shot.
export function softTravel(
  target: HTMLElement,
  arrive: () => void,
  source?: Element | null,
  returning = false,
) {
  if (!softMotion() || Math.abs(target.getBoundingClientRect().top) < 2) {
    arrive()
    return
  }
  if (!document.startViewTransition) {
    arrive()
    // Older Safari: ease in just the first visible part of the destination.
    const lead = target.querySelector(
      '.scene-fallback,.cabin-interior,.exhibits,.section-title,.journal-timeline h2,.plans-block',
    )
    lead?.animate?.(
      [
        { opacity: 0.35, translate: '0 10px' },
        { opacity: 1, translate: '0 0' },
      ],
      {
        duration: 320,
        easing: 'cubic-bezier(.2,.75,.28,1)',
      },
    )
    return
  }

  const root = document.documentElement
  const rect = source?.getBoundingClientRect()
  if (rect) {
    root.style.setProperty(
      '--approach',
      `${rect.x + rect.width / 2}px ${rect.y + rect.height / 2}px`,
    )
  }
  const cabin = source?.matches('.cabin-entry')
  root.dataset.crossing = cabin ? 'door' : 'leave'
  let interrupted = false
  const view = document.startViewTransition(() => {
    if (interrupted) return
    arrive()
    root.dataset.crossing = cabin ? 'desk' : returning ? 'back' : rect ? 'approach' : 'link'
  })
  const stop = () => {
    interrupted = true
    view.skipTransition()
  }
  const cleanup = () => {
    window.removeEventListener('popstate', stop)
    window.removeEventListener('pointerdown', stop)
    window.removeEventListener('keydown', stop)
    delete root.dataset.crossing
    root.style.removeProperty('--approach')
  }
  window.addEventListener('popstate', stop)
  window.addEventListener('pointerdown', stop, { passive: true })
  window.addEventListener('keydown', stop)
  view.finished.then(cleanup, cleanup)
}
