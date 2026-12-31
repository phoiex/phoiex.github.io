import RoomImage from './RoomImage'
import { controls } from '../data/controls'
import type { Lang } from '../data/profile'
import { openLaptop } from './cabinTour'
import DeskClick from './DeskClick'

// Drawn in the same coordinates as the desk plate, behind the notebook
// and to the left of the mug. The lid and keyboard have different vanishing lines.
export default function DeskLaptop({ lang }: { lang: Lang }) {
  return (
    <button
      type="button"
      className="desk-object laptop-hotspot"
      aria-label={controls.laptop[lang]}
      aria-controls="journey"
      onClick={openLaptop}
    >
      <svg viewBox="0 0 380 255" className="laptop-shell" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="aluminium">
            <stop stopColor="#d4af83" />
            <stop offset=".1" stopColor="#7c7a78" />
            <stop offset=".72" stopColor="#3f434a" />
            <stop offset="1" stopColor="#91949b" />
          </linearGradient>
          <linearGradient id="bezel">
            <stop stopColor="#e1b481" />
            <stop offset=".16" stopColor="#9c9086" />
            <stop offset=".67" stopColor="#49515f" />
            <stop offset="1" stopColor="#979da6" />
          </linearGradient>
          <pattern
            id="keys"
            width="17.6"
            height="4.6"
            patternUnits="userSpaceOnUse"
            patternTransform="matrix(1 .05 -.99 1 0 0)"
          >
            <rect width="15.6" height="3.7" rx="1" fill="#18191d" />
          </pattern>
        </defs>
        <path d="M5 234 57 199 372 218 378 250 115 250Z" fill="#281709" opacity=".65" />
        <path
          d="M36 19 56 204 359 222 372 20 Q372 12 364 12L48 5Q34 5 36 19"
          fill="#151619"
          stroke="url(#bezel)"
          strokeWidth="3"
        />
        <path d="M47 19 362 26 351 208 64 193Z" fill="#121417" />
        <path d="m56 204 302 16-12 30L5 231Z" fill="url(#aluminium)" />
        <path d="m64 208 286 15-8 15L37 222Z" fill="url(#keys)" />
        <path d="m5 231 341 19-7 4-326-18Z" fill="#3d3939" />
        <path d="M5 231 346 250" stroke="url(#bezel)" strokeWidth="2" />
        <path
          d="M152 229 240 234 232 242 138 237Z"
          fill="#b6aa9f"
          fillOpacity=".3"
          stroke="#383435"
          strokeWidth=".9"
        />
      </svg>
      <span className="laptop-screen" aria-hidden="true">
        <RoomImage src="/prints/alpine-plate.webp" />
      </span>
      <DeskClick label={controls.resume[lang]} />
    </button>
  )
}
