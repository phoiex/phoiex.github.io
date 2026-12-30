import RoomImage from './RoomImage'
import { useContext } from 'react'
import { Tour } from './tourMode'
import { ArrowUpRight, ArrowLeft } from 'lucide-react'
import { headings, type Lang } from '../data/profile'
import { controls } from '../data/controls'
import { publications } from '../data/publications'
import images from '../data/photos.json'
import { returnToWall, viewWallItem } from './cabinTour'
import type { Photo } from './Gallery'

export function RoomLight({ scene = 'wall' }: { scene?: 'wall' | 'interior' }) {
  const { light } = useContext(Tour)
  return (
    <div className="room-light" aria-hidden="true">
      <div>
        <RoomImage src={'/scenes/' + scene + (light ? '-morning.webp' : '-night.webp')} />
      </div>
    </div>
  )
}

export function WallTitle({ id, lang }: { id: 'works' | 'publications' | 'gallery'; lang: Lang }) {
  return (
    <div className="wall-title">
      {id === 'gallery' ? (
        <a href="#wall" className="room-action return-wall" aria-label={controls.wall[lang]}>
          <ArrowLeft />
        </a>
      ) : (
        <button
          type="button"
          className="room-action return-wall"
          onClick={() => returnToWall(id)}
          aria-controls="wall"
          aria-label={controls.wall[lang]}
        >
          <ArrowLeft />
        </button>
      )}
      <h2>{headings[id][lang]}</h2>
    </div>
  )
}

// A typeset frontispiece for the first paper, using its real title and venue.
// The line drawing is ornamental and contains no invented data or captions.
function Manuscript() {
  const article = publications[0]
  const [mark, title] = article.title.split(': ')
  return (
    <span className="manuscript" aria-hidden="true">
      <span className="imprint">{article.venue}</span>
      <b>{mark}</b>
      <span className="manuscript-title">{title}</span>
      <svg viewBox="0 0 250 100" fill="none" strokeWidth="1">
        {Array.from({ length: 19 }, (_, i) => (
          <path
            key={i}
            stroke={i < 9 ? '#26545b' : '#9b5228'}
            d={`M0 ${39 + i} C38 ${46 + i * 0.8},40 ${-35 + 7 * i},78 ${38 + i * 1.4} S 110 ${114 - 6 * i},138 ${35 + i * 1.5} S177 ${20 + i * 4},196 ${51 + i * 0.74} S 217 ${52 - i * 1.9},250 ${35 + i * 1.45}`}
          />
        ))}
      </svg>
    </span>
  )
}

type Props = {
  lang: Lang
  photoId: string
  onAlbum: () => void
  onPrint: (id: string, element: HTMLElement) => void
}
export default function CabinWall({ lang, onAlbum, photoId, onPrint }: Props) {
  const photos = images as Photo[]
  const photo = photos.find((p) => p.id === photoId) ?? photos.find((p) => p.featured) ?? photos[0]
  return (
    <section id="wall" className="room-shot wall" tabIndex={-1} aria-label={controls.wall[lang]}>
      <RoomLight />
      <div
        className="exhibits"
        data-reveal
        onPointerMove={(event) => {
          if (event.pointerType !== 'mouse') return
          const frame = event.currentTarget
          const { x, y, width, height } = frame.getBoundingClientRect()
          frame.style.setProperty('--yaw', ((event.clientX - x) / width - 0.5) * -8 + 'deg')
          frame.style.setProperty('--pitch', ((event.clientY - y) / height - 0.5) * 5 + 'deg')
        }}
        onPointerLeave={(event) => {
          event.currentTarget.style.removeProperty('--yaw')
          event.currentTarget.style.removeProperty('--pitch')
        }}
      >
        <button
          className="exhibit exhibit-works"
          aria-controls="works"
          onClick={() => viewWallItem('works')}
          type="button"
        >
          <span className="artwork">
            <RoomImage src="/prints/workstation.webp" />
          </span>
          <span className="plaque">
            {headings.works[lang]}
            <ArrowUpRight />
          </span>
        </button>
        <button
          className="exhibit exhibit-publications"
          aria-controls="publications"
          onClick={() => viewWallItem('publications')}
          type="button"
        >
          <span className="artwork">
            <Manuscript />
          </span>
          <span className="plaque">
            {headings.publications[lang]}
            <ArrowUpRight />
          </span>
        </button>
        <div className="exhibit exhibit-gallery">
          <button
            type="button"
            className="artwork"
            aria-label={photo?.title[lang] || controls.album[lang]}
            onClick={(e) => photo && onPrint(photo.id, e.currentTarget)}
            disabled={!photo}
          >
            <img loading="lazy" src={photo?.thumb ?? '/prints/alpine-plate.webp'} alt="" />
          </button>
          <a className="plaque" href="#gallery" onClick={onAlbum}>
            {headings.gallery[lang]}
            <ArrowUpRight />
          </a>
        </div>
      </div>
    </section>
  )
}
