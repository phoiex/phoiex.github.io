import RoomImage from './RoomImage'
import { useLayoutEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { headings, type Lang } from '../data/profile'
import { research } from '../data/research'
import { bookLabels } from '../data/book'
import { viewerLabels } from '../data/gallery'
import ResearchVisual from './ResearchVisuals'
import { closeBook } from './cabinTour'
import { bookMotion } from './bookMotion'
import './studyBook.css'

const kinds = ['affective', 'long-context', 'audio'] as const
type Props = {
  open: boolean
  lang: Lang
  light: boolean
  active: number
  select: (index: number) => void
}

export default function StudyBook({ open, lang, light, active, select }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const motion = useRef<Animation[]>([])
  const [ready, setReady] = useState(false)
  const [right, setRight] = useState(false)
  const start = useRef<{ x: number; y: number } | null>(null)

  function dismiss() {
    const d = dialog.current!
    if (d.dataset.phase === 'closing') return
    function finish() {
      if (d.close) d.close()
      else d.removeAttribute('open')
      closeBook()
    }
    const opening = d.dataset.phase === 'opening'
    if (opening) {
      // A quick Escape retraces the lift from its exact position.
      for (const track of motion.current) track.reverse()
    } else {
      motion.current = bookMotion(d, true)
    }
    d.dataset.phase = 'closing'
    if (!motion.current.length) return finish()
    motion.current[0].finished.then(finish, () => {})
  }

  useLayoutEffect(() => {
    const d = dialog.current!
    if (!open) return
    const root = document.documentElement
    const previous = root.style.overflow
    root.style.overflow = 'hidden'
    d.dataset.phase = 'opening'

    setRight(active !== 0)
    if (d.showModal) d.showModal()
    else d.setAttribute('open', '')
    d.querySelectorAll('.leaf-scroll').forEach((el) => (el.scrollTop = 0))
    d.querySelector<HTMLElement>('.book-close')?.focus({ preventScroll: true })
    setReady(true)
    // Mount each live diagram at its final paper dimensions before lifting the book.
    const launch = requestAnimationFrame(() => {
      if (d.dataset.phase !== 'opening') return
      motion.current = bookMotion(d, false)
      function rest() {
        if (d.dataset.phase !== 'opening') return
        d.dataset.phase = 'reading'
        motion.current.forEach((a) => a.cancel())
        motion.current = []
      }
      if (!motion.current.length) rest()
      else motion.current[0].finished.then(rest, () => {})
    })
    return () => {
      cancelAnimationFrame(launch)
      motion.current.forEach((a) => a.cancel())
      motion.current = []
      root.style.overflow = previous
      if (d.close) d.close()
      else d.removeAttribute('open')
      setReady(false)
    }
  }, [open])
  function passage(index: number) {
    const item = research[index]
    return (
      <article
        tabIndex={0}
        className={'manuscript-entry' + (active === index ? ' is-active' : '')}
        onFocus={() => select(index)}
        onClick={() => select(index)}
        onMouseEnter={() => select(index)}
      >
        <div className="entry-heading">
          <span>{item.id}</span>
          <h3>{item.title[lang]}</h3>
        </div>
        {ready ? (
          <ResearchVisual
            key={String(light)}
            kind={kinds[index]}
            light={light}
            active={active === index}
          />
        ) : (
          <div className="research-visual" />
        )}
        <p>{item.description[lang]}</p>
      </article>
    )
  }
  return (
    <dialog
      ref={dialog}
      id="pillars"
      className="study-book"
      aria-label={headings.research[lang]}
      onCancel={(e) => {
        e.preventDefault()
        dismiss()
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault()
          dismiss()
        }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault()
          setRight(e.key === 'ArrowRight')
        }
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) dismiss()
      }}
    >
      <div className="book-shroud" aria-hidden="true" />
      <div
        className="book-volume"
        data-right={right}
        onTouchStart={(e) => {
          const p = e.touches[0]
          start.current = e.touches.length === 1 ? { x: p.clientX, y: p.clientY } : null
        }}
        onTouchEnd={(e) => {
          if (!start.current) return
          const p = e.changedTouches[0]
          const dx = p.clientX - start.current.x
          if (Math.abs(dx) > Math.max(38, Math.abs(p.clientY - start.current.y) * 1.4))
            setRight(dx < 0)
          start.current = null
        }}
      >
        <div className="book-binding">
          <div className="book-stock left" />
          <div className="book-stock right" />
          <div className="book-front" aria-hidden="true">
            <div className="cover-frame">
              <span className="cover-ornament" />
              <RoomImage className="book-plate" src="/prints/alpine-plate.webp" />
              <span className="cover-ornament" />
            </div>
          </div>
          <div className="book-leaf" data-side="left" onFocusCapture={() => setRight(false)}>
            <div className="leaf-scroll">
              <div className="leaf-intro">
                <h2>{headings.research[lang]}</h2>
                <RoomImage className="book-plate" src="/prints/alpine-plate.webp" />
              </div>
              {passage(0)}
            </div>
          </div>
          <div className="book-leaf" data-side="right" onFocusCapture={() => setRight(true)}>
            <div className="leaf-scroll">
              {passage(1)}
              {passage(2)}
            </div>
          </div>
          <div className="book-shade" />
        </div>
      </div>
      <button
        type="button"
        className="book-close"
        aria-label={bookLabels.close[lang]}
        onClick={dismiss}
      >
        <X />
      </button>
      <button
        type="button"
        className="book-edge"
        data-right={right}
        aria-label={viewerLabels[right ? 'previous' : 'next'][lang]}
        onClick={() => setRight(!right)}
      >
        {right ? <ChevronLeft /> : <ChevronRight />}
      </button>
    </dialog>
  )
}
