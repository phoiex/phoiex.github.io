import { useEffect, useRef, useState } from 'react'
import {
  MountainSnow,
  Sailboat,
  Layers2,
  ChevronLeft,
  ChevronRight,
  Images,
  Laptop,
  Flame,
  LibraryBig,
  UserRound,
  Camera,
  Disc3,
} from 'lucide-react'
import Scene from '../components/Scene'
import CabinInterior from '../components/CabinInterior'
import DeskClick from '../components/DeskClick'
import {
  changeRoomLayout,
  enterCabin,
  openBook,
  openLaptop,
  viewWallItem,
} from '../components/cabinTour'
import { controls, views } from '../data/controls'
import { headings, type Lang } from '../data/profile'
import type { View } from './camera'
import { prints } from './interiorPlan'
import type { useLake } from '../components/Header'
import './alpine.css'
import './room.css'

type Props = {
  lang: Lang
  light: boolean
  room?: boolean
  audio?: ReturnType<typeof useLake>
  onPrint?: (id: string, el: HTMLElement) => void
  onAlbum?: () => void
}
const directions = [
  ['wall', Images, controls.album],
  ['research', Laptop, controls.desk],
  ['hearth', Flame, controls.hearth],
  ['library', LibraryBig, controls.library],
] as const
const lenses = [MountainSnow, Sailboat, Layers2]

export default function Alpine({ lang, light, room = false, audio, onPrint, onAlbum }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [classic, setClassic] = useState(false)
  const [ready, setReady] = useState(false)
  const [view, setView] = useState<View>(0)

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () =>
      setClassic(
        motion.matches ||
          new URLSearchParams(location.search).has('classic') ||
          (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency < 4),
      )
    sync()
    motion.addEventListener('change', sync)
    return () => motion.removeEventListener('change', sync)
  }, [])
  useEffect(() => {
    const host = ref.current
    if (!host || classic) return
    if (room) changeRoomLayout(true)
    const ctrl = new AbortController()
    const failed = () => {
      if (!ctrl.signal.aborted) setClassic(true)
    }
    const observer = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        observer.disconnect()
        import('./stage')
          .then(({ mount }) => {
            if (!ctrl.signal.aborted)
              return mount({
                host,
                room,
                signal: ctrl.signal,
                onReady: () => setReady(true),
                onView: setView,
                onEnter: enterCabin,
                onError: failed,
              })
          })
          .catch(failed)
      },
      { rootMargin: room ? '25% 0px' : '0px' },
    )
    observer.observe(host)
    return () => {
      if (room) changeRoomLayout(false)
      ctrl.abort()
      observer.disconnect()
      setReady(false)
      setView(0)
    }
  }, [classic, room])
  if (classic)
    return room ? (
      <CabinInterior light={light} lang={lang} />
    ) : (
      <Scene light={light} onEnter={enterCabin} enterLabel={controls.enter[lang]} />
    )
  return (
    <div
      ref={ref}
      className={(room ? 'cabin-interior' : 'scene') + ' alpine' + (ready ? ' webgl-ready' : '')}
      data-playing={audio?.sound}
      data-lang={lang}
      data-day={light}
      data-view={view}
    >
      {['night', 'morning'].map((state, i) => (
        <picture key={state} className="scene-fallback">
          {!room && (
            <source
              media="(max-aspect-ratio: 11/10)"
              srcSet={'/scenes/alpine-' + state + '-phone.webp'}
            />
          )}
          <img
            alt=""
            src={'/scenes/' + (room ? 'interior' : 'alpine') + '-' + state + '.webp'}
            loading={room ? 'lazy' : 'eager'}
            fetchPriority={i === Number(light) && !room ? 'high' : 'low'}
          />
        </picture>
      ))}
      <canvas className="model-view" aria-hidden="true" />
      {room ? (
        <>
          <button
            data-anchor="laptop"
            type="button"
            className="desk-object laptop-hotspot"
            aria-label={controls.laptop[lang]}
            aria-controls="journey"
            onClick={openLaptop}
          >
            <span className="laptop-screen" aria-hidden="true" />
            <DeskClick />
          </button>
          <button
            type="button"
            className="desk-object notebook-hotspot"
            data-anchor="notebook"
            aria-label={controls.notebook[lang]}
            aria-controls="pillars"
            onClick={openBook}
          >
            <DeskClick />
          </button>
          <div className="interior-veil" aria-hidden="true" />
          {prints.map((p) => (
            <button
              key={p.id}
              data-anchor={p.id}
              className="mounted-art"
              type="button"
              aria-label={p.title[lang]}
              onClick={(e) => onPrint?.(p.id, e.currentTarget)}
            />
          ))}
          <a
            className="mounted-art object-handle"
            data-anchor="album"
            draggable={false}
            aria-label={controls.album[lang]}
            href="#gallery"
            onClick={onAlbum}
          >
            <Camera />
          </a>
          {(['works', 'publications'] as const).map((id) => (
            <button
              key={id}
              className="mounted-art"
              data-anchor={id}
              onClick={() => viewWallItem(id)}
              type="button"
              aria-label={headings[id][lang]}
              aria-controls={id}
            />
          ))}
          <button
            className="mounted-art object-handle"
            data-anchor="record"
            type="button"
            onClick={audio?.toggleSound}
            aria-label={controls.sound[lang]}
            aria-pressed={audio?.sound}
          >
            <Disc3 />
          </button>
          <a
            className="mounted-art"
            data-anchor="exit"
            draggable={false}
            href="#home"
            aria-label={controls.outside[lang]}
          />
          <div className="compass" data-control>
            <button data-turn="1" type="button" aria-label={controls.left[lang]}>
              <ChevronLeft />
            </button>
            <button data-turn="-1" type="button" aria-label={controls.right[lang]}>
              <ChevronRight />
            </button>
            <div className="bearings">
              {directions.map(([id, Icon, label]) => (
                <button key={id} type="button" data-stop={id} aria-label={label[lang]}>
                  <Icon />
                </button>
              ))}
              <button type="button" aria-label={headings.about[lang]} data-bio>
                <UserRound />
              </button>
            </div>
          </div>
        </>
      ) : (
        <>
          <button className="skiff-entry" type="button" tabIndex={-1} aria-label={views[1][lang]} />
          <button
            className="cabin-entry"
            type="button"
            aria-label={controls.enter[lang]}
            aria-controls="research"
            onClick={ready ? undefined : enterCabin}
          />
          <div className="optics">
            {lenses.map((Icon, i) => (
              <button
                type="button"
                key={i}
                aria-pressed={view === i}
                aria-label={views[i][lang]}
                disabled={!ready}
              >
                <Icon size={19} strokeWidth={1.55} aria-hidden="true" />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
