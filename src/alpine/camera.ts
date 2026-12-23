import { PerspectiveCamera, Vector3 } from 'three'
import { sin, cos, clamp, mix, min, max, type Point } from './build'

export type View = 0 | 1 | 2
export const ease = (x: number) => {
  const s = clamp(x)
  return s * s * (3 - 2 * s)
}
export const follow = (from: number, to: number, rate: number, dt: number) =>
  mix(from, to, 1 - Math.exp(-rate * dt))
type Pose = {
  x: number
  y: number
  z: number
  yaw: number
  pitch: number
  distance: number
  cx: number
  cy: number
}
function blend(a: Pose, b: Pose, m: number): Pose {
  const pose = { ...a }
  for (const k of Object.keys(a) as (keyof Pose)[]) pose[k] = mix(a[k], b[k], m)
  return pose
}
export function optics() {
  const eye = new PerspectiveCamera(42, 1, 0.069, 620)
  const offset = { yaw: 0, pitch: 0 }
  let view: View = 0,
    near = 0,
    plan = 0,
    mx = 0,
    my = 0,
    yaw = 0,
    pitch = 0,
    elapsed = 1,
    manual = false,
    fromYaw = 0,
    fromPitch = 0,
    fromX = 0,
    fromY = 0,
    fromNear = 0,
    fromPlan = 0
  const reset = (i: View, instant = false) => {
    manual = false
    fromYaw = yaw
    fromPitch = pitch
    fromX = mx
    fromY = my
    fromNear = near
    fromPlan = plan
    elapsed = instant ? 2 : 0
    if (instant) {
      near = Number(i === 1)
      plan = Number(i === 2)
      mx = my = yaw = pitch = 0
    }
    view = i
    offset.yaw = 0
    offset.pitch = 0
  }
  function project(
    w: number,
    h: number,
    dt: number,
    px: number,
    py: number,
    enter: number,
    scroll: number,
    drag: boolean,
  ) {
    const ratio = w / h
    const portrait = ease((1.145 - ratio) / 0.171)
    const introX = mix(0.732, 0.498, portrait)
    const mobile = clamp((1.34 - ratio) * 1.5)
    const wide: Pose = {
      x: 0,
      y: 3.43,
      z: 0,
      yaw: mix(0.358, 0.658, portrait),
      pitch: mix(-0.021, 0.007, portrait),
      cx: introX,
      cy: mix(0.538, 0.668, portrait),
      distance: max(27.88, 18.44 / ratio, 33.1 * clamp((1.59 - ratio) * 3.8)),
    }
    const landing: Pose = {
      x: -0.61,
      y: 3.41,
      z: 0.79,
      yaw: -0.305,
      pitch: 0.018,
      cx: 0.5,
      cy: 0.539,
      distance: max(18.88, 16.95 / ratio),
    }
    const planView: Pose = {
      x: 0.1,
      y: 3.06,
      z: -2.53,
      yaw: 1.125,
      pitch: 0.374,
      cx: 0.5,
      cy: 0.535,
      distance: max(20.55, 19.2 / ratio),
    }
    elapsed += dt
    const turn = ease(elapsed / (view === 2 || fromPlan > 0.01 ? 1.46 : 1.14))
    near = mix(fromNear, Number(view === 1), turn)
    plan = mix(fromPlan, Number(view === 2), turn)
    const focussed = clamp(near + plan)
    let base = blend(wide, blend(landing, planView, plan / max(0.0001, focussed)), focussed)
    // Include hand movement in the same eased path as the pivot. A second
    // independent spring here used to jerk the frame back before the lens moved.
    if (drag) manual = true
    if (turn < 1 && !manual) {
      mx = fromX * (1 - turn)
      my = fromY * (1 - turn)
      yaw = fromYaw * (1 - turn)
      pitch = fromPitch * (1 - turn)
    } else {
      mx = follow(mx, px, 3.32, dt)
      my = follow(my, py, 3.32, dt)
      yaw = follow(yaw, offset.yaw, drag ? 21 : 6, dt)
      pitch = follow(pitch, offset.pitch, drag ? 21 : 6, dt)
    }
    base.yaw += mx * 0.091 + yaw
    base.pitch += my * 0.022 + pitch
    base.yaw = clamp(base.yaw, -0.746, 1.23)
    // Bring the pivot towards the cabin centre as its long side turns
    // into view, keeping the trailing eave inside a portrait viewport.
    const side = ease((Math.abs(base.yaw) - 0.16) / 0.62) * (1 - plan)
    base.z -= side * (1.22 + 1.77 * mobile)
    base.distance *= 1 + 0.072 * side
    // Rise with the eastern spit. A level waterline view here would put
    // a rock between the lens and the ground-floor windows.
    const rise = ease((base.yaw - 0.72) / 0.5)
    base.pitch = clamp(base.pitch, -0.056 + rise * 0.219, 0.77)
    base.distance *= 1 - scroll * 0.112
    base.cx -= scroll * 0.06
    base = blend(
      base,
      {
        x: -0.165,
        y: 2.28,
        z: -1.135,
        yaw: 0.008,
        pitch: -0.02,
        cx: 0.5,
        cy: 0.52,
        distance: 0.959,
      },
      enter,
    )
    const { x, y, z, cx, cy, distance, yaw: a, pitch: p } = base
    eye.aspect = ratio
    eye.position.set(
      x + sin(a) * cos(p) * distance,
      y + sin(p) * distance,
      z + cos(a) * cos(p) * distance,
    )
    eye.rotation.set(-p, a, 0, 'YXZ')
    eye.updateProjectionMatrix()
    // Keep the camera level and use an off-centre frustum like a shift lens.
    eye.projectionMatrix.elements[8] = 1 - 2 * cx
    eye.projectionMatrix.elements[9] = 2 * cy - 1
    eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
    eye.updateMatrixWorld()
    return { roof: ease((plan - 0.15) / 0.8), turning: turn < 0.999 }
  }
  return { eye, reset, project, offset }
}

const boat: Point[] = [
  [-5.52, 0.633, 6.82],
  [-4.33, -0.08, 7.34],
  [-1.096, 0.536, 6.626],
  [-2.925, 0.578, 5.99],
  [-3.28, -0.08, 7.535],
  [-2.009, -0.072, 7.11],
]
const front: Point[] = [
  [-4.77, 3.1, 0.9],
  [0, 9.25, 0.86],
  [4.77, 3.1, 0.9],
  [-3.84, 0.8, 1.87],
  [3.84, 0.8, 1.87],
  [-4.64, 3.1, -7.85],
  [4.64, 3.1, -7.85],
  [0, 9.25, -7.85],
  [-3.82, 0.86, -7.6],
  [3.82, 0.86, -7.6],
]
export function hull(points: number[][]) {
  const result: number[][] = []
  const cross = (a: number[], b: number[], c: number[]) =>
    (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
  points.sort((a, b) => a[0] - b[0])
  for (let i = 0; i < 2; i++) {
    const count = result.length
    for (const p of points) {
      while (
        result.length > count + 1 &&
        cross(result[result.length - 2], result[result.length - 1], p) <= 0
      )
        result.pop()
      result.push(p)
    }
    result.pop()
    points.reverse()
  }
  return result
}
export function placeButtons(host: HTMLElement, eye: PerspectiveCamera) {
  const v = new Vector3()
  const targets: [string, Point[]][] = [
    ['.skiff-entry', boat],
    ['.cabin-entry', front],
  ]
  const elements = targets.map(([selector, pts]) => ({
    el: host.querySelector<HTMLButtonElement>(selector)!,
    pts,
  }))
  let centerX = 0.72,
    centerY = 0.5
  return (w: number, h: number, x: number, y: number) => {
    for (const { el, pts } of elements) {
      const points = pts.map((p) => {
        v.set(...p).project(eye)
        return [((1 + v.x) * w) / 2, ((1 - v.y) * h) / 2]
      })
      const xs = points.map((p) => p[0]),
        ys = points.map((p) => p[1])
      const left = min(...xs),
        top = min(...ys)
      const width = max(...xs) - left,
        height = max(...ys) - top
      centerX = (left + width * 0.5) / w
      centerY = (top + height * 0.5) / h
      el.style.width = width.toFixed(1) + 'px'
      el.style.height = height.toFixed(1) + 'px'
      el.style.transform = 'translate3d(' + left.toFixed(1) + 'px,' + top.toFixed(1) + 'px,0)'
      el.style.clipPath =
        'polygon(' +
        hull(points)
          .map(([u, v]) => (u - left).toFixed(1) + 'px ' + (v - top).toFixed(1) + 'px')
          .join(',') +
        ')'
    }
    return 1 - ease((Math.hypot(x - centerX, (y - centerY) * 0.67) - 0.091) / 0.334)
  }
}
