import { PerspectiveCamera, Vector3 } from 'three'
import { angle, bearing, direction, indoor, anchors, stops, type Stop } from './interiorPlan'
import { cos, sin, clamp, mix, type Point } from './build'
import { displayCorners } from './studio'
import { ease, follow } from './camera'
import { lookAround } from '../components/cabinTour'

// One lens walks a small arc around the rug. Keep yaw unbounded so turning
// from the last wall onto the first never spins back the long way around.
export function gaze(host: HTMLElement, signal: AbortSignal, eye: PerspectiveCamera) {
  const path = () => location.hash.slice(1)
  const wall = () => {
    const id = path()
    return indoor(id) ? id : 'research'
  }
  let yaw = angle(wall()),
    target = yaw,
    tilt = 0,
    tiltTarget = 0,
    heading = wall(),
    start = yaw,
    elapsed = 2,
    duration = 0.9
  let x = 0,
    y = 0,
    bio = 0,
    dragging = false,
    active = false,
    finger: PointerEvent | undefined,
    ox = 0,
    oy = 0
  let throttle = 0,
    dx = 0,
    last = 0,
    speed = 0,
    blockClick = false
  const coarse = matchMedia('(pointer:coarse)')
  const ui = host.querySelector<HTMLElement>('.compass')!
  const rot = (a: number) => Math.atan2(sin(a), cos(a))
  const isOpen = () =>
    !!document.querySelector('dialog[open],header.open') ||
    !!document.documentElement.dataset.travel
  const small = () => matchMedia('(max-width:900px), (max-aspect-ratio:1/1)').matches
  const buttons = anchors
    .map((anchor) => ({
      ...anchor,
      el: host.querySelector<HTMLButtonElement>('[data-anchor="' + anchor.id + '"]')!,
    }))
    .filter((b) => b.el)
  function station(id: Stop) {
    heading = id
    host.dataset.bearing = id
    ui.querySelectorAll<HTMLButtonElement>('[data-stop]').forEach((el) =>
      el.setAttribute('aria-pressed', String(el.dataset.stop === id)),
    )
  }
  function profile(show: boolean) {
    host.toggleAttribute('data-profile', show)
    host.querySelector('[data-bio]')?.setAttribute('aria-expanded', String(show))
    host.parentElement!.querySelector<HTMLElement>('.cabin-stage-inner')!.inert = !show
  }
  let holdDrift = false
  let needsPose = false
  function fly(id: Stop, snap = false) {
    needsPose = true
    station(id)
    start = yaw
    target = start + rot(angle(id) - start)
    tiltTarget = 0
    duration = 0.54 + 0.335 * Math.abs(target - start)
    elapsed = snap ? duration : 0
    if (snap) {
      yaw = target
      tilt = tiltTarget
      x = y = bio = 0
    }
    if (id !== 'research') profile(false)
  }
  let local = false
  function store(stop: Stop, replace = false) {
    local = true
    lookAround(stop, replace)
    local = false
  }
  function request(id: Stop) {
    if (isOpen()) return
    fly(id)
    store(id)
  }
  function step(delta: number) {
    request(direction(stops.indexOf(heading) + delta))
  }
  function restore() {
    if (local) return
    const id = path()
    if (indoor(id) || id === 'pillars') {
      // Reopening an object must preserve even a manually tilted, off-axis view.
      if ((id === 'pillars' ? 'research' : id) === heading) return
      const offscreen = Math.abs(host.getBoundingClientRect().top) > innerHeight * 0.84
      fly(id === 'pillars' ? 'research' : id, offscreen)
    }
  }
  function key(e: KeyboardEvent) {
    if (
      !active ||
      isOpen() ||
      e.defaultPrevented ||
      e.ctrlKey ||
      e.altKey ||
      e.metaKey ||
      !indoor(path())
    )
      return
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      step(e.key === 'ArrowLeft' ? 1 : -1)
    }
    if (e.key === 'Escape') {
      e.preventDefault()
      if (host.hasAttribute('data-profile')) profile(false)
      else request('research')
    }
  }
  function wheel(e: WheelEvent) {
    if (isOpen() || e.ctrlKey || Math.abs(e.deltaX) < Math.max(1, Math.abs(e.deltaY) * 1.22)) return
    e.preventDefault()
    const t = performance.now()
    if (t - last > 190) dx = 0
    last = t
    if (t < throttle) return
    dx += e.deltaX * (e.deltaMode === 1 ? 14 : 1)
    if (Math.abs(dx) > 46) {
      step(dx < 0 ? 1 : -1)
      dx = 0
      throttle = t + 970
    }
  }
  function down(e: PointerEvent) {
    if (
      !e.isPrimary ||
      e.button !== 0 ||
      isOpen() ||
      (e.target as Element).closest('[data-control]')
    )
      return
    finger = e
    ox = yaw
    oy = tilt
    speed = 0
    blockClick = false
  }
  let prevX = 0,
    prevTime = 0
  function move(e: PointerEvent) {
    if (holdDrift && active && (e.movementX || e.movementY) && !isOpen()) holdDrift = false
    if (!finger || e.pointerId !== finger.pointerId) return
    const delta = e.clientX - finger.clientX
    if (
      !dragging &&
      e.pointerType === 'touch' &&
      Math.abs(e.clientY - finger.clientY) > Math.abs(delta)
    )
      return
    if (!dragging && Math.abs(delta) > 6) {
      dragging = true
      host.setPointerCapture(e.pointerId)
      host.dataset.dragging = ''
      prevX = e.clientX
      prevTime = e.timeStamp
      profile(false)
    }
    if (!dragging) return
    const scale = clamp(2.7 / host.clientWidth, 0.0025, 0.0067)
    target = ox + delta * scale
    tiltTarget = clamp(oy + ((e.clientY - finger.clientY) / host.clientHeight) * 0.96, -0.31, 0.35)
    speed = mix(speed, ((e.clientX - prevX) * scale) / Math.max(5, e.timeStamp - prevTime), 0.38)
    prevX = e.clientX
    prevTime = e.timeStamp
    station(bearing(target))
  }
  function up(e: PointerEvent) {
    if (e.pointerId !== finger?.pointerId) return
    if (dragging) {
      const delta = e.clientX - finger.clientX
      const impulse = e.timeStamp - prevTime < 100 ? clamp(speed * 136, -0.87, 0.87) : 0
      let rest = target + impulse
      if (Math.abs(delta) > 0.17 * host.clientWidth && Math.abs(rest - ox) < 0.87)
        rest = ox + Math.sign(delta) * 1.19
      const id = bearing(rest)
      const diff = rot(angle(id) - rest)
      if (Math.abs(diff) < 0.445 || Math.abs(impulse) > 0.27) {
        rest += diff
        tiltTarget = 0
      }
      start = yaw
      target = rest
      elapsed = 0
      duration = 0.24 + 0.265 * Math.abs(target - start)
      station(id)
      store(id, true)
      blockClick = true
      window.setTimeout(() => {
        blockClick = false
      }, 140)
    }
    delete host.dataset.dragging
    finger = undefined
    dragging = false
  }
  function handle(e: MouseEvent) {
    const element = (e.target as Element).closest<HTMLElement>('button,a')
    if (blockClick) {
      e.preventDefault()
      e.stopPropagation()
      return
    }
    if (!element) {
      profile(false)
      return
    }
    if (
      element.dataset.anchor &&
      element.dataset.anchor !== 'exit' &&
      Math.abs(host.getBoundingClientRect().top) > 1
    )
      host.closest('#research')?.scrollIntoView({ behavior: 'instant' })
    const id = element.dataset.stop
    if (id && indoor(id)) {
      profile(false)
      request(id)
    }
    if (element.hasAttribute('data-turn')) step(Number(element.dataset.turn))
    if (element.hasAttribute('data-bio')) {
      if (heading !== 'research') request('research')
      profile(!host.hasAttribute('data-profile'))
    }
  }
  station(heading)
  profile(false)
  host.addEventListener('pointerdown', down, { signal })
  window.addEventListener('pointermove', move, { signal, passive: true })
  window.addEventListener('pointerup', up, { signal })
  window.addEventListener('pointercancel', up, { signal })
  host.addEventListener('click', handle, { signal, capture: true })
  host.addEventListener('wheel', wheel, { signal, passive: false })
  window.addEventListener('keydown', key, { capture: true, signal })
  window.addEventListener('cabin-arrival', restore, { signal })
  // Continue past the wall seen through the glazed doors, into the east study.
  window.addEventListener(
    'cabin-through-door',
    () => {
      profile(false)
      yaw = 1.391
      fly('research')
    },
    { signal },
  )
  window.addEventListener('popstate', restore, { signal })
  window.addEventListener('hashchange', restore, { signal })
  const v = new Vector3()
  const display = host.querySelector<HTMLElement>('.laptop-screen')!
  function bounds(points: Point[], w: number, h: number) {
    let l = Infinity,
      r = -Infinity,
      t = Infinity,
      b = -Infinity,
      behind = false
    for (const p of points) {
      v.set(...p).project(eye)
      if (v.z > 1 || v.z < -1) behind = true
      const u = (1 + v.x) * w * 0.5,
        s = (1 - v.y) * h * 0.5
      l = Math.min(l, u)
      r = Math.max(r, u)
      t = Math.min(t, s)
      b = Math.max(b, s)
    }
    return { l, r, t, b, behind }
  }
  function project(w: number, h: number) {
    for (const { id, points, el, wall } of buttons) {
      const threshold = Math.abs(rot(yaw - angle(wall)))
      const desk = wall === 'research'
      if (threshold > (desk ? 0.428 : 1.066)) {
        el.hidden = true
        continue
      }
      const { l, r, t, b, behind } = bounds(points, w, h)
      if (behind || r < 1 || l > w || b < 0 || t > h) {
        el.hidden = true
        continue
      }
      el.hidden = false
      if (id === 'laptop') {
        const panel = bounds(displayCorners, w, h)
        display.style.transform =
          'translate3d(' + (panel.l - l).toFixed(2) + 'px,' + (panel.t - t).toFixed(2) + 'px,0)'
        display.style.width = (panel.r - panel.l).toFixed(2) + 'px'
        display.style.height = (panel.b - panel.t).toFixed(2) + 'px'
      }
      if (desk || el.classList.contains('object-handle'))
        el.style.opacity = String(1 - ease((threshold - (desk ? 0.16 : 0.37)) / 0.26))
      el.tabIndex = threshold > 0.85 ? -1 : 0
      el.style.width = (r - l).toFixed(2) + 'px'
      el.style.height = (b - t).toFixed(2) + 'px'
      el.style.transform = 'translate3d(' + l.toFixed(2) + 'px,' + t.toFixed(2) + 'px,0)'
    }
  }
  signal.addEventListener(
    'abort',
    () => {
      host.parentElement?.querySelector('.cabin-stage-inner')?.removeAttribute('inert')
    },
    { once: true },
  )
  return (w: number, h: number, dt: number, px: number, py: number) => {
    active = Math.abs(host.getBoundingClientRect().top) < innerHeight * 0.44
    const compact = small()
    // Keep the exact shutter pose while another surface is opening or closing.
    if (
      !needsPose &&
      isOpen() &&
      host.classList.contains('webgl-ready') &&
      w / h === eye.aspect &&
      elapsed >= duration
    ) {
      // The cursor may now be over the former close control. Resume
      // parallax only on a fresh movement, never on the handoff frame.
      holdDrift = true
      return { roof: 0, turning: false }
    }
    needsPose = false
    elapsed += dt
    yaw = dragging ? follow(yaw, target, 28, dt) : mix(start, target, ease(elapsed / duration))
    tilt = follow(tilt, tiltTarget, 11, dt)
    const drift = dragging || coarse.matches ? 0 : 1
    if (!holdDrift || dragging) {
      x = follow(x, px * drift, 7.2, dt)
      y = follow(y, py * drift, 7.2, dt)
      if (Math.abs(x - px * drift) < 0.0008) x = px * drift
      if (Math.abs(y - py * drift) < 0.0008) y = py * drift
    }
    bio = follow(bio, host.hasAttribute('data-profile') && !compact ? 1 : 0, 5.5, dt)
    const aspect = w / h
    const east = Math.max(0, -sin(yaw)) ** 4,
      west = Math.max(0, sin(yaw)) ** 4
    const back = Math.max(0, -cos(yaw)) ** 4
    const facing = Math.pow(Math.max(0, cos(yaw)), 4)
    const portrait = clamp((1.3 - aspect) / 0.83)
    const a = yaw - x * 0.031 - east * portrait * 0.103
    const pitch = tilt + 0.085 + 0.024 * facing + 0.018 * y + 0.035 * portrait
    const distance = 0.22 - 0.18 * facing
    eye.position.set(
      0.18 * sin(yaw * 2) + x * 0.054 + 2.249 * portrait * west - (0.486 + 0.715 * portrait) * east,
      1.755 + 0.139 * facing + y * 0.044,
      3.24 + facing * 0.561 + distance * cos(yaw) - 0.768 * back * portrait,
    )
    eye.rotation.set(-pitch, a, 0, 'YXZ')
    eye.fov = clamp(
      55.5 -
        (aspect - 1.58) * 18.5 +
        portrait * 2.9 -
        3.7 * facing +
        2.18 * east +
        8.09 * west * portrait +
        3.1 * portrait * (east + back),
      38.4,
      91,
    )
    eye.aspect = aspect
    eye.updateProjectionMatrix()
    eye.projectionMatrix.elements[8] = -0.418 * bio
    eye.projectionMatrix.elements[9] = 0.072
    eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
    eye.updateMatrixWorld()
    project(w, h)
    return { roof: 0, turning: dragging || elapsed < duration }
  }
}
