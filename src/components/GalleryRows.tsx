import { Tour } from './tourMode'
import { useContext, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { viewerLabels } from '../data/gallery'
import type { Lang } from '../data/profile'
import type { Photo } from './Gallery'
import './galleryRows.css'

type Props = {
  photos: Photo[]
  lang: Lang
  onOpen: (index: number, source: HTMLElement) => void
}

const aspect = (photo: Photo) => photo.width / photo.height

function renderPhoto(props: Props, index: number, style: CSSProperties) {
  const { photos, lang, onOpen } = props
  const photo = photos[index]
  const title = photo.title[lang] || photo.title.zh || photo.title.en
  const place = photo.location[lang] || photo.location.zh || photo.location.en
  const caption = [title, place, photo.date?.slice(0, 4)].filter(Boolean).join(' · ')
  return (
    <button
      key={photo.id}
      type="button"
      className="gallery-print"
      style={style}
      aria-haspopup="dialog"
      aria-label={`${viewerLabels.open[lang]} ${title || index + 1}`}
      onClick={(event) => onOpen(index, event.currentTarget)}
    >
      <img
        src={photo.thumb}
        width={photo.width}
        height={photo.height}
        alt={title}
        loading="lazy"
        decoding="async"
        draggable={false}
      />
      {caption && <span>{caption}</span>}
    </button>
  )
}

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

type RailProps = Props & { startId?: string; onCurrent: (id: string) => void }
export function ExhibitionRail({ photos, lang, onOpen, startId, onCurrent }: RailProps) {
  const { mode } = useContext(Tour)
  const track = useRef<HTMLDivElement>(null)
  const go = useRef<(step: number) => void>(() => {})
  const select = useRef<(id: string) => void>(onCurrent)
  const remember = useRef(startId)
  const [edges, setEdges] = useState({ start: true, end: false })
  useLayoutEffect(() => {
    select.current = onCurrent
  })
  useLayoutEffect(() => {
    const rail = track.current!
    const frames = Array.from(rail.children) as HTMLElement[]
    if (!frames.length) return
    let points: number[] = [],
      max = 0,
      current = -1,
      goal = 0,
      raf = 0,
      paint = 0
    let drag: { x: number; time: number; speed: number } | null = null
    let dragged = false
    const nearest = (x: number) =>
      points.reduce(
        (result, p, i) => (Math.abs(p - x) < Math.abs(points[result] - x) ? i : result),
        0,
      )
    function update() {
      paint = 0
      const x = rail.scrollLeft
      const half = rail.clientWidth / 2
      const at = nearest(x)
      for (const [i, frame] of frames.entries()) {
        const d = Math.min(1, Math.max(-1, (points[i] - x) / (half * 1.22)))
        frame.style.setProperty('--depth', Math.abs(d).toFixed(3))
        frame.style.setProperty('--tilt', (d * -7).toFixed(2) + 'deg')
        frame.toggleAttribute('data-current', i === at)
      }
      rail.parentElement!.style.setProperty('--progress', String(max ? x / max : 0))
      if (at !== current) {
        current = at
        remember.current = photos[at].id
        select.current(photos[at].id)
      }
      const start = x <= 1,
        end = x >= max - 1
      setEdges((old) => (old.start === start && old.end === end ? old : { start, end }))
    }
    function scroll() {
      if (!paint) paint = requestAnimationFrame(update)
    }
    function stop() {
      cancelAnimationFrame(raf)
      raf = 0
    }
    function measure() {
      stop()
      const half = rail.clientWidth / 2
      const first = frames[0],
        last = frames[frames.length - 1]
      first.style.marginLeft = Math.max(0, half - first.offsetWidth / 2) + 'px'
      last.style.marginRight = Math.max(0, half - last.offsetWidth / 2) + 'px'
      max = rail.scrollWidth - rail.clientWidth
      points = frames.map((el) => el.offsetLeft + el.offsetWidth / 2 - half)
      points[0] = 0
      points[points.length - 1] = max
      const i = Math.max(
        0,
        photos.findIndex((p) => p.id === remember.current),
      )
      rail.scrollLeft = goal = points[i]
      update()
    }
    function glide(x: number) {
      goal = Math.min(max, Math.max(0, x))
      if (reduced()) {
        rail.scrollLeft = goal
        return
      }
      if (raf) return
      let time = performance.now(),
        position = rail.scrollLeft
      function run(now: number) {
        const dt = Math.max(1, Math.min(50, now - time))
        time = now
        position += (goal - position) * (1 - Math.exp(-dt / 123))
        if (Math.abs(position - goal) < 0.48) {
          rail.scrollLeft = goal
          raf = 0
          return
        }
        rail.scrollLeft = position
        raf = requestAnimationFrame(run)
      }
      raf = requestAnimationFrame(run)
    }
    function wheel(e: WheelEvent) {
      if (e.ctrlKey || e.metaKey) return
      const horizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY)
      const delta =
        (horizontal ? e.deltaX : e.deltaY) *
        (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? rail.clientWidth : 1)
      if (
        !delta ||
        (delta < 0 && rail.scrollLeft <= 0 && !raf) ||
        (delta > 0 && rail.scrollLeft >= max - 1 && !raf)
      )
        return
      e.preventDefault()
      glide((raf ? goal : rail.scrollLeft) + delta * (horizontal ? 1 : 1.32))
    }
    go.current = (step) => {
      const at = nearest(raf ? goal : rail.scrollLeft)
      glide(points[Math.max(0, Math.min(points.length - 1, at + step))])
    }
    function keys(e: KeyboardEvent) {
      if (
        !['ArrowLeft', 'ArrowRight'].includes(e.key) ||
        e.defaultPrevented ||
        e.metaKey ||
        e.altKey ||
        e.ctrlKey ||
        document.querySelector('dialog[open],header.open')
      )
        return
      const rect = rail.getBoundingClientRect()
      if (rect.top > innerHeight * 0.79 || rect.bottom < innerHeight * 0.24) return
      e.preventDefault()
      const step = e.key === 'ArrowRight' ? 1 : -1
      const at = frames.indexOf(document.activeElement as HTMLElement)
      if (at >= 0 && frames[at + step]) {
        frames[at + step].focus({ preventScroll: true })
        glide(points[at + step])
      } else go.current(step)
    }
    function down(e: PointerEvent) {
      stop()
      dragged = false
      if (e.pointerType === 'mouse' && e.button === 0)
        drag = { x: e.clientX, time: e.timeStamp, speed: 0 }
    }
    function move(e: PointerEvent) {
      if (!drag || !(e.buttons & 1)) return
      const dx = drag.x - e.clientX
      if (!dragged && Math.abs(dx) < 5) return
      if (!dragged) {
        rail.setPointerCapture(e.pointerId)
        rail.classList.add('is-dragging')
        dragged = true
      }
      rail.scrollLeft += dx
      drag = {
        x: e.clientX,
        time: e.timeStamp,
        speed: (0.55 * dx) / Math.max(8, e.timeStamp - drag.time) + 0.45 * drag.speed,
      }
    }
    function up(e: PointerEvent) {
      if (drag && dragged && e.type === 'pointerup' && e.timeStamp - drag.time < 95 && !reduced()) {
        glide(rail.scrollLeft + Math.max(-420, Math.min(420, drag.speed * 172)))
      }
      drag = null
      rail.classList.remove('is-dragging')
    }
    function click(e: MouseEvent) {
      // A mouse release after a drag dispatches a synthetic click. Swallow it
      // without cancelling the momentum started by pointerup.
      if (dragged && e.detail) {
        e.stopPropagation()
        e.preventDefault()
      } else stop()
      dragged = false
    }
    function focus(e: FocusEvent) {
      const index = frames.indexOf(e.target as HTMLElement)
      if (index >= 0 && frames[index].matches(':focus-visible')) glide(points[index])
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(rail)
    rail.addEventListener('scroll', scroll, { passive: true })
    rail.addEventListener('wheel', wheel, { passive: false })
    rail.addEventListener('pointerdown', down)
    rail.addEventListener('pointermove', move)
    rail.addEventListener('pointerup', up)
    window.addEventListener('pointerup', up)
    rail.addEventListener('pointercancel', up)
    rail.addEventListener('click', click, true)
    rail.addEventListener('focusin', focus)
    window.addEventListener('keydown', keys)
    return () => {
      stop()
      cancelAnimationFrame(paint)
      observer.disconnect()
      rail.removeEventListener('scroll', scroll)
      rail.removeEventListener('wheel', wheel)
      rail.removeEventListener('pointerdown', down)
      rail.removeEventListener('pointermove', move)
      rail.removeEventListener('pointerup', up)
      window.removeEventListener('pointerup', up)
      rail.removeEventListener('pointercancel', up)
      rail.removeEventListener('click', click, true)
      rail.removeEventListener('focusin', focus)
      window.removeEventListener('keydown', keys)
    }
  }, [photos])
  return (
    <div className="exhibition">
      <div className="film-track" ref={track}>
        {photos.map((photo, index) => {
          const title = photo.title[lang] || photo.title.zh || photo.title.en
          return (
            <button
              key={photo.id}
              type="button"
              className="rail-frame"
              style={{ '--ratio': aspect(photo) } as CSSProperties}
              data-photo={photo.id}
              aria-label={viewerLabels.open[lang] + ' ' + title}
              aria-haspopup="dialog"
              onClick={(e) => onOpen(index, e.currentTarget)}
            >
              <span className="museum-glass">
                <img
                  className="exhibition-print"
                  alt={title}
                  src={mode === 'still' ? photo.thumb : photo.src}
                  width={photo.width}
                  height={photo.height}
                  loading="lazy"
                  draggable={false}
                  decoding="async"
                />
              </span>
              <span className="print-title">{title}</span>
            </button>
          )
        })}
      </div>
      <div className="rail-line" aria-hidden="true" />
      <button
        type="button"
        className="film-arrow film-back"
        disabled={edges.start}
        aria-label={viewerLabels.previous[lang]}
        onClick={() => go.current(-1)}
      >
        <ChevronLeft />
      </button>
      <button
        type="button"
        className="film-arrow film-forward"
        disabled={edges.end}
        aria-label={viewerLabels.next[lang]}
        onClick={() => go.current(1)}
      >
        <ChevronRight />
      </button>
    </div>
  )
}
// Choose breaks globally so a run of portrait photos doesn't leave a lone, oversized frame.
function arrange(photos: Photo[], width: number, gap: number) {
  const mobile = width <= 580
  const target = mobile ? Math.min(218, width * 0.5) : 280
  const n = photos.length
  const cost = new Array<number>(n + 1).fill(Infinity)
  const rows: { end: number; height: number; width: number }[] = []
  cost[n] = 0
  for (let i = n - 1; i >= 0; i--) {
    let ratios = 0
    for (let j = i; j < n && (!mobile || j < i + 2); j++) {
      ratios += aspect(photos[j])
      const gutters = gap * (j - i)
      const fit = (width - gutters) / ratios
      const height = j === n - 1 ? Math.min(fit, target) : fit
      const score = (height - target) ** 2 + cost[j + 1]
      if (score < cost[i]) {
        cost[i] = score
        rows[i] = { end: j + 1, height, width: height * ratios + gutters }
      }
      if (fit < target * 0.55) break
    }
  }
  return rows
}

export function JustifiedRows(props: Props) {
  const album = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(1200)

  useLayoutEffect(() => {
    const node = album.current!
    const measure = () => setWidth(parseFloat(getComputedStyle(node).width))
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const gap = width <= 580 ? 5 : 10
  const layout = arrange(props.photos, width, gap)
  const lines = []
  for (let i = 0; i < props.photos.length; i = layout[i].end) {
    const row = layout[i]
    lines.push(
      <div
        key={i}
        className="justified-row"
        style={{ gap, height: row.height, maxWidth: row.width }}
      >
        {props.photos
          .slice(i, row.end)
          .map((photo, j) => renderPhoto(props, i + j, { flex: `${aspect(photo) * 100} 1 0px` }))}
      </div>,
    )
  }
  return (
    <div ref={album} className="justified-album" style={{ gap }}>
      {lines}
    </div>
  )
}
