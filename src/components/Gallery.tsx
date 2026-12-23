import {
  type CSSProperties,
  useLayoutEffect,
  useImperativeHandle,
  type Ref,
  useMemo,
  useRef,
  useState,
} from 'react'
import { ArrowUp } from 'lucide-react'
import { createPortal } from 'react-dom'
import { ExhibitionRail, JustifiedRows } from './GalleryRows'
import { galleryCategories, viewerLabels, type GalleryCategory } from '../data/gallery'
import { gallery, type Lang, type T as Label } from '../data/profile'
import images from '../data/photos.json'
import { viewerMotion } from './viewerMotion'
import './gallery.css'

export type Photo = {
  id: string
  src: string
  thumb: string
  width: number
  height: number
  featured?: boolean
  title: Label
  location: Label
  date: string
  caption: Label
  category: string
}

const photos: Photo[] = images as Photo[]

function description(photo: Photo, lang: Lang) {
  const local = (label: Label) => label[lang] || label.zh || label.en
  const where = [local(photo.location), photo.date ? photo.date.slice(0, 4) : '']
    .filter(Boolean)
    .join(' · ')
  const title = local(photo.title)
  const caption = local(photo.caption)
  return { where, title, caption, alt: [title, where].filter(Boolean).join(' · ') || caption }
}

export type GalleryHandle = {
  showAlbum: () => void
  enlargePrint: (id: string, element: HTMLElement) => void
}

export default function Gallery({
  lang,
  ref,
  onFrame,
}: {
  lang: Lang
  ref?: Ref<GalleryHandle>
  onFrame: (id: string) => void
}) {
  const lastPrint = useRef<string | undefined>(undefined)
  const [edition, setEdition] = useState(0)
  const [category, setCategory] = useState<GalleryCategory>('featured')
  const [index, setIndex] = useState<number | null>(null)
  const source = useRef<{ element: HTMLElement; index: number } | null>(null)
  const viewer = useRef<HTMLDialogElement>(null)
  const stripRef = useRef<HTMLDivElement>(null)
  const start = useRef<{ x: number; y: number } | null>(null)
  const open = index !== null

  useImperativeHandle(
    ref,
    () => ({
      showAlbum() {
        setCategory('featured')
      },
      enlargePrint(id, element) {
        const featured = photos.filter((p) => p.featured)
        const index = featured.findIndex((p) => p.id === id)
        const position = index >= 0 ? index : photos.findIndex((p) => p.id === id)
        if (position < 0) return
        source.current = { element, index: position }
        setCategory(index >= 0 ? 'featured' : 'all')
        setIndex(position)
      },
    }),
    [],
  )

  const filtered = useMemo(() => {
    if (category === 'featured') {
      const f = photos.filter((p) => p.featured)
      return f.length ? f : photos.slice(0, 12)
    }
    if (category === 'all') return photos
    return photos.filter((p) => p.category === category)
  }, [category])

  const counts = useMemo(() => {
    const map: Record<GalleryCategory, number> = {
      featured: photos.filter((p) => p.featured).length,
      all: photos.length,
      alpine: 0,
      aerial: 0,
      japan: 0,
      moments: 0,
    }
    for (const p of photos) {
      if (p.category in map) {
        map[p.category as GalleryCategory] += 1
      }
    }
    return map
  }, [])

  useLayoutEffect(() => {
    if (!open || !viewer.current) return
    const dialog = viewer.current
    const root = document.documentElement
    const previous = root.style.overflow
    const opener = source.current?.element ?? document.activeElement
    root.style.overflow = 'hidden'
    if (dialog.showModal) dialog.showModal()
    else {
      dialog.setAttribute('open', '')
      dialog.querySelector('button')?.focus()
    }
    viewerMotion(dialog, source.current?.element ?? null)
    return () => {
      root.style.overflow = previous
      dialog.close?.()
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true })
    }
  }, [open])

  // Center the highlighted thumbnail before the new photograph is painted.
  useLayoutEffect(() => {
    const strip = stripRef.current
    if (index === null || !strip) return
    const button = strip.children[index] as HTMLElement
    const align = () => {
      strip.scrollLeft = button.offsetLeft + (button.offsetWidth - strip.clientWidth) / 2
    }
    align()
    const size = new ResizeObserver(align)
    size.observe(strip)
    return () => size.disconnect()
  }, [index])
  if (!photos.length) {
    return <p className="gallery-status">{gallery.empty[lang]}</p>
  }

  const photo = index === null ? null : filtered[index]
  const details = photo && description(photo, lang)
  const move = (delta: number) => {
    if (viewer.current?.dataset.closing) return
    setIndex((current) =>
      current === null ? null : (current + delta + filtered.length) % filtered.length,
    )
  }
  function close() {
    const dialog = viewer.current
    if (!dialog || dialog.dataset.closing) return
    const frame = dialog.querySelector('.viewer-mat')!
    const opening = frame.getAnimations().find((track) => track.playState === 'running')
    if (photo && category === 'featured') {
      onFrame(photo.id)
      if (photo.featured && lastPrint.current !== photo.id) {
        lastPrint.current = photo.id
        setEdition((n) => n + 1)
      }
    }
    // A second tap partway through the zoom should retract the current
    // image without snapping it to full size first.
    if (opening) opening.reverse()
    const closing =
      opening ??
      viewerMotion(
        dialog,
        source.current?.index === index ? (source.current?.element ?? null) : null,
        true,
      )
    if (!closing) return setIndex(null)
    dialog.dataset.closing = 'true'
    const finish = () => setIndex(null)
    closing.finished.then(finish, finish)
  }

  const featured = category === 'featured'
  const viewProps = {
    photos: filtered,
    lang,
    onOpen: (index: number, element: HTMLElement) => {
      source.current = { element, index }
      setIndex(index)
    },
  }

  return (
    <div className="gallery-shell">
      <div className="gallery-choices">
        <div className="gallery-toolbar" role="tablist" aria-label={viewerLabels.viewer[lang]}>
          {galleryCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={category === cat.id}
              className={category === cat.id ? 'filter-chip is-active' : 'filter-chip'}
              onClick={() => {
                setIndex(null)
                setCategory(cat.id)
              }}
            >
              <span>{cat.label[lang]}</span>
              <small>{counts[cat.id]}</small>
            </button>
          ))}
        </div>
      </div>
      {featured ? (
        <ExhibitionRail
          {...viewProps}
          key={edition}
          startId={lastPrint.current}
          onCurrent={(id) => {
            lastPrint.current = id
          }}
        />
      ) : (
        <>
          <JustifiedRows {...viewProps} />
          <button
            type="button"
            className="gallery-return"
            aria-label={viewerLabels.backFeatured[lang]}
            onClick={() => {
              setCategory('featured')

              document.getElementById('gallery')?.scrollIntoView()
            }}
          >
            <ArrowUp size={18} />
          </button>
        </>
      )}

      {photo &&
        details &&
        createPortal(
          <dialog
            ref={viewer}
            className="gallery-viewer"
            aria-label={viewerLabels.viewer[lang]}
            onCancel={(event) => {
              event.preventDefault()
              close()
            }}
            onClick={(event) => {
              if (event.target === event.currentTarget) close()
            }}
            onKeyDown={(event) => {
              if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') event.preventDefault()
              if (event.key === 'ArrowRight') move(1)
              if (event.key === 'ArrowLeft') move(-1)
              if (event.key === 'Escape') {
                event.preventDefault()
                close()
              }
            }}
            onTouchStart={(event) => {
              if (stripRef.current?.contains(event.target as Node)) {
                start.current = null
                return
              }
              const point = event.touches[0]
              start.current =
                event.touches.length === 1 ? { x: point.clientX, y: point.clientY } : null
            }}
            onTouchEnd={(event) => {
              if (!start.current) return
              const dx = event.changedTouches[0].clientX - start.current.x
              const dy = event.changedTouches[0].clientY - start.current.y
              start.current = null
              if (Math.abs(dx) > Math.max(44, Math.abs(dy) * 1.5)) move(dx < 0 ? 1 : -1)
            }}
          >
            <div className="viewer-topbar">
              <span className="viewer-counter">
                {String((index ?? 0) + 1).padStart(2, '0')} /{' '}
                {String(filtered.length).padStart(2, '0')}
              </span>
              <span className="viewer-title-inline">
                {details.title}
                {details.where ? ` · ${details.where}` : ''}
              </span>
              <button
                type="button"
                aria-label={viewerLabels.close[lang]}
                className="gallery-close"
                onClick={close}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M5 5l14 14M5 19 19 5" />
                </svg>
              </button>
            </div>

            <figure aria-live="polite" aria-atomic="true">
              <div
                key={photo.id}
                data-photo={photo.id}
                className="viewer-mat"
                style={{ '--ratio': photo.width / photo.height } as CSSProperties}
              >
                <img src={photo.thumb} alt="" draggable={false} />
                <img
                  src={photo.src}
                  alt={details.alt}
                  draggable={false}
                  decoding="async"
                  onLoad={(e) => {
                    e.currentTarget.dataset.ready = 'true'
                  }}
                />
              </div>
            </figure>

            {filtered.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label={viewerLabels.previous[lang]}
                  className="gallery-prev"
                  onClick={() => move(-1)}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M15 4l-8 8 8 8" />
                  </svg>
                </button>
                <button
                  type="button"
                  aria-label={viewerLabels.next[lang]}
                  className="gallery-next"
                  onClick={() => move(1)}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M9 4l8 8-8 8" />
                  </svg>
                </button>

                <div
                  className="viewer-filmstrip"
                  ref={stripRef}
                  aria-label={viewerLabels.reel[lang]}
                >
                  {filtered.map((item, i) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-current={i === index ? 'true' : undefined}
                      data-photo={item.id}
                      className={i === index ? 'film-thumb is-active' : 'film-thumb'}
                      onClick={() => setIndex(i)}
                      aria-label={description(item, lang).title || String(i + 1)}
                    >
                      <img src={item.thumb} alt="" loading="lazy" />
                    </button>
                  ))}
                </div>
              </>
            )}
          </dialog>,
          document.body,
        )}
    </div>
  )
}
