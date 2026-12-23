import { CanvasTexture, Group, InstancedMesh, Object3D, type Material } from 'three'
import {
  Build,
  random,
  tau,
  PI,
  sin,
  cos,
  tint,
  mix,
  clamp,
  abs,
  max,
  min,
  pine,
  snow,
  wood,
  metal,
  type Point,
} from './build'
import { noise } from './basin'
import { lantern, type Bloom } from './lodge'

// One sprig, grown once. The tip of each secondary branch carries its own
// interrupted band of snow. The openings between the needles stay transparent.
export function bough() {
  const c = document.createElement('canvas')
  c.width = 320
  c.height = 224
  const g = c.getContext('2d')!,
    r = random(581)
  g.lineCap = 'round'
  function stroke(x: number, y: number, dx: number, dy: number, w: number, s: number) {
    g.strokeStyle = 'rgb(' + s + ',' + s * 1.04 + ',' + s * 1.08 + ')'
    g.lineWidth = w
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x + dx, y + dy)
    g.stroke()
  }
  for (let i = 0; i < 27; i++) {
    const spread = (1 - i / 28) ** 0.78,
      sign = i % 2 ? -1 : 1
    const x = 160 + r() * 12 - 6,
      y = r() * 8
    const dx = (125 + r() * 23) * spread * sign,
      dy = (100 + 68 * r()) * (1.15 - 0.75 * spread)
    stroke(x, y, dx, dy, 4, 46)
    for (let j = 22; j >= 0; j--) {
      const t = j / 22,
        px = x + t * dx,
        py = y + dy * (t * 0.46 + 0.54 * t * t)
      const ax = (r() - 0.26) * 48 * sign,
        ay = 16 + r() * 38
      stroke(px, py, ax, ay, 6, 61 + r() * 38)
      for (let k = 0; k < 14; k++) {
        const l = k / 14,
          u = px + ax * l,
          v = py + ay * l
        stroke(u, v, r() * 19 - 9, 4 + r() * 16, 1 + r() * 3, 29 + r() * 76)
        if (l < 0.53) {
          const light = 158 + r() * 86
          stroke(u, v, sign * (r() * 12 + 1), r() * 14 - 9, 3 + r() * 5, light)
        }
      }
      if (r() < 0.92) stroke(px, py - 1, 7 * sign, -r() * 4, 5 + r() * 5, 175 + r() * 80)
    }
  }
  const t = new CanvasTexture(c)
  t.anisotropy = 2
  return t
}

type Tree = [number, number, number, number]
export function forest(mat: Material, coords: Tree[], far = false) {
  const r = random(51),
    b = new Build()
  b.rod([0, 0.47, 0], 0.001, 0.015, 0.94, 0x786d64, wood, [0, 0, 0], 6)
  const levels = far ? 9 : 21
  for (let i = 0; i < levels; i++) {
    const t = (i + 0.38) / levels,
      y = 1.012 - 0.8 * t
    const n = far ? 4 : 5 + Math.round(t * 3)
    for (let j = 0; j < n; j++) {
      const a = ((j + r() * 0.6) * tau) / n + i * 1.828
      const w = (0.012 + 0.167 * t ** 0.74) * (0.58 + r() * 0.67)
      const h = w * (0.542 + r() * 0.41) + 0.04
      const v = y + (r() - 0.5) * 0.063
      b.group([0, v, 0], [0, a, 0], () => {
        const s = far ? w * 1.1 : w * 0.713
        b.face(
          [
            [-s, -h, w],
            [s, -h, w],
            [s * 0.68, 0, 0],
            [-s * 0.68, 0, 0],
          ],
          tint(0xe2ecfe, (far ? 0.46 : 0.65) + 0.44 * r() - 0.26 * t),
          pine,
        )
        if (!far && j % 2 === 0)
          b.beam([0, -0.04, 0], [0, -h * 0.73, w * 0.88], 0.004, 0.006, 0x534135, wood)
      })
    }
  }
  const mesh = new InstancedMesh(b.geometry(), mat, coords.length),
    o = new Object3D()
  mesh.name = far ? 'Treeline' : 'Subalpine firs'
  coords.forEach(([x, y, z, h], i) => {
    o.position.set(x, y, z)
    o.rotation.set((r() - 0.5) * 0.07, r() * tau, (r() - 0.5) * 0.11)
    const w = h * (0.67 + r() * 0.43)
    o.scale.set(w, h, w)
    o.updateMatrix()
    mesh.setMatrixAt(i, o.matrix)
  })
  return mesh
}
export function shoreline(mat: Material, shadeMat: Material) {
  const group = new Group(),
    b = new Build(),
    r = random(1471),
    sh = new Build()
  // Continue the peninsula into the far shore. The denser sample spacing
  // around the house protects the silhouette as the camera rises.
  const bank = (x: number) =>
    1.03 +
    0.31 * sin(0.75 * x) +
    0.22 * cos(1.73 * x) +
    3.18 * noise(x * 0.104, 28) * clamp((abs(x) - 5) / 7) +
    6.51 * clamp((x - 2.2) / 10) -
    max(0, -x - 7) ** 1.128 * 0.857 -
    max(0, x - 14) * 0.41
  const height = (x: number, z: number) => {
    const d = bank(x) - z
    const edge = clamp(d / (2.6 + 1.58 * noise(0.19 * x, 36)))
    const rolling = clamp((abs(x) - 4.5) / 7) + clamp((-z - 6.25) / 12)
    const rise = Math.min(6.5, max(0, abs(x) - 4) * 0.155 + max(0, -z - 6) * 0.113)
    const h =
      0.863 +
      rise +
      0.217 * noise(0.71 * x, 0.661 * z) +
      0.183 * noise(1.27 * x, 1.27 * z) +
      rolling * (0.84 * noise(0.156 * x, 0.171 * z) + 0.34 * noise(0.445 * x, 0.44 * z))
    return -0.36 + edge * (2 - edge) * max(0.45, h)
  }
  let last: Point[] = []
  for (let i = 0; i <= 99; i++) {
    const row: Point[] = []
    for (let j = 0; j <= 148; j++) {
      const x = (j - 74) * (0.265 + 0.000116 * (j - 74) ** 2),
        z = bank(x) - i * (0.139 + i * 0.0068)
      const p: Point = [x, height(x, z) + 0.055 * r(), z]
      row.push(p)
      if (i && j)
        b.face([last[j - 1], last[j], p, row[j - 1]], tint(0xe0e9f4, 0.93 + 0.073 * r()), snow)
    }
    last = row
  }
  for (let i = 0; i < 690; i++) {
    const x = -36 + r() * 65,
      z = bank(x) + (r() - 0.46) * 2.35
    const a = 0.11 + r() ** 2 * 0.765,
      h = a * (0.43 + 0.47 * r()),
      y = max(0, height(x, z)) + 0.03
    const rot: Point = [r() * 0.22, r() * tau, r() * 0.23]
    b.ball([x, y, z], [a, h, 0.92 * a], tint(0x767682, 0.41 + 0.6 * r()), 0, rot, true)
    if (a > 0.182)
      b.ball(
        [x, y + h * 0.568, z],
        [a * 0.96, h * 0.82, a * 0.85],
        tint(0xf0f5fe, 0.84 + 0.16 * r()),
        snow,
        rot,
        true,
      )
  }
  // Snow-covered firewood stack beside the steps.
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 9 - j; i++) {
      const x = -5.047 + 0.196 * (i + 0.5 * j),
        y = 0.837 + j * 0.163
      b.rod([x, y, 1.38], 0.098, 0.094, 0.761, 0x835537, wood, [PI / 2, 0, 0], 9)
      b.rod([x, y, 1.766], 0.079, 0.081, 0.009, 0xe1b078, wood, [PI / 2, 0, 0], 9)
      if (j === 4 || i === 0 || i === 8 - j)
        b.ball([x, y + 0.071, 1.373], [0.17, 0.085, 0.456], 0xe3ecfa, snow, [0, 0, 0], true)
    }
  const near: Tree[] = [],
    distant: Tree[] = []
  const add = (x: number, z: number, h: number, far = false) => {
    const y = height(x, z)
    if (y < 0.05) return
    ;(far ? distant : near).push([x, y - 0.24, z, h])
    if (!far) sh.rect([x, y + 0.13, z], h * 0.58, h * 0.5, 0xdbdbdb, 0, [-PI / 2, 0, 0])
  }
  add(-5.73, -0.99, 6.48)
  add(-7.87, -3.2, 10.5)
  add(-5.84, -6, 9.43)
  add(7.8, -9.45, 14.89)
  add(7.58, 3.64, 2.23)
  add(6.07, -8.64, 10.4)
  add(-9.62, -0.41, 4.7)
  add(12.17, -10.46, 11)
  add(7.85, -6.6, 5.6)
  for (let i = 0; i < 65; i++) {
    const x = (r() - 0.5) * 34,
      z = bank(x) - 2 - r() * 18
    if ((abs(x) < 6.2 && z > -10) || (x > 0 && z > -8.92) || (x <= 0 && z > -0.6)) continue
    add(x, z, 3 + r() ** 1.36 * 9.86)
  }
  for (let i = 0; i < 335; i++) {
    const x = -42 + r() * 70,
      z = min(bank(x) - 0.3 - r() * 33, x < -17 ? -5 : -14)
    add(x, z, 2.5 + 7.65 * r(), true)
  }
  for (let i = 0; i < 244; i++) {
    const x = -53 + r() * 99,
      z = bank(x) - 0.59 - r() * 48
    if (abs(x) > 17 && z < -5) add(x, z, 1.85 + r() * 7.3, true)
  }
  group.add(
    b.mesh(mat, 'Granite shore and snow drifts'),
    sh.mesh(shadeMat, 'Tree shadows'),
    forest(mat, near),
    forest(mat, distant, true),
  )
  return group
}
export function pier(mat: Material, glow: Bloom) {
  const r = random(651),
    b = new Build()
  for (const z of [4.17, 5.52]) b.box([-3.2, 0.305, z], [8.68, 0.194, 0.125], 0x50362a, wood)
  for (let i = 0; i < 42; i++) {
    const x = -7.47 + i * 0.208
    const h = 0.432 + r() * 0.018
    const d = 1.72 + 0.04 * r()
    b.box([x, h, 4.85], [0.201, 0.112, d], tint(0xae754c, 0.7 + r() * 0.39), wood)
    for (const z of [4.17, 5.52]) {
      b.rod([x, h + 0.056, z], 0.011, 0.011, 0.005, 0x372822, metal, [0, 0, 0], 6)
      if ((i < 28 || i > 39) && r() < 0.72)
        b.box(
          [x, h + 0.066, z + (z > 5 ? 0.083 : -0.083)],
          [0.206, 0.032, 0.08 + r() * 0.16],
          0xd1ddec,
          snow,
        )
    }
  }
  for (const x of [-7.38, -5.85, -3.64, -1.55, 0.93])
    for (const z of [4.02, 5.64]) {
      if ((x === -1.55 && z < 5) || (x === -3.64 && z > 5)) continue
      const h = 1.05 + r() * 0.19
      b.rod([x, h / 2 - 0.17, z], 0.116, 0.128, h + 0.34, 0x8d593c, wood)
      for (let i = 0; i < 4; i++)
        b.ring([x, h - 0.205 + i * 0.041, z], 0.121, 0.021, 0xceb287, 0, [PI / 2, 0, 0], 12)
      b.ball([x, h, z], [0.142, 0.057, 0.144], 0xe5efff, snow)
    }
  b.rope(17, (t) => [mix(-7.38, -5.85, t), 0.93 - 0.24 * sin(t * PI), 5.64], 0.042, 0xbca175)
  b.rope(18, (t) => [mix(-5.85, -3.64, t), 0.99 - 0.31 * sin(t * PI), 4.02], 0.046, 0x947650)
  b.box([-6.24, 0.681, 5.09], [0.54, 0.44, 0.54], 0x824733, wood)
  for (const y of [0.52, 0.84]) b.box([-6.24, y, 5.09], [0.56, 0.054, 0.56], 0x463c34, metal)
  lantern(b, [-6.24, 0.91, 5.09], 0.93)
  glow([-6.24, 1.142, 5.23], 2.3, 0.83)
  glow([-6.24, 1.142, 5.18], 0.48, 0.9, 0xffefb9)
  b.rope(
    26,
    (t) => [-5.85 + t * 0.49, 0.91 - 0.57 * t - 0.35 * sin(PI * t), 5.64 + 1.27 * t],
    0.029,
    0xb6935e,
  )
  return b.mesh(mat, 'Landing · pine boards and mooring')
}
export function skiff(mat: Material) {
  const b = new Build(),
    r = random(99)
  const pt = (f: number, s: number, h: number): Point => {
    const t = f * 2 - 1
    return [
      t * (1.88 + 0.27 * h),
      0.12 * t * t - 0.16 + h * (0.51 + 0.06 * t ** 4),
      s * (1 - t * t) * (0.435 + h * 0.29),
    ]
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 24; i++) {
      const u = i / 24,
        v = (i + 1) / 24
      for (let j = 0; j < 5; j++) {
        const t = j / 5
        b.face(
          [pt(u, s, t), pt(v, s, t), pt(v, s, t + 0.2), pt(u, s, t + 0.2)],
          tint([0x342824, 0x1f363b, 0x356268, 0x52777c, 0xdac396][j], 0.92 + 0.09 * r()),
          wood,
        )
      }
      b.beam(pt(u, s, 1), pt(v, s, 1), 0.062, 0.06, 0xda9a50, wood)
      b.beam(pt(u, s, 0.793), pt(v, s, 0.793), 0.019, 0.018, 0xe0c698, metal)
      if (i % 3 === 0) b.beam(pt(u, s, 0.04), pt(u, s, 0.95), 0.05, 0.05, 0xa07753, wood)
    }
  }
  for (let i = 1; i < 18; i++) {
    const t = i / 18
    b.box(
      [(t - 0.5) * 3.76, 0.079, 0],
      [0.209, 0.064, 0.93 * (1 - (t * 2 - 1) ** 2)],
      tint(0xbe8354, 0.65 + 0.31 * r()),
      wood,
    )
  }
  for (const x of [-1.19, 0, 1.16])
    b.box([x, 0.288, 0], [0.296, 0.051, 1.23 * (1 - (x / 2.17) ** 2)], 0xb98150, wood)
  for (const s of [-1, 1]) {
    b.beam([-1.09, 0.42, 0.11 * s], [1.33, 0.39, 0.33 * s], 0.051, 0.051, 0xdda768, wood, true)
    b.box([1.46, 0.39, 0.36 * s], [0.52, 0.049, 0.14], 0xb8814b, wood, [0, -s * 0.1, 0])
  }
  const boat = b.mesh(mat, 'Clinker-built rowboat')
  boat.position.set(-3.25, 0, 6.78)
  return boat
}
