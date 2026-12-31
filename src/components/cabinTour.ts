import { liteTour } from './tourMode'
import { softTravel } from './softTravel'
import { useEffect, useState } from 'react'
import { laptopMotion } from './laptopMotion'
export type Destination =
  | 'home'
  | 'research'
  | 'wall'
  | 'library'
  | 'hearth'
  | 'pillars'
  | 'works'
  | 'publications'
  | 'gallery'
  | 'journey'
  | 'plans'
const sections: Destination[] = [
  'home',
  'research',
  'wall',
  'gallery',
  'works',
  'publications',
  'journey',
]
const inside = () => document.documentElement.hasAttribute('data-lodge')
const roomStops: Destination[] = ['research', 'library', 'wall', 'hearth']
export function lookAround(id: 'research' | 'library' | 'wall' | 'hearth', replace = false) {
  if (!inside()) return
  const room = chapter('research')
  if (Math.abs(room.getBoundingClientRect().top) > 1)
    room.scrollIntoView({ behavior: 'smooth', block: 'start' })
  mark(id, replace)
}
function chapter(id: Destination) {
  if (id === 'library' && !inside()) id = 'wall'
  if (id === 'hearth' || id === 'library' || (id === 'wall' && inside())) id = 'research'
  return document.getElementById(id === 'pillars' ? 'research' : id)!
}
function hashRoute() {
  const id = location.hash.slice(1) as Destination
  return sections.includes(id) || roomStops.includes(id) || id === 'plans' || id === 'pillars'
    ? id
    : 'home'
}
function mark(id: Destination, replace = false) {
  if (hashRoute() !== id) {
    const href = '#' + id
    if (replace) history.replaceState(null, '', href)
    else history.pushState(null, '', href)
  }
  window.dispatchEvent(new Event('cabin-arrival'))
}
// The fallback adds one physical section. Re-anchor the same destination
// after the layout changes, including deep links and WebGL context loss.
export function changeRoomLayout(live: boolean) {
  const root = document.documentElement
  if (live === inside()) return
  const id = hashRoute()
  root.toggleAttribute('data-lodge', live)
  if (id === 'home' || id === 'pillars') return
  const dest = live ? id : id === 'library' ? 'wall' : id === 'hearth' ? 'research' : id
  if (dest !== id) mark(dest, true)
  chapter(dest).scrollIntoView({ behavior: 'instant', block: 'start' })
}
export function enterCabin() {
  const desk = chapter('research')
  desk.scrollIntoView({ behavior: 'instant' })
  desk.focus({ preventScroll: true })
  mark('research')
}
export function openBook() {
  if (document.documentElement.dataset.travel) return
  const desk = chapter('research')
  const pos = desk.getBoundingClientRect()
  if (pos.top > 1 || pos.bottom < innerHeight - 1) desk.scrollIntoView({ behavior: 'instant' })
  mark('pillars')
}
export function closeBook() {
  chapter('research').focus({ preventScroll: true })
  mark('research')
  document.querySelector<HTMLElement>('.notebook-hotspot')?.focus({ preventScroll: true })
}

// The four indoor directions share a single scroll position in the WebGL tour.
export function useCabinRoute() {
  const [position, setPosition] = useState<Destination>('home')
  useEffect(() => {
    const root = document.documentElement
    // Only reserve a track on systems that actually draw a classic scrollbar.
    root.toggleAttribute('data-gutter', window.innerWidth > root.clientWidth)
    const previous = history.scrollRestoration
    history.scrollRestoration = 'manual'
    let scrollFrame = 0,
      timer = 0,
      seeking = false
    const update = () => setPosition(hashRoute())
    function track() {
      scrollFrame = 0
      if (seeking || root.dataset.travel || document.querySelector('dialog[open]')) return
      const line = innerHeight * 0.38
      let id: Destination = 'home'
      for (const key of sections) {
        if (key === 'wall' && inside()) continue
        if (chapter(key).getBoundingClientRect().top <= line) id = key
      }
      if (id === 'research' && inside() && roomStops.includes(hashRoute())) id = hashRoute()
      if (
        id === 'journey' &&
        (innerWidth > 900
          ? hashRoute() === 'plans'
          : chapter('plans').getBoundingClientRect().top <= line ||
            scrollY + innerHeight >= root.scrollHeight - 4)
      )
        id = 'plans'
      if (id !== hashRoute()) mark(id, true)
    }
    function follow() {
      if (seeking) {
        clearTimeout(timer)
        timer = window.setTimeout(() => {
          seeking = false
          track()
        }, 150)
      }
      if (!scrollFrame) scrollFrame = requestAnimationFrame(track)
    }
    function go(id: Destination, smooth: boolean) {
      const node = chapter(id)
      update()
      node.focus({ preventScroll: true })
      seeking = true
      node.scrollIntoView({ behavior: smooth ? 'auto' : 'instant', block: 'start' })
      follow()
    }
    function link(e: MouseEvent) {
      const a = (e.target as Element)?.closest<HTMLAnchorElement>('a[href^="#"]')
      if (
        !a ||
        e.defaultPrevented ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey ||
        e.button !== 0
      )
        return
      const id = a.hash.slice(1) as Destination
      if (!document.getElementById(id)) return
      e.preventDefault()
      if (root.dataset.travel) return
      navigate(id, a.matches('.cabin-entry, .plaque') ? a : null)
    }
    function navigate(id: Destination, source?: Element | null) {
      softTravel(
        chapter(id),
        () => {
          mark(id)
          go(id, true)
        },
        source,
        id === 'home' || id === 'wall',
      )
    }
    function leave(event: KeyboardEvent) {
      if (
        event.key !== 'Escape' ||
        event.defaultPrevented ||
        root.dataset.travel ||
        document.querySelector('dialog[open],header.open')
      )
        return
      const active = document
        .elementFromPoint(innerWidth / 2, innerHeight / 2)
        ?.closest('.room-shot')?.id
      if (active === 'journey') void closeLaptop()
      else if (active === 'wall') navigate('research')
      else if (active === 'gallery') navigate('wall')
      else if (active === 'works' || active === 'publications') void returnToWall(active)
    }
    function restore() {
      document
        .querySelector<HTMLDialogElement>('.gallery-viewer[open]')
        ?.dispatchEvent(new Event('cancel', { cancelable: true }))
      go(hashRoute(), false)
    }
    const announce = () => {
      seeking = false
      clearTimeout(timer)
      update()
    }
    window.addEventListener('cabin-arrival', announce)
    window.addEventListener('keydown', leave)
    document.addEventListener('click', link)
    window.addEventListener('popstate', restore)
    window.addEventListener('hashchange', restore)
    window.addEventListener('scroll', follow, { passive: true })
    if (location.hash) restore()
    else track()
    return () => {
      cancelAnimationFrame(scrollFrame)
      clearTimeout(timer)
      root.removeAttribute('data-gutter')
      history.scrollRestoration = previous
      window.removeEventListener('cabin-arrival', announce)
      window.removeEventListener('keydown', leave)
      document.removeEventListener('click', link)
      window.removeEventListener('popstate', restore)
      window.removeEventListener('hashchange', restore)
      window.removeEventListener('scroll', follow)
    }
  }, [])
  return position
}
type WallDetail = 'works' | 'publications'
async function travel(from: Destination, to: Destination, action: 'zoom' | 'back', object: string) {
  const root = document.documentElement
  if (root.dataset.travel) return
  const backwards = action === 'back'
  const origin = chapter(from)
  const target = chapter(to)
  const physical = backwards ? target : origin
  const details = backwards ? origin : target
  if (liteTour()) {
    softTravel(
      target,
      () => {
        mark(to)
        target.scrollIntoView({ behavior: 'instant', block: 'start' })
        target.focus({ preventScroll: true })
      },
      backwards ? null : physical.querySelector(object),
      backwards,
    )
    return true
  }
  const moving = typeof target.animate === 'function'
  const screen = details.querySelector<HTMLElement>('.journal-screen')
  const returning = backwards && !!screen
  const duration = screen ? 940 : 730
  const tracks: Animation[] = []
  function animate(element: Element, frames: Keyframe[], easing = 'linear') {
    tracks.push(
      element.animate(frames, {
        duration,
        fill: 'both',
        easing,
        direction: backwards ? 'reverse' : 'normal',
      }),
    )
  }
  function settle() {
    tracks.forEach((track) => track.finish())
  }
  const journalTop = returning ? details.getBoundingClientRect().top : 0
  const movingPanel = returning ? details : target
  let interruptedByHistory = false
  const interrupted = () => {
    interruptedByHistory = true
    settle()
  }
  mark(to)
  try {
    if (moving) root.dataset.travel = action
    if (!moving) return true
    physical.style.zIndex = '41'
    details.style.zIndex = '43'
    if (returning) {
      // Move the scroll position while the opaque journal still fills the
      // viewport. After the zoom the WebGL surface is already in place.
      physical.scrollIntoView({ behavior: 'instant', block: 'start' })
      details.style.setProperty('--screen-inset', Math.max(0, -journalTop) + 'px')
    }
    const top = movingPanel.getBoundingClientRect().top
    const offset = returning ? journalTop - top : scrollY - Math.round(scrollY + top)
    movingPanel.style.translate = '0 ' + offset + 'px'
    if (returning) {
      // A direct journey link may be the room's first render.
      window.addEventListener('popstate', interrupted, { once: true })
      const readyBy = performance.now() + 1200
      do {
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        )
        if (interruptedByHistory) return
      } while (physical.querySelector('.alpine:not(.webgl-ready)') && performance.now() < readyBy)
    }
    target
      .querySelectorAll<HTMLElement>('[data-reveal]')
      .forEach((el) => (el.dataset.visible = 'true'))
    details.style.transformOrigin = '50% 50dvh'
    const rectObject = physical.querySelector(object)?.getBoundingClientRect()
    const focus = rectObject?.width ? rectObject : physical.getBoundingClientRect()

    const cx = focus.x + focus.width / 2,
      cy = focus.y + focus.height / 2
    physical.style.transformOrigin = `${cx}px ${cy - physical.getBoundingClientRect().top}px`
    const ease = 'cubic-bezier(.5,.02,.23,1)'
    // Let the room recede without magnifying the floating biography on top of it.
    if (physical.id === 'research' && !inside()) {
      animate(physical.querySelector('.cabin-stage-inner')!, [
        { opacity: 1 },
        { opacity: 0, offset: 0.2 },
        { opacity: 0 },
      ])
    }
    if (screen) {
      laptopMotion(physical, screen, focus, animate)
    } else {
      const scale = Math.min(5, Math.max(1.6, (innerWidth / focus.width) * 0.7))
      animate(
        physical,
        [
          { transform: 'translate(0,0) scale(1)' },
          {
            transform: `translate(${innerWidth * 0.5 - cx}px,${innerHeight * 0.5 - cy}px) scale(${scale})`,
          },
        ],
        ease,
      )
      animate(details, [
        { opacity: 0, transform: 'scale(.8)' },
        {
          opacity: 0,
          transform: 'scale(.8)',
          offset: 0.32,
          easing: 'cubic-bezier(.21,.83,.16,1)',
        },
        { opacity: 1, transform: 'scale(1)' },
      ])
    }
    window.addEventListener('resize', settle, { once: true })
    window.addEventListener('popstate', interrupted, { once: true })
    await Promise.all(tracks.map((t) => t.finished.catch(() => {})))
    return true
  } finally {
    window.removeEventListener('resize', settle)
    window.removeEventListener('popstate', interrupted)
    tracks.forEach((track) => track.cancel())
    movingPanel.style.removeProperty('translate')
    details.style.removeProperty('--screen-inset')
    for (const scene of [origin, target]) {
      scene.style.removeProperty('z-index')
      scene.style.removeProperty('transform-origin')
    }
    if (!interruptedByHistory) {
      if (!returning || !moving) target.scrollIntoView({ behavior: 'instant', block: 'start' })
      target.focus({ preventScroll: true })
    }
    delete root.dataset.travel
    window.dispatchEvent(new Event('cabin-arrival'))
  }
}

export const openLaptop = () => travel('research', 'journey', 'zoom', '.laptop-screen')
export const closeLaptop = () => travel('journey', 'research', 'back', '.laptop-screen')
export const viewWallItem = (id: WallDetail) =>
  inside()
    ? travel('library', id, 'zoom', '[data-anchor="' + id + '"]')
    : travel('wall', id, 'zoom', '.exhibit-' + id + ' .artwork')
export const returnToWall = (id: WallDetail) =>
  inside()
    ? travel(id, 'library', 'back', '[data-anchor="' + id + '"]')
    : travel(id, 'wall', 'back', '.exhibit-' + id + ' .artwork')
