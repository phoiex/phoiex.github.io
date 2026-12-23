import { Group, type Material } from 'three'
import {
  Build,
  random,
  cos,
  sin,
  tau,
  PI,
  tint,
  wood,
  metal,
  lit,
  leather,
  leaf,
  type Point,
} from './build'
import { littleLibrary, lantern, type Bloom } from './lodge'
import { angle, origin, world, type Stop } from './interiorPlan'

const bronze = 0xc19853,
  char = 0x2d2925,
  oak = 0x976343,
  walnut = 0x62402b,
  green = 0x304a40
const up: Point = [-PI / 2, 0, 0]
export function frame(b: Build, x: number, y: number, w: number, h: number) {
  b.box([x, y, 0.043], [w + 0.05, h + 0.055, 0.066], 0x26170e, wood)
  b.box([x, y, 0.096], [w - 0.042, h - 0.042, 0.048], 0xe5d9bf, 0)
  for (const s of [-1, 1]) {
    b.box([x + s * (w / 2 - 0.031), y, 0.108], [0.071, h, 0.122], 0x473021, wood)
    b.box([x, y + s * (h / 2 - 0.031), 0.11], [w, 0.072, 0.129], 0x53321e, wood)
    b.box([x + s * (w / 2 - 0.076), y, 0.154], [0.009, h - 0.13, 0.01], bronze, metal)
    b.box([x, y + s * (h / 2 - 0.076), 0.154], [w - 0.142, 0.009, 0.01], bronze, metal)
  }
}
function uplight(b: Build, x: number, y: number) {
  b.box([x, y, 0.044], [0.172, 0.154, 0.078], char, metal)
  b.beam([x, y, 0], [x, y + 0.047, 0.333], 0.031, 0.031, bronze, metal, true)
  b.rod([x, y + 0.047, 0.356], 0.045, 0.045, 0.726, char, metal, [0, 0, PI / 2], 12)
  b.box([x, y + 0.005, 0.34], [0.675, 0.024, 0.043], 0xffde96, lit)
  for (const s of [-1, 1])
    b.rod([x + s * 0.365, y + 0.047, 0.356], 0.048, 0.048, 0.025, bronze, metal, [0, 0, PI / 2])
}
function cabinet(b: Build, width: number, h: number, depth: number, count: number) {
  const w = width / count
  b.box([0, h * 0.544, depth * 0.5], [width, h * 0.838, depth], walnut, wood)
  b.box([0, h - 0.029, depth * 0.49], [width + 0.058, 0.06, depth + 0.071], oak, wood)
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * w
    b.box([x, h * 0.533, depth + 0.011], [w - 0.022, h * 0.762, 0.039], 0x865939, wood)
    for (let j = -3; j <= 3; j++)
      b.box([x + j * w * 0.13, h * 0.533, depth + 0.038], [0.033, h * 0.73, 0.022], 0x6b432d, wood)
    b.rod([x, h * 0.76, depth + 0.058], 0.029, 0.026, 0.067, bronze, metal, [PI / 2, 0, 0])
  }
  for (const s of [-1, 1])
    for (const z of [0.1, depth - 0.076])
      b.box([s * (width / 2 - 0.12), 0.098, z], [0.064, 0.184, 0.066], char, metal, [
        0,
        0,
        s * 0.13,
      ])
}
function books(b: Build, x: number, y: number, z: number, n: number) {
  for (let i = 0; i < n; i++)
    b.group([x, y + 0.044 + i * 0.092, z], [0, sin(i * 1.4) * 0.22, 0], () => {
      b.box([0, 0, 0], [0.552, 0.07, 0.395], 0xead2a3)
      const c = [0x2c4b48, 0x7b3827, 0x52402d, 0x98643c][i % 4]
      for (const j of [-1, 1]) b.box([0, 0.04 * j, 0], [0.58, 0.012, 0.414], c, leather)
      b.box([0, 0, 0.196], [0.58, 0.088, 0.035], c, leather)
      for (const t of [-0.226, -0.199, 0.219])
        b.box([t, 0, 0.217], [0.013, 0.074, 0.009], bronze, metal)
    })
}
function camera(b: Build) {
  b.group([0, 0.803, 0.365], [0, -0.16, 0], () => {
    b.box([0, 0.142, 0], [0.509, 0.282, 0.151], 0x252322, leather)
    b.box([0, 0.284, 0], [0.523, 0.061, 0.17], 0xb3a78d, metal)
    b.box([-0.02, 0.324, 0], [0.162, 0.083, 0.145], 0x746b58, metal)
    b.box([-0.023, 0.313, 0.089], [0.081, 0.04, 0.014], 0x201914, metal)
    for (const i of [-1, 1]) {
      b.rod([i * 0.198, 0.329, 0], 0.043, 0.044, 0.05, 0x433b33, metal)
      b.rod([i * 0.198, 0.361, 0], 0.035, 0.036, 0.013, bronze, metal)
    }
    for (let i = 0; i < 8; i++)
      b.rod(
        [0, 0.144, 0.094 + i * 0.026],
        i % 2 ? 0.13 : 0.134,
        0.136,
        0.031,
        i === 1 || i === 6 ? 0x9e8f75 : char,
        metal,
        [PI / 2, 0, 0],
        20,
      )
    b.ring([0, 0.144, 0.293], 0.106, 0.009, 0x978666, metal)
    b.ball([0, 0.144, 0.295], [0.097, 0.097, 0.029], 0x102830, metal)
    b.ball([-0.033, 0.192, 0.318], [0.021, 0.012, 0.006], 0x9dabb1, metal)
    b.rope(
      28,
      (t) => [0.25 + 0.41 * sin(PI * t), 0.255 * (1 - t) ** 2 + 0.028, 0.38 * t],
      0.024,
      0x593125,
      leather,
    )
  })
}
export function pottery(b: Build, x: number, y: number, z: number, size: number) {
  const r = random(198)
  b.group(
    [x, y, z],
    [0, 0, 0],
    () => {
      b.lathe(
        [0, 0, 0],
        [
          [0.085, 0],
          [0.167, 0.045],
          [0.221, 0.247],
          [0.211, 0.333],
          [0.069, 0.484],
          [0.07, 0.529],
          [0.058, 0.523],
        ],
        0x4f6760,
        0,
        [0, 0, 0],
        16,
      )
      for (let i = 0; i < 12; i++) {
        const d = (i * tau) / 12,
          l = 0.37 + r() * 0.28,
          h = 0.74 + r() * 0.91
        const at = (f: number): Point => [
          cos(d) * l * f,
          0.433 + (h - 0.433) * f,
          sin(d) * l * 0.48 * f,
        ]
        b.beam(at(0), at(1), 0.008, 0.014, 0x653f2a, wood)
        for (let k = 0; k < 7; k++) {
          const p = at(0.29 + 0.118 * k)
          p[0] += (k % 2 ? 1 : -1) * 0.043
          b.ball(
            p,
            [0.074, 0.029, 0.049],
            k % 4 === 0 ? 0xcf7846 : tint(0x788958, 0.73 + r() * 0.47),
            leaf,
            [r(), d, r() * 1.6 - 0.76],
            true,
          )
        }
      }
    },
    [size, size, size],
  )
}
// Place the same millwork, rangefinder, lights and three prints behind the
// sofa in the cutaway. Its first floor is shorter than the open study.
export function miniature(mat: Material, prints: Group, glow: Bloom) {
  const b = new Build(),
    group = new Group()
  const scale = 0.868
  const pos: Point = [0.23, 1.055, -7.343]
  group.scale.setScalar(scale)
  group.position.set(...pos)
  frameWall(b, ([x, y, z], size, alpha, col) =>
    glow(
      [
        pos[0] - (z - origin.wall[2]) * scale,
        pos[1] + y * scale,
        pos[2] + (x - origin.wall[0]) * scale,
      ],
      size * scale,
      alpha,
      col,
    ),
  )
  prints.rotation.y = -PI / 2
  prints.position.set(origin.wall[2], 0, -origin.wall[0])
  group.add(b.mesh(mat, 'North gable · miniature'), prints)
  return group
}
function frameWall(b: Build, glow: Bloom) {
  for (const i of [-1, 0, 1]) {
    const x = 1.982 * i
    frame(b, x, 1.967, 1.732, 1.392)
    uplight(b, x, 2.83)
    glow(world('wall', [x, 2.821, 0.354]), 0.701, 0.26)
  }
  b.group([0, 0, 0.031], [0, 0, 0], () => cabinet(b, 5.658, 0.796, 0.619, 7))
  books(b, -1.414, 0.805, 0.352, 2)
  books(b, 1.497, 0.802, 0.356, 1)
  camera(b)
  pottery(b, 2.56, 0.81, 0.297, 0.406)
  lantern(b, [-2.363, 0.803, 0.345], 0.81)
  glow(world('wall', [-2.363, 0.973, 0.422]), 1.12, 0.44)
  b.box([0.04, 0.799, 0.387], [0.733, 0.009, 0.47], 0x564437, leather)
}
// The clock high on the gable is in view on portrait screens and when
// looking up. All angles use Macau time, independent of the viewer's zone.
function regulator(mat: Material) {
  const dial = new Build(),
    group = new Group()
  group.position.set(0, 4.082, 7.621)
  group.rotation.y = PI
  const front: Point = [PI / 2, 0, 0]
  dial.rod([0, 0, 0.065], 0.457, 0.439, 0.132, 0x38251c, wood, front, 48)
  dial.ring([0, 0, 0.128], 0.417, 0.018, bronze, metal, [0, 0, 0], 48)
  dial.rod([0, 0, 0.134], 0.391, 0.391, 0.015, 0x20322d, 0, front, 48)
  for (let i = 0; i < 60; i++) {
    const a = (i * tau) / 60
    dial.box(
      [0.349 * sin(a), 0.349 * cos(a), 0.149],
      [i % 5 ? 0.005 : 0.017, i % 5 ? 0.024 : 0.068, 0.013],
      0xd8ac68,
      metal,
      [0, 0, -a],
    )
  }
  dial.rod([0, 0, 0.192], 0.029, 0.029, 0.023, bronze, metal, front)
  group.add(dial.mesh(mat, 'Brass clock'))
  const hands = [0.197, 0.306, 0.327].map((len, i) => {
    const h = new Build()
    h.box(
      [0, len * 0.36, 0.158 + i * 0.009],
      [[0.021, 0.014, 0.007][i], len * 1.26, 0.008],
      i === 2 ? 0xdd7144 : 0xd9b77b,
      metal,
    )
    const hand = h.mesh(mat, 'Hand')
    group.add(hand)
    return hand
  })
  let stamp = -1
  group.children[0].onBeforeRender = () => {
    const t = Math.trunc(Date.now() / 1000)
    if (t === stamp) return
    stamp = t
    const seconds = t + 8 * 3600
    hands.forEach((hand, i) => {
      hand.rotation.z = (-tau * (seconds % [43200, 3600, 60][i])) / [43200, 3600, 60][i]
      hand.updateMatrixWorld()
    })
  }
  return group
}
function shelves(b: Build, glow: Bloom) {
  b.group([0, 0, 0.011], [0, 0, 0], () => cabinet(b, 4.126, 0.732, 0.521, 5))
  for (const i of [-1, 1]) {
    const x = i * 1.094
    frame(b, x, 1.884, 1.34, 1.72)
    uplight(b, x, 2.901)
    glow(world('library', [x, 2.91, 0.35]), 0.664, 0.32)
  }
  // The reverse gable has its own jamb, paneled oak door and brass latch.
  const x = -3.124
  b.box([x, 1.328, 0.086], [1.27, 2.652, 0.117], 0x70482d, wood)
  for (let i = -3; i <= 3; i++)
    b.box([x + i * 0.177, 1.319, 0.151], [0.17, 2.614, 0.063], 0x7e5235, wood)
  for (const s of [-1, 1]) {
    b.box([x + s * 0.687, 1.338, 0.096], [0.102, 2.736, 0.192], char, wood)
    b.box([x + s * 0.521, 1.316, 0.205], [0.117, 2.52, 0.056], 0x583626, wood)
  }
  for (const y of [0.164, 1.293, 2.512]) b.box([x, y, 0.201], [1.168, 0.114, 0.064], 0x583626, wood)
  b.box([x, 2.685, 0.132], [1.474, 0.122, 0.202], 0x513220, wood)
  b.box([x + 0.436, 1.167, 0.23], [0.086, 0.192, 0.039], char, metal)
  b.ball([x + 0.436, 1.19, 0.275], [0.052, 0.053, 0.052], bronze, metal)
  b.rect([x, 1.98, 0.209], 0.735, 0.452, 0x204046, 7)
  b.group([3.008, 0.058, 0.082], [0, 0, 0], () => littleLibrary(b, 1.427, 6, 2.78, 0.423, 14))
  for (const s of [-1, 1])
    b.box([3.008 + s * 0.76, 1.436, 0.324], [0.073, 2.902, 0.516], walnut, wood)
  books(b, -1.771, 0.74, 0.23, 1)
  books(b, 1.76, 0.74, 0.253, 1)
  lantern(b, [0, 0.735, 0.296], 0.773)
  glow(world('library', [0, 0.941, 0.412]), 1.1, 0.48)
}
export function shell(mat: Material, shadeMat: Material, glow: Bloom) {
  const r = random(6772),
    b = new Build(),
    sh = new Build(),
    group = new Group()
  // Planks extend uninterrupted from sill to sill.
  for (let i = -19; i <= 19; i++) {
    b.box([i * 0.222, -0.035, 3.05], [0.221, 0.084, 9.4], tint(0x9b6843, 0.78 + r() * 0.32), wood)
    b.box([i * 0.222, 4.86, -1.542], [0.221, 1.792, 0.162], tint(0x81583d, 0.74 + r() * 0.26), wood)
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 22; i++) {
      b.box(
        [s * (i + 0.5) * 0.2, 5.326 - (i + 0.5) * 0.103, 3.06],
        [0.226, 0.107, 9.411],
        tint(0x936444, 0.68 + r() * 0.287),
        wood,
        [0, 0, -s * 0.476],
      )
    }
    for (const z of [-1.32, 0.795, 3.85, 5.581, 7.502]) {
      b.beam([0, 5.232, z], [s * 4.264, 3.018, z], 0.184, 0.173, 0x64412c, wood)
      b.beam([s * 4.3, 2.774, z], [s * 3.237, 3.512, z], 0.144, 0.148, 0x77482f, wood)
    }
    b.box([s * 4.198, 3.038, 3.052], [0.211, 0.242, 9.358], 0x543421, wood)
    b.box([s * 4.167, 2.925, 3.052], [0.035, 0.013, 8.914], 0xdba259, lit)
  }
  b.box([0, 5.145, 3.05], [0.243, 0.297, 9.334], 0x593826, wood)
  b.box([0, 4.043, -1.418], [8.54, 0.207, 0.191], 0x533424, wood)
  for (const wall of ['wall', 'library', 'hearth'] as Stop[]) {
    const width = wall === 'library' ? 8.55 : 9.624
    b.group(origin[wall], [0, angle(wall), 0], () => {
      for (let j = 0; j < (wall === 'library' ? 29 : 18); j++) {
        const y = 0.097 + j * 0.195
        const plank = (x: number, w: number) =>
          b.box([x, y, -0.077], [w, 0.193, 0.154], tint(0x935b3a, 0.77 + 0.3 * r()), wood)
        if (wall === 'hearth' && j >= 4 && j <= 14) {
          plank(-3.89, 1.92)
          plank(1.992, 5.74)
        } else plank(0, width)
      }
      b.box([0, 0.111, 0.041], [width, 0.211, 0.129], 0x462f21, wood)
      for (const x of [-4.124, 4.124])
        b.box([x, 1.528, 0.084], [0.219, 3.124, 0.277], 0x5d3d28, wood)
      b.box([0, 3.035, 0.042], [width, 0.184, 0.186], 0x5d3720, wood)
      if (wall === 'wall') frameWall(b, glow)
      if (wall === 'library') shelves(b, glow)
    })
    sh.group(origin[wall], [0, angle(wall), 0], () => {
      sh.rect([0, 0.013, 0.457], 7.992, 2.391, 0xeeeeee, 0, up)
      if (wall === 'wall')
        for (const x of [-2.36, -1.414, 0, 1.497, 2.56])
          sh.rect([x, 0.81, 0.357], 1.192, 0.74, 0xf0f0f0, 0, up)
      if (wall === 'library')
        for (const x of [-1.77, 0, 1.76]) sh.rect([x, 0.745, 0.281], 0.938, 0.597, 0xefefef, 0, up)
      if (wall === 'wall')
        for (const x of [-1.982, 0, 1.982]) sh.rect([x, 1.881, 0.014], 2.52, 2.15, 0xfefefe)
      if (wall === 'library')
        for (const x of [-1.094, 1.094]) sh.rect([x, 1.78, 0.014], 2.12, 2.53, 0xfefefe)
    })
  }
  // A woven runner. The inlay runs around the floor at all four stops.
  b.box([0, 0.013, 3.447], [5.51, 0.012, 4.767], 0x56302a, leather)
  for (const s of [-1, 1])
    for (const d of [0.063, 0.114, 0.299, 0.334]) {
      b.box([s * (2.754 - d), 0.021, 3.447], [0.018, 0.002, 4.767 - 2 * d], 0xe0ae72)
      b.box([0, 0.021, 3.447 + s * (2.383 - d)], [5.51 - 2 * d, 0.002, 0.018], 0xe0ae72)
    }
  for (let i = -9; i <= 9; i++)
    for (let j = -7; j <= 7; j++) {
      if ((i + j) % 2 !== 0) continue
      b.box([i * 0.249, 0.021, 3.447 + j * 0.253], [0.062, 0.002, 0.062], 0x9b6748, leather, [
        0,
        PI * 0.25,
        0,
      ])
    }
  group.add(
    regulator(mat),
    b.mesh(mat, 'Cabin · exposed purlins, picture mouldings and archive'),
    sh.mesh(shadeMat, 'Recesses and contact shadows'),
  )
  return group
}
