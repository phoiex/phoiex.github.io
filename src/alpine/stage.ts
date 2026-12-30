import {
  Scene,
  Mesh,
  InstancedMesh,
  Vector2,
  Vector3,
  Raycaster,
  Plane,
  Texture,
  WebGLRenderer,
  DepthTexture,
  OrthographicCamera,
  WebGLRenderTarget,
  type Material,
} from 'three'
import { paint, material, firmament } from './materials'
import { pier, skiff, bough, shoreline } from './shore'
import { lodge, type Bloom } from './lodge'
import { optics, placeButtons, follow, ease, type View } from './camera'
import { lake } from './lake'
import { basin } from './basin'
import { atmosphere } from './weather'
import { shell, miniature } from './joinery'
import { hearth } from './hearth'
import { art } from './mounts'
import { gaze } from './gaze'
import { studio } from './studio'
import { sin, cos, min, max, clamp, mix } from './build'

interface Setup {
  host: HTMLElement
  room: boolean
  signal: AbortSignal
  onReady: () => void
  onError: () => void
  onEnter: () => void
  onView: (n: View) => void
}

// The main camera and its image below the waterline use the same
// world-space occlusion, even as the roof parts.
function sunlight(u: Awaited<ReturnType<typeof paint>>, scene: Scene, water: Mesh) {
  const light = new OrthographicCamera(-18, 18, 18, -18, 0.5, 87)
  light.position.set(-28, 34, 14)
  light.lookAt(0, 0, -1)
  light.updateMatrixWorld()
  u.lightSpace.value.multiplyMatrices(light.projectionMatrix, light.matrixWorldInverse)
  // Cache the two occlusion fields. Switch the *light* continuously with the
  // hinge, without rebuilding a shadow map on the last frame of a camera move.
  const shadows = [0, 1].map(() => {
    const map = new WebGLRenderTarget(1536, 1536)
    map.depthTexture = new DepthTexture(1536, 1536)
    return map
  })
  return {
    bake(renderer: WebGLRenderer, pose: (f: number) => void) {
      u.depthPass.value = true
      water.visible = false
      shadows.forEach((target, f) => {
        pose(f)
        renderer.setRenderTarget(target)
        renderer.render(scene, light)
      })
      renderer.setRenderTarget(null)
      water.visible = true
      u.depthPass.value = false
      u.shadeMap.value = shadows[0].depthTexture
      u.openShadeMap.value = shadows[1].depthTexture
    },
    dispose: () => shadows.forEach((map) => map.dispose()),
  }
}
function outdoors(
  u: Awaited<ReturnType<typeof paint>>,
  scene: Scene,
  mat: Material,
  glass: Material,
  shade: Material,
  glow: Bloom,
) {
  const home = lodge(mat, glass, shade, glow),
    boat = skiff(mat)
  const water = lake(u)
  home.lid.material = material(u, 'roof')
  home.lid.renderOrder = 4
  scene.add(home.main, boat, pier(mat, glow), shoreline(mat, shade), water.water)
  return {
    water,
    light: sunlight(u, scene, water.water),
    update(t: number, f: number, entry: number) {
      home.doors[0].rotation.y = -1.47 * entry
      home.doors[1].rotation.y = 1.47 * entry
      boat.rotation.x = 0.022 * sin(t * 1.43)
      boat.rotation.z = 0.009 * cos(t * 1.118)
      boat.rotation.y = 0.065 + 0.019 * cos(t * 0.54)
      boat.position.y = 0.019 * sin(t * 1.154)
      const hinge = 0.834 * f
      home.lid.rotation.z = hinge
      home.lid.position.set(9.14 * sin(hinge), 9.14 * (1 - cos(hinge)) + 1.31 * f, 0)
      home.lid.visible = f < 0.86
      home.side.position.y = -4.43 * f
      home.side.visible = f < 0.96
      home.pane.visible = f < 0.987
    },
  }
}

export async function mount({ host, room, signal, onReady, onError, onEnter, onView }: Setup) {
  const canvas = host.querySelector('canvas')!
  const context = canvas.getContext('webgl2', {
    alpha: false,
    antialias: true,
    powerPreference: 'high-performance',
    failIfMajorPerformanceCaveat: true,
  })
  if (!context) throw new Error('WebGL2 unavailable')
  const renderer = new WebGLRenderer({ canvas, context, antialias: true, alpha: false })
  const scene = new Scene(),
    camera = optics()
  const place = room ? null : placeButtons(host, camera.eye)
  let raf = 0
  const u = await paint().catch((error) => {
    renderer.dispose()
    throw error
  })
  const textures = Object.values(u)
    .map((p) => p.value)
    .filter((t) => t instanceof Texture)
  const cleanup = () => {
    cancelAnimationFrame(raf)
    const materials = new Set<Material>()
    scene.traverse((n) => {
      if (n instanceof Mesh) {
        n.geometry.dispose()
        materials.add(n.material)
      }
      if (n instanceof InstancedMesh) n.dispose()
    })
    materials.forEach((m) => m.dispose())
    textures.forEach((t) => t.dispose())
    u.tree.value?.dispose()
    renderer.dispose()
  }
  if (signal.aborted) {
    cleanup()
    return
  }
  signal.addEventListener('abort', cleanup, { once: true })
  canvas.addEventListener('webglcontextlost', onError, { signal })
  u.day.value = Number(host.dataset.day === 'true')
  u.room.value = Number(room)
  u.tree.value = bough()
  const mat = material(u),
    glass = material(u, 'glass'),
    shade = material(u, 'shade')
  const { glow, finish } = atmosphere(u, room)
  const sky = firmament(u),
    peaks = basin(u)
  // Layer one is everything visible past the window. Never mirror a wall
  // between the reflected camera and the mountain on the far bank.
  sky.layers.enable(1)
  peaks.traverse((obj) => obj.layers.enable(1))
  scene.add(sky, peaks)
  const outdoor = room ? undefined : outdoors(u, scene, mat, glass, shade, glow)
  const windowLake = room ? lake(u) : null
  const cabin = room ? hearth(mat, shade, glass, u, glow) : null
  const look = room ? gaze(host, signal, camera.eye) : null
  const display = await art(u).catch((error) => {
    cleanup()
    throw error
  })
  if (signal.aborted) {
    display.dispose()
    return
  }
  if (!room) scene.add(miniature(mat, display.group, glow))
  if (cabin && windowLake) {
    scene.add(
      studio(mat, shade, glass, glow),
      shell(mat, shade, glow),
      cabin.group,
      windowLake.water,
      display.group,
    )
  }
  const { snow, halos, vapor } = finish()
  scene.add(snow, halos, vapor)

  let w = 0,
    h = 0,
    visible = false,
    loaded = false,
    then = 0,
    frame = 0,
    quality = 1,
    slow = 0,
    stalls = 0
  let down: PointerEvent | undefined,
    drag = false,
    px = 0,
    py = 0,
    inside = false
  let initYaw = 0,
    initPitch = 0,
    ring = 0,
    lastSplash = -4,
    lock = false,
    entry = 0,
    selected: View = 0
  const clock = () => performance.now() / 1000
  const surface = new Plane(new Vector3(0, 1, 0), 0),
    caster = new Raycaster(),
    point = new Vector3()
  const splash = (x: number, y: number) => {
    if (room || entry) return
    caster.setFromCamera(new Vector2(x, y), camera.eye)
    if (!caster.ray.intersectPlane(surface, point) || point.z < 3.37) return
    u.rings.value[ring++ % u.rings.value.length].set(point.x, point.z, u.time.value)
    lastSplash = u.time.value
  }
  let lightFrom = u.day.value,
    lightTo = lightFrom,
    lightTime = 1
  let travelling = false
  function reset(view: View, instant = false) {
    if (view === 0 && !instant && selected !== 0) host.dataset.returning = ''
    else delete host.dataset.returning
    inside = false
    travelling = !instant
    selected = view
    camera.reset(view, instant)
    onView(view)
  }
  function downEvent(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0 || entry || room || (e.target as Element).closest('.optics'))
      return
    down = e
    drag = false
    initYaw = camera.offset.yaw
    initPitch = camera.offset.pitch
    splash((e.clientX / w) * 2 - 1, 1 - (2 * (e.clientY - host.getBoundingClientRect().top)) / h)
  }
  function move(e: PointerEvent) {
    if (
      !visible ||
      (!down && travelling) ||
      !e.isPrimary ||
      entry ||
      document.documentElement.dataset.travel ||
      covered() ||
      (e.target instanceof Element && e.target.closest('.optics,.compass,header'))
    )
      return
    const rect = host.getBoundingClientRect()
    px = ((e.clientX - rect.left) / w) * 2 - 1
    py = 1 - (2 * (e.clientY - rect.top)) / h
    inside = Math.abs(px) < 1 && Math.abs(py) < 1
    if (down) {
      const dx = e.clientX - down.clientX,
        dy = e.clientY - down.clientY
      if (!drag && Math.hypot(dx, dy) > 6) {
        drag = true
        host.dataset.dragging = ''
        host.setPointerCapture(e.pointerId)
      }
      if (drag) {
        const span = selected === 2 ? [-0.61, 0.19] : selected === 1 ? [-0.56, 1.38] : [-1.16, 0.84]
        camera.offset.yaw = clamp(initYaw - (dx / w) * 2.67, span[0], span[1])
        camera.offset.pitch = clamp(
          initPitch + (dy / h) * 0.96,
          selected === 2 ? -0.34 : -0.075,
          selected === 2 ? 0.31 : 0.47,
        )
      }
    } else if (
      !room &&
      u.time.value - lastSplash > 0.63 &&
      py < -0.42 &&
      inside &&
      e.pointerType === 'mouse'
    ) {
      splash(px, py)
    }
  }
  function up(e: PointerEvent) {
    if (down?.pointerId !== e.pointerId) return
    if (drag) {
      lock = true
      window.setTimeout(() => {
        lock = false
      }, 100)
      delete host.dataset.dragging
    }
    down = undefined
    drag = false
    if (e.pointerType !== 'mouse') inside = false
  }
  const entryButton = host.querySelector<HTMLButtonElement>('.cabin-entry')
  function enter() {
    if (lock || entry || drag) return
    entry = clock()
    host.dataset.approach = ''
    const shade = document.createElement('div')
    shade.className = 'entry-dissolve'
    document.body.append(shade)
    // The entry used to change the scroll position on a fixed timer, which
    // could run a frame before the door filled the screen. Wait for actual
    // compositing and give the room a frame to draw before uncovering it.
    const track = shade.animate([{ opacity: 0 }, { opacity: 0, offset: 0.766 }, { opacity: 1 }], {
      duration: 1090,
      easing: 'linear',
      fill: 'both',
    })
    function remove() {
      shade.remove()
      signal.removeEventListener('abort', remove)
    }
    signal.addEventListener('abort', remove, { once: true })
    track.onfinish = () => {
      if (signal.aborted) return
      onEnter()
      window.dispatchEvent(new Event('cabin-through-door'))
      entry = 0
      delete host.dataset.approach
      reset(0, true)
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (signal.aborted) return
          const fade = shade.animate([{ opacity: 1 }, { opacity: 0 }], {
            duration: 438,
            easing: 'ease-out',
            fill: 'both',
          })
          fade.onfinish = remove
        }),
      )
    }
  }
  function key(e: KeyboardEvent) {
    if (
      room ||
      !visible ||
      entry ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      e.defaultPrevented ||
      scrollY > 0.36 * h ||
      document.querySelector('dialog[open],header.open')
    )
      return
    if (e.key === 'Escape') reset(0)
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      const index = ((selected + (e.key === 'ArrowRight' ? 1 : 2)) % 3) as View
      reset(index)
      if (host.querySelector('.optics')?.contains(document.activeElement))
        host
          .querySelectorAll<HTMLButtonElement>('.optics button')
          [index]?.focus({ preventScroll: true })
    }
  }
  host.addEventListener('pointerdown', downEvent, { signal })
  window.addEventListener('pointermove', move, { signal, passive: true })
  document.documentElement.addEventListener(
    'pointerleave',
    () => {
      inside = false
    },
    { signal },
  )
  window.addEventListener('pointerup', up, { signal })
  window.addEventListener('pointercancel', up, { signal })
  entryButton?.addEventListener('click', enter, { signal })
  host.querySelector('.skiff-entry')?.addEventListener(
    'click',
    () => {
      if (!lock && !drag && !entry) reset(1)
    },
    { signal },
  )
  window.addEventListener('keydown', key, { signal })
  if (!room)
    window.addEventListener(
      'cabin-arrival',
      () => {
        if (location.hash === '#home') reset(0, !visible)
      },
      { signal },
    )
  host.querySelectorAll<HTMLButtonElement>('.optics button').forEach((el, i) =>
    el.addEventListener(
      'click',
      () => {
        if (!entry) reset(i as View)
      },
      { signal },
    ),
  )
  function resize() {
    w = max(1, host.clientWidth)
    h = max(1, host.clientHeight)
    const factor = min(devicePixelRatio, 2, Math.sqrt(2460000 / (w * h))) * quality
    if (renderer.getPixelRatio() !== factor) renderer.setPixelRatio(factor)
    if (canvas.width !== Math.floor(w * factor) || canvas.height !== Math.floor(h * factor))
      renderer.setSize(w, h, false)
    renderer.getDrawingBufferSize(u.viewSize.value)
    windowLake?.target.setSize(
      Math.ceil(u.viewSize.value.x * 0.46),
      Math.ceil(u.viewSize.value.y * 0.46),
    )
    outdoor?.water.target.setSize(
      Math.ceil(u.viewSize.value.x * 0.61),
      Math.ceil(u.viewSize.value.y * 0.61),
    )
    frame = 0
  }
  function draw(ms: number) {
    if (signal.aborted || (loaded && covered())) return
    const now = ms / 1000
    // Software rendering can take seconds per frame, long before the normal
    // resolution adjustment has enough samples. Leave the page usable.
    stalls = then && now - then > 0.3 && !entry && visible && !document.hidden ? stalls + 1 : 0
    if (stalls >= 4) return onError()
    const dt = then ? clamp(now - then, 0.001, 0.11) : 0.017
    then = now
    u.time.value += dt
    const t = u.time.value,
      day = Number(host.dataset.day === 'true')
    const reveal = entry ? ease((clock() - entry) / 1.04) : 0
    const scroll = room ? 0 : clamp(scrollY / h)
    if (cabin && host.dataset.playing === 'true') cabin.record.rotation.y -= dt * 3.49
    display.english.value = host.dataset.lang === 'en'
    const { roof, turning } = look
      ? look(w, h, dt, inside ? px : 0, inside ? py : 0)
      : camera.project(w, h, dt, inside ? px : 0, inside ? py : 0, reveal, scroll, drag)
    travelling = turning
    if (!turning && host.hasAttribute('data-returning')) delete host.dataset.returning
    const proximity = entry ? 1 : place?.(w, h, inside ? (px + 1) * 0.5 : -1, (1 - py) * 0.5)
    if (day !== lightTo || !loaded) {
      lightFrom = u.day.value
      lightTo = day
      // A room last drawn at night must already be sunlit when it re-enters the viewport.
      lightTime = !loaded || frame === 0 ? 1 : 0
    }
    lightTime = min(1, lightTime + dt / 0.76)
    u.day.value = mix(lightFrom, lightTo, ease(lightTime))
    u.hot.value = follow(
      u.hot.value,
      entryButton?.matches(':hover,:focus-visible') ? 1 : (proximity ?? 0),
      5.7,
      dt,
    )
    u.pull.value = roof
    u.spark.value = 0.83 + 0.074 * sin(5.2 * t) + 0.062 * sin(7 * t) + 0.043 * cos(17 * t)
    if (outdoor) {
      if (!loaded) outdoor.light.bake(renderer, (f) => outdoor.update(0, f, 0))
      outdoor.update(t, roof, ease((reveal - 0.353) / 0.53))
      if (frame % 2 === 0 || drag || entry || turning) {
        snow.visible = false
        vapor.visible = false
        outdoor.water.reflect(renderer, scene, camera.eye)
        vapor.visible = true
      }
    }
    if (
      windowLake &&
      (turning || frame % 3 === 0) &&
      (cos(camera.eye.rotation.y) > -0.54 || sin(camera.eye.rotation.y) < -0.34)
    ) {
      snow.visible = false
      vapor.visible = false
      windowLake.reflect(renderer, scene, camera.eye)
      vapor.visible = true
    }
    snow.visible = u.day.value < 0.995
    renderer.render(scene, camera.eye)
    if (!loaded) {
      loaded = true
      onReady()
    }
    if (frame++ > 24 && quality > 0.69 && !entry) {
      slow = dt > 0.042 ? slow + 1 : max(0, slow - 1)
      if (slow > 24) {
        quality *= 0.82
        slow = 0
        resize()
      }
    }
    if (visible && !document.hidden && !covered()) raf = requestAnimationFrame(draw)
  }
  const covered = () => Boolean(document.querySelector('.study-book[open],.gallery-viewer[open]'))
  function schedule() {
    cancelAnimationFrame(raf)
    then = 0
    frame = 0
    if (!document.hidden && ((visible && !covered()) || !loaded)) raf = requestAnimationFrame(draw)
  }
  const resizeObserver = new ResizeObserver(() => {
    resize()
    schedule()
  })
  const observer = new IntersectionObserver(
    ([event]) => {
      visible = event.isIntersecting && event.intersectionRatio > 0.0001
      host.toggleAttribute('data-arrived', visible)
      if (!visible && !room && !entry) reset(0, true)
      schedule()
    },
    { threshold: [0, 0.0002] },
  )
  resize()
  observer.observe(host)
  resizeObserver.observe(host)
  // The lightbox portal leaves the DOM before its asynchronous native
  // close event can reach document. Resume on removal as well as close.
  const portals = new MutationObserver((records) => {
    if (
      records.some((r) =>
        Array.from(r.removedNodes).some(
          (node) => node instanceof Element && node.matches('.gallery-viewer'),
        ),
      )
    )
      schedule()
  })
  portals.observe(document.body, { childList: true })
  document.addEventListener('close', schedule, { capture: true, signal })
  document.addEventListener('visibilitychange', schedule, { signal })
  signal.addEventListener(
    'abort',
    () => {
      portals.disconnect()
      resizeObserver.disconnect()
      observer.disconnect()
      outdoor?.water.target.dispose()
      outdoor?.light.dispose()
      windowLake?.target.dispose()
      display.dispose()
    },
    { once: true },
  )
  schedule()
}
