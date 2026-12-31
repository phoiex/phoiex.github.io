import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { ArrowUp, ArrowUpRight, BookOpen, Mail, Star, X } from 'lucide-react'
import { siGithub } from 'simple-icons'
import { profile, headings, gallery, type Lang, type Link } from './data/profile'
import { controls } from './data/controls'
import { projects, exploring } from './data/projects'
import { publications, paperFilters, type PaperTopic } from './data/publications'
import { journey } from './data/journey'
import { now, plans, nowDate, plansDate } from './data/plans'
import repos from './data/repos.generated.json'
import { Tour, useTourMode } from './components/tourMode'
import Alpine from './alpine/Alpine'
import StudyBook from './components/StudyBook'
import CabinWall, { RoomLight, WallTitle } from './components/CabinWall'
import { openBook, useCabinRoute, closeLaptop } from './components/cabinTour'
import { Header, useLake } from './components/Header'
import Gallery, { type GalleryHandle } from './components/Gallery'

function persist(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {}
}

function handleCardSpotlight(e: MouseEvent<HTMLElement>) {
  const el = e.currentTarget
  const rect = el.getBoundingClientRect()
  el.style.setProperty('--mx', `${e.clientX - rect.left}px`)
  el.style.setProperty('--my', `${e.clientY - rect.top}px`)
}

function Links({ items, hero = false }: { items: Link[]; hero?: boolean }) {
  const icons = [
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d={siGithub.path} />
    </svg>,
    <BookOpen />,
    <Mail />,
  ]
  return (
    <div className="links">
      {items.map(({ href, label }, i) => (
        <a
          key={href}
          href={href}
          target={href.startsWith('https:') ? '_blank' : undefined}
          rel={href.startsWith('https:') ? 'noreferrer' : undefined}
        >
          {hero && icons[i]}
          <span>{label}</span>
          {!hero && href.startsWith('https:') && <ArrowUpRight className="ext-arrow" />}
        </a>
      ))}
    </div>
  )
}

function Works({ lang, onFocusResearch }: { lang: Lang; onFocusResearch: (idx: number) => void }) {
  return (
    <section id="works" className="section room-shot wall-detail" tabIndex={-1}>
      <RoomLight />
      <div className="wrap">
        <div className="section-title" data-reveal>
          <WallTitle id="works" lang={lang} />
          <Links items={[profile.links[0]]} />
        </div>
        <div className="projects">
          {projects.map((p) => {
            const data = repos[p.repo as keyof typeof repos]
            const showStars = data?.stars != null && data.stars > 0
            return (
              <article
                key={p.title}
                className="project-card"
                data-reveal
                onMouseMove={handleCardSpotlight}
              >
                <div className="meta">
                  <span className="tag-pill">{p.tag}</span>
                  <div className="meta-right">
                    {p.repo === 's3-gallery' && (
                      <span className="palette-dots" aria-hidden="true">
                        <i style={{ background: '#274c36' }} />
                        <i style={{ background: '#c6612c' }} />
                        <i style={{ background: '#48588f' }} />
                        <i style={{ background: '#e2a258' }} />
                      </span>
                    )}
                    {data?.language && <span>{data.language}</span>}
                    {showStars && (
                      <span className="star-count">
                        <Star size={13} />
                        {data.stars}
                      </span>
                    )}
                  </div>
                </div>
                <h3>{p.title}</h3>
                <p>
                  {p.description[lang]}
                  {p.note && <span className="project-note">{p.note[lang]}</span>}
                </p>
                <Links items={p.links} />
              </article>
            )
          })}
        </div>

        <div className="exploring-block" data-reveal>
          <div className="exploring-head">
            <h3>{headings.exploring[lang]}</h3>
          </div>
          <div className="exploring-grid">
            {exploring.map((e, i) => (
              <article
                key={e.title.en}
                className="exploring-card"
                onMouseMove={handleCardSpotlight}
                onClick={() => {
                  onFocusResearch(i === 0 ? 1 : 2)
                  openBook()
                }}
              >
                <div className="exploring-top">
                  <span className="live-dot" aria-hidden="true" />
                  <span className="meta">{i === 0 ? '02' : '03'}</span>
                </div>
                <h4>{e.title[lang]}</h4>
                <p>{e.description[lang]}</p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

function Publications({ lang }: { lang: Lang }) {
  const [topic, setTopic] = useState<PaperTopic>('all')
  const visiblePapers =
    topic === 'all' ? publications : publications.filter((p) => p.topics.includes(topic))

  return (
    <section id="publications" className="section room-shot wall-detail" tabIndex={-1}>
      <RoomLight />
      <div className="wrap">
        <div className="section-title" data-reveal>
          <WallTitle id="publications" lang={lang} />
          <div className="filter-bar" role="tablist" aria-label={headings.publications[lang]}>
            {paperFilters.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={topic === f.id}
                className={topic === f.id ? 'filter-chip is-active' : 'filter-chip'}
                onClick={() => setTopic(f.id)}
              >
                {f.label[lang]}
              </button>
            ))}
          </div>
        </div>
        <div className="paper-list" data-reveal>
          {visiblePapers.map((p) => (
            <article className="paper split" key={p.title}>
              <div className="paper-meta">
                <span className={`venue-badge ${p.status ?? ''}`}>{p.venue}</span>
                <span className="role-text">{p.role[lang]}</span>
              </div>
              <div className="paper-body">
                <h3>{p.title}</h3>
                <p>{p.description[lang]}</p>
                {p.links.length > 0 && <Links items={p.links} />}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

function Journey({ lang }: { lang: Lang }) {
  // The two desktop anchors share one screen. On phones the second column
  // flows under the timeline and keeps its own native anchor position.
  const screen = useRef<HTMLElement>(null)
  useEffect(() => {
    const panel = screen.current!
    const plans = panel.querySelector<HTMLElement>('#plans')!
    const display = panel.querySelector<HTMLElement>('.journal-screen')!
    const measure = () =>
      panel.style.setProperty('--plans-inset', display.offsetTop + plans.offsetTop + 'px')
    const sizes = new ResizeObserver(measure)
    sizes.observe(panel)
    sizes.observe(display)
    measure()
    return () => sizes.disconnect()
  }, [])
  return (
    <section ref={screen} id="journey" className="section room-shot computer-page" tabIndex={-1}>
      <RoomLight scene="interior" />
      <div className="wrap journal-screen">
        <button
          type="button"
          className="room-action screen-close"
          aria-label={controls.desk[lang]}
          aria-controls="research"
          onClick={closeLaptop}
        >
          <X />
        </button>
        <div className="journal-timeline">
          <h2 data-reveal>{headings.journey[lang]}</h2>
          <div className="timeline-glass" data-reveal>
            <div className="timeline">
              {journey.map((j, idx) => (
                <article key={j.date} className={`job split ${idx === 0 ? 'is-current' : ''}`}>
                  <span className="meta">{j.date}</span>
                  <div className="job-body">
                    <h4>{j.title[lang]}</h4>
                    <p>{j.description[lang]}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
        <div id="plans" className="journal-plans">
          <div className="split plans-block" data-reveal>
            <div>
              <h2>{headings.now[lang]}</h2>
              <span className="meta">{nowDate}</span>
            </div>
            <div className="now-list">
              {now.map((n) => (
                <p key={n.en}>{n[lang]}</p>
              ))}
            </div>
          </div>
          <div className="split plans-block" data-reveal>
            <div>
              <h2>{headings.plans[lang]}</h2>
              <span className="meta">{plansDate}</span>
            </div>
            <div className="plans-list">
              {plans.map((p) => (
                <div className="plan" key={p.label}>
                  <span className="meta">{p.label}</span>
                  <p>{p.description[lang]}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default function App({
  language = 'zh',
  morning = false,
}: {
  language?: Lang
  morning?: boolean
}) {
  const [lang, setLang] = useState<Lang>(language)
  const [light, setLight] = useState(morning)
  const [activeResearch, setActiveResearch] = useState(0)
  const archive = useRef<GalleryHandle>(null)

  const [photoId, setPhotoId] = useState('p064')
  const tour = useTourMode(light)
  const position = useCabinRoute()
  const audio = useLake()
  useEffect(() => {
    document.title = profile.title[lang] + ' · ' + profile.brand
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en'
    persist('lang', lang)
  }, [lang])

  useEffect(() => {
    const theme = light ? 'light' : 'dark'
    document.documentElement.dataset.theme = theme
    persist('theme', theme)
  }, [light])

  // Progressive scroll-reveal choreography (uses data-visible so React className updates never reset it)
  useEffect(() => {
    if (tour.mode === 'still') {
      // Keep mobile text visible during hydration. The weather only runs
      // while the corresponding window or lake is in view.
      const weather = new IntersectionObserver(
        (entries) => {
          for (const entry of entries)
            entry.target.toggleAttribute('data-arrived', entry.intersectionRatio >= 0.01)
        },
        { threshold: 0.01 },
      )
      document.querySelectorAll('.scene.alpine, .cabin-interior').forEach((n) => weather.observe(n))
      return () => weather.disconnect()
    }
    document.documentElement.classList.add('has-reveal')
    const nodes = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'))
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.setAttribute('data-visible', 'true')
            io.unobserve(entry.target)
          }
        }
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.02 },
    )
    nodes.forEach((n) => io.observe(n))
    return () => {
      io.disconnect()
      document.documentElement.classList.remove('has-reveal')
    }
  }, [tour.mode])

  return (
    <Tour.Provider value={tour}>
      <Header
        audio={audio}
        position={position}
        lang={lang}
        light={light}
        toggleLang={() => setLang(lang === 'zh' ? 'en' : 'zh')}
        toggleTheme={() => setLight(!light)}
      />
      <main>
        {/* Act I: Exterior Alpine Lake & Cabin */}
        <section id="home" className="hero">
          <Alpine lang={lang} />
          <div className="hero-veil" aria-hidden="true" />
          <div className="intro">
            <div className="eyebrow">{profile.eyebrow[lang]}</div>
            <h1>{profile.title[lang]}</h1>
            <p>{profile.subtitle[lang]}</p>
            <Links items={profile.links} hero />
          </div>
        </section>

        {/* Act II: Study overlooking the lake */}
        <section id="research" tabIndex={-1} className="cabin-act room-shot">
          <div className="cabin-stage">
            <Alpine
              lang={lang}
              room
              audio={audio}
              onPrint={(id, el) => archive.current?.enlargePrint(id, el)}
              onAlbum={() => archive.current?.showAlbum()}
            />
            <div className="wrap cabin-stage-inner">
              <div className="about-glass" data-reveal onMouseMove={handleCardSpotlight}>
                <h2>{headings.about[lang]}</h2>
                {profile.about.map((p) => (
                  <p key={p.en}>{p[lang]}</p>
                ))}
              </div>
            </div>
          </div>
        </section>
        <StudyBook
          open={position === 'pillars'}
          lang={lang}
          light={light}
          active={activeResearch}
          select={setActiveResearch}
        />
        <CabinWall
          lang={lang}
          photoId={photoId}
          onPrint={(id, el) => archive.current?.enlargePrint(id, el)}
          onAlbum={() => archive.current?.showAlbum()}
        />

        <section className="section room-shot wall-detail" id="gallery" tabIndex={-1}>
          <RoomLight />
          <div className="wrap">
            <div className="section-title" data-reveal>
              <WallTitle id="gallery" lang={lang} />
              <p className="section-lead">{gallery.lead[lang]}</p>
            </div>
            <div data-reveal>
              <Gallery ref={archive} lang={lang} onFrame={setPhotoId} />
            </div>
          </div>
        </section>

        <Works lang={lang} onFocusResearch={setActiveResearch} />
        <Publications lang={lang} />
        <Journey lang={lang} />
      </main>

      <footer className="wrap">
        <span>{profile.copyright}</span>
        <Links items={profile.footerLinks} />
        <a href="#home" className="to-top" aria-label={controls.top[lang]}>
          <ArrowUp size={18} />
        </a>
      </footer>
    </Tour.Provider>
  )
}
