import { useEffect, useRef, useState } from 'react'
import { Menu, Moon, Sun, Volume2, VolumeX, X } from 'lucide-react'
import { nav, profile, type Lang } from '../data/profile'
import { controls } from '../data/controls'
import { makeLake } from '../audio'

export function Brand() {
  return (
    <a href="#home" className="brand">
      <svg
        viewBox="0 0 52 30"
        fill="none"
        aria-hidden="true"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <path d="M1 24 15 8l5 6L28 3l8 11 3-3 12 13M11 25l9-11 6 8m-10-4 5-1 2-3m2-7 3 4 2-2 4 7m-3 5 5-7 7 10M8 27h17m3 0h9" />
      </svg>
      {profile.brand}
    </a>
  )
}

type Props = {
  position: string
  lang: Lang
  toggleLang: () => void
  light: boolean
  toggleTheme: () => void
  audio: ReturnType<typeof useLake>
}

export function useLake() {
  const [sound, setSound] = useState(false)
  const lake = useRef<ReturnType<typeof makeLake> | null>(null)
  useEffect(() => () => lake.current?.close(), [])
  async function toggleSound() {
    try {
      lake.current ??= makeLake()
      setSound(!sound)
      await lake.current.set(!sound)
    } catch {
      setSound(false)
    }
  }
  return { sound, toggleSound }
}
export function Header({ position, lang, toggleLang, light, toggleTheme, audio }: Props) {
  const [open, setOpen] = useState(false)
  const active =
    position === 'pillars'
      ? 'research'
      : position === 'wall'
        ? 'gallery'
        : position === 'library'
          ? 'works'
          : position
  const [scrolled, setScrolled] = useState(false)
  const { sound, toggleSound } = audio
  const menu = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    function track() {
      setScrolled(window.scrollY > 48)
    }
    function dismiss(e: KeyboardEvent) {
      if (e.key === 'Escape' && open) {
        setOpen(false)
        menu.current?.focus()
      }
    }
    function outside(e: PointerEvent) {
      if (open && !(e.target as Element).closest('header')) setOpen(false)
    }
    if (open) document.addEventListener('pointerdown', outside)
    track()
    window.addEventListener('scroll', track, { passive: true })
    window.addEventListener('resize', track)
    window.addEventListener('keydown', dismiss)
    return () => {
      document.removeEventListener('pointerdown', outside)
      window.removeEventListener('scroll', track)
      window.removeEventListener('resize', track)
      window.removeEventListener('keydown', dismiss)
    }
  }, [open, lang])
  return (
    <header
      className={(scrolled ? 'down ' : '') + (open ? 'open' : '')}
      onClick={(e) => {
        if ((e.target as Element).closest('a')) setOpen(false)
      }}
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false)
      }}
    >
      <Brand />
      <nav
        onBlur={(e) => {
          if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false)
        }}
        id="nav"
        aria-label={controls.menu[lang]}
      >
        {nav.map((n) => (
          <a href={'#' + n.id} key={n.id} aria-current={active === n.id ? 'location' : undefined}>
            {n.label[lang]}
          </a>
        ))}
      </nav>
      <div className="tools">
        <button className="lang" aria-label={controls.language[lang]} onClick={toggleLang}>
          <span className={lang === 'zh' ? 'selected' : ''}>{controls.languages.zh}</span>
          <i>/</i>
          <span className={lang === 'en' ? 'selected' : ''}>{controls.languages.en}</span>
        </button>
        <button aria-label={controls.sound[lang]} aria-pressed={sound} onClick={toggleSound}>
          {sound ? <Volume2 /> : <VolumeX />}
        </button>
        <button aria-label={controls[light ? 'dark' : 'light'][lang]} onClick={toggleTheme}>
          {light ? <Moon /> : <Sun />}
        </button>
        <button
          className="menu"
          ref={menu}
          aria-label={controls.menu[lang]}
          aria-expanded={open}
          aria-controls="nav"
          onClick={() => setOpen(!open)}
          onKeyDown={(e) => {
            if (open && e.key === 'Tab' && !e.shiftKey) {
              e.preventDefault()
              document.querySelector<HTMLAnchorElement>('nav a')?.focus()
            }
          }}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  )
}
