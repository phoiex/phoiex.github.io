import { useEffect, useState } from 'react'
export type Destination =
  | 'home'
  | 'research'
  | 'wall'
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
function chapter(id: Destination) {
  return document.getElementById(id === 'pillars' ? 'research' : id)!
}
function hashRoute() {
  const id = location.hash.slice(1) as Destination
  return sections.includes(id) || id === 'plans' || id === 'pillars' ? id : 'home'
}
function mark(id: Destination, replace = false) {
  if (hashRoute() !== id) {
    const href = '#' + id
    if (replace) history.replaceState(null, '', href)
    else history.pushState(null, '', href)
  }
  window.dispatchEvent(new Event('cabin-arrival'))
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

// The desk and the exhibition wall are separate stops in the native document flow.
export function useCabinRoute() {
  const [position, setPosition] = useState<Destination>('home')
  useEffect(() => {
    const root = document.documentElement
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
      for (const key of sections) if (chapter(key).getBoundingClientRect().top <= line) id = key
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
      navigate(id)
    }
    function navigate(id: Destination) {
      mark(id)
      go(id, true)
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
  const moving =
    !matchMedia('(prefers-reduced-motion:reduce)').matches && typeof target.animate === 'function'
  const duration = details.id === 'journey' ? 940 : 730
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
  const oldY = origin.getBoundingClientRect().top
  mark(to)
  try {
    if (moving) root.dataset.travel = action
    target.scrollIntoView({ behavior: 'instant', block: 'start' })
    target.focus({ preventScroll: true })
    if (!moving) return true
    origin.style.top = oldY - origin.getBoundingClientRect().top + 'px'
    physical.style.zIndex = '41'
    details.style.zIndex = '43'
    target
      .querySelectorAll<HTMLElement>('[data-reveal]')
      .forEach((el) => (el.dataset.visible = 'true'))
    details.style.transformOrigin = '50% 50dvh'
    const focus = physical.querySelector(object)!.getBoundingClientRect()

    const cx = focus.x + focus.width / 2,
      cy = focus.y + focus.height / 2
    physical.style.transformOrigin = `${cx}px ${cy - physical.getBoundingClientRect().top}px`
    const ease = 'cubic-bezier(.5,.02,.23,1)'
    // Let the room recede without magnifying the floating biography on top of it.
    if (from === 'research' || to === 'research') {
      animate(physical.querySelector('.cabin-stage-inner')!, [
        { opacity: 1 },
        { opacity: 0, offset: 0.2 },
        { opacity: 0 },
      ])
    }
    const screen = details.querySelector<HTMLElement>('.journal-screen')
    if (screen) {
      const rect = screen.getBoundingClientRect()
      const dx = rect.left + rect.width / 2 - cx,
        dy = rect.top + rect.height / 2 - cy
      const sx = focus.width / rect.width,
        sy = focus.height / rect.height
      // Keep the physical bezel behind the glass as it expands. Both share
      // one center line until the portrait layout grows beyond the viewport.
      const zoom = Math.min(7, 0.9 / sx, 0.84 / sy)
      const dyEnd = Math.min(innerHeight / 2, rect.top + rect.height / 2) - cy
      // Track the actual LCD at first, then let the reading area unfold into
      // its final proportions, including tall portrait screens.
      animate(
        physical,
        [
          { transform: 'translate3d(0,0,0) scale(1)' },
          { transform: `translate3d(${dx}px,${dyEnd}px,0) scale(${zoom})` },
        ],
        ease,
      )
      const display: Keyframe[] = [
        {
          transform: `translate3d(${-dx}px,${-dy}px,0) rotateZ(2deg) scale(${sx},${sy})`,
          opacity: 0.03,
        },
        { offset: 0.1, opacity: 1 },
      ]
      if (rect.height > innerHeight) {
        // Start with the proportions of the laptop, then let the timeline
        // unfurl vertically once the screen has reached the center.
        const lift = cy + dyEnd * 0.55 - (rect.top + rect.height / 2)
        const width = sx + (1 - sx) * 0.55
        const height = Math.min(0.42, (innerHeight * 0.37) / rect.height)
        // Keep the engraving at its original aspect while the glass changes shape.
        const engraving = [0, 0.09, 0.19, 0.36, 0.55, 0.63, 0.75, 1].map((offset) => {
          const x = sx + (1 - sx) * offset
          const y =
            offset <= 0.55
              ? sy + ((height - sy) * offset) / 0.55
              : height + ((1 - height) * (offset - 0.55)) / 0.45
          return { offset, transform: `scaleY(${x / y})` }
        })
        animate(screen.querySelector('.screen-glass img')!, engraving, ease)
        display.push({
          offset: 0.55,
          transform: `translate3d(${-dx * 0.45}px,${lift}px,0) rotateZ(.9deg) scale(${width},${height})`,
        })
      }
      display.push({ transform: 'translate3d(0,0,0) rotateZ(0deg) scale(1,1)', opacity: 1 })
      animate(screen, display, ease)
      animate(details.querySelector('.room-light')!, [
        { opacity: 0 },
        { opacity: 0, offset: 0.18 },
        { opacity: 1, offset: 0.75 },
        { opacity: 1 },
      ])
      animate(screen.querySelector('.screen-glass')!, [
        { opacity: 1 },
        { opacity: 1, offset: 0.28 },
        { opacity: 0, offset: 0.57 },
        { opacity: 0 },
      ])
      for (const panel of screen.querySelectorAll(
        '.journal-timeline, .journal-plans, .screen-close',
      )) {
        animate(panel, [
          { opacity: 0, transform: 'translateY(7px)' },
          { opacity: 0, transform: 'translateY(7px)', offset: 0.5, easing: 'ease-out' },
          { opacity: 1, transform: 'translateY(0)', offset: 0.91 },
          { opacity: 1, transform: 'translateY(0)' },
        ])
      }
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
    window.addEventListener('popstate', settle, { once: true })
    await Promise.all(tracks.map((t) => t.finished.catch(() => {})))
    return true
  } finally {
    window.removeEventListener('resize', settle)
    window.removeEventListener('popstate', settle)
    tracks.forEach((track) => track.cancel())
    origin.style.removeProperty('top')
    for (const scene of [origin, target]) {
      scene.style.removeProperty('z-index')
      scene.style.removeProperty('transform-origin')
    }
    delete root.dataset.travel
    window.dispatchEvent(new Event('cabin-arrival'))
  }
}

export const openLaptop = () => travel('research', 'journey', 'zoom', '.laptop-screen')
export const closeLaptop = () => travel('journey', 'research', 'back', '.laptop-screen')
export const viewWallItem = (id: WallDetail) =>
  travel('wall', id, 'zoom', '.exhibit-' + id + ' .artwork')
export const returnToWall = (id: WallDetail) =>
  travel(id, 'wall', 'back', '.exhibit-' + id + ' .artwork')
