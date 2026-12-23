import { Euler, Group, Vector3, type Material } from 'three'
import {
  Build,
  PI,
  tau,
  sin,
  tint,
  random,
  abs,
  wood,
  metal,
  lit,
  velvet,
  leather,
  paper,
  light,
  leaf,
  type Point,
} from './build'
import { littleLibrary, hangingLamp, type Bloom } from './lodge'
import { forest } from './shore'

const brass = 0xcf9d57,
  ink = 0x183434,
  dark = 0x3d2a22
const up: Point = [-PI / 2, 0, 0]

function notebook(b: Build) {
  // Two curved text blocks with separate leaves, binding and a woven bookmark.
  b.group([0.146, 0.917, 0.585], [0, -0.092, 0], () => {
    b.box([0, 0, 0], [1.182, 0.024, 0.657], ink, leather)
    for (const s of [-1, 1]) {
      const surface = (x: number, z: number, level = 1): Point => [
        s * (0.002 + 0.565 * x),
        0.014 + 0.072 * level * (0.53 + 0.65 * sin(x * PI * 0.92) ** 0.56 - 0.18 * x),
        z * 0.314,
      ]
      for (let i = 0; i < 24; i++) {
        const t = i / 24,
          n = (i + 1) / 24
        b.face([surface(t, 1), surface(n, 1), surface(n, -1), surface(t, -1)], 0xddc294, velvet)
        for (let j = 0; j < 10; j++) {
          const a = j / 10,
            c = (j + 1) / 10
          b.face(
            [surface(t, 1, a), surface(n, 1, a), surface(n, 1, c), surface(t, 1, c)],
            j % 2 === 1 ? 0xb98e59 : 0xe8c88f,
            velvet,
          )
        }
        if (s < 0 && i >= 2 && i < 22) {
          const leafAt = (v: number, z: number): Point => {
            const q = surface(v, z)
            q[1] += 0.001
            return q
          }
          b.face(
            [leafAt(n, 0.52), leafAt(t, 0.52), leafAt(t, -0.68), leafAt(n, -0.68)],
            0xe4cca1,
            paper,
            [
              [(21 - i) / 20, 0],
              [(22 - i) / 20, 0],
              [(22 - i) / 20, 1],
              [(21 - i) / 20, 1],
            ],
          )
        }
      }
      b.face([surface(1, 1, 0), surface(1, -1, 0), surface(1, -1), surface(1, 1)], 0xb8956a)
      if (s > 0)
        for (let i = 0; i < 10; i++) {
          const z = -0.72 + i * 0.154
          b.rope(
            18,
            (t) => {
              const p = surface(0.12 + t * 0.732, z)
              p[1] += 0.001
              return p
            },
            0.0016,
            0xb39268,
            velvet,
          )
        }
    }
    b.beam([0.004, 0.038, 0.16], [0.005, 0.035, 0.327], 0.026, 0.004, 0xb77a3a, velvet)
    b.beam([0.005, 0.035, 0.327], [0.001, -0.021, 0.441], 0.026, 0.004, 0x905b27, velvet)
    b.group([0.334, 0.098, -0.004], [0.024, -0.77, 0.017], () => {
      b.rod([0, 0, 0], 0.023, 0.019, 0.46, 0x173338, metal, [PI / 2, 0, 0])
      for (const z of [0.11, 0.121, -0.205])
        b.rod([0, 0, z], 0.024, 0.024, 0.012, brass, metal, [PI / 2, 0, 0])
      b.rod([0, 0, 0.256], 0.002, 0.021, 0.057, brass, metal, [PI / 2, 0, 0])
      b.box([0, 0.025, -0.145], [0.012, 0.008, 0.15], brass, metal)
    })
  })
}
const base: Point = [0.24, 0.926, -0.342],
  yaw: Point = [0, -0.024, 0]
const hinge: Point = [0, 0.028, -0.353],
  tilt: Point = [-0.203, 0, 0]
const lcd: Point = [0, 0.394, 0.0265],
  displayWidth = 1.108,
  displayHeight = 0.681

// The keyboard projects farther towards us than the lid. The transition
// lands on the actual glass, independently of the larger click target.
export const displayCorners = [-1, 1].flatMap((sx) =>
  [-1, 1].map(
    (sy) =>
      new Vector3((sx * displayWidth) / 2, (sy * displayHeight) / 2, 0)
        .add(new Vector3(...lcd))
        .applyEuler(new Euler(...tilt))
        .add(new Vector3(...hinge))
        .applyEuler(new Euler(...yaw))
        .add(new Vector3(...base))
        .toArray() as Point,
  ),
)
function laptop(b: Build) {
  b.group(base, yaw, () => {
    b.box([0, 0, 0], [1.18, 0.046, 0.755], 0xc1b4a0, metal)
    b.box([0, 0.021, -0.082], [1.086, 0.012, 0.453], 0x302622, metal)
    for (let i = 0; i < 6; i++) {
      const wide = i === 5
      for (let j = 0; j < 14; j++) {
        if (wide && j > 3 && j < 9) continue
        const x = wide && j === 3 ? -1 : 0
        b.box(
          [x ? -0.074 : (j - 6.5) * 0.076, 0.035, -0.265 + 0.073 * i],
          [x ? 0.444 : 0.069, 0.014, 0.062],
          0x393535,
          metal,
        )
      }
    }
    b.box([0, 0.024, 0.256], [0.472, 0.005, 0.19], 0x736961, metal)
    b.box([0, 0.026, 0.256], [0.462, 0.005, 0.181], 0xc1b8ae, metal)
    b.group(hinge, tilt, () => {
      b.box([0, 0.389, 0], [1.18, 0.78, 0.034], 0xc6baa5, metal)
      b.box([0, 0.391, 0.014], [1.168, 0.752, 0.021], 0x222629)
      b.rect(lcd, displayWidth, displayHeight, 0x224c59, light)
      b.rod([0, 0.753, 0.025], 0.007, 0.007, 0.003, 0x406079, metal, [PI / 2, 0, 0], 8)
    })
  })
}
function readingLamp(b: Build, glow: Bloom) {
  const root: Point = [-1.47, 1.029, -0.33],
    elbow: Point = [-1.69, 1.594, -0.33],
    top: Point = [-1.182, 1.947, -0.33]
  b.lathe(
    [-1.47, 0.901, -0.33],
    [
      [0.1, 0],
      [0.213, 0],
      [0.214, 0.034],
      [0.174, 0.068],
      [0.045, 0.073],
      [0.044, 0.137],
    ],
    0x61554a,
    metal,
  )
  b.ring([-1.47, 0.921, -0.33], 0.213, 0.006, brass, metal, [PI / 2, 0, 0])
  for (const s of [-1, 1]) {
    b.beam(
      [root[0] + s * 0.026, root[1], root[2]],
      [elbow[0] + s * 0.026, elbow[1], elbow[2]],
      0.03,
      0.029,
      0x343534,
      metal,
    )
    b.beam(
      [elbow[0], elbow[1] + s * 0.034, elbow[2]],
      [top[0], top[1] + s * 0.034, top[2]],
      0.036,
      0.032,
      0x30332f,
      metal,
    )
  }
  for (const p of [root, elbow, top]) {
    b.rod(p, 0.059, 0.059, 0.064, 0x41372d, metal, [PI / 2, 0, 0])
    b.rod(p, 0.027, 0.027, 0.086, brass, metal, [PI / 2, 0, 0])
  }
  b.rope(
    24,
    (t) => [-1.18 + 0.126 * t, 1.965 + 0.173 * sin(PI * t) - 0.09 * t, -0.33],
    0.012,
    dark,
    leather,
  )
  b.group([-1.05, 1.68, -0.28], [-0.17, 0, 0.46], () => {
    b.lathe(
      [0, 0, 0],
      [
        [0.036, 0.34],
        [0.079, 0.327],
        [0.08, 0.255],
        [0.098, 0.21],
        [0.17, 0.182],
        [0.231, 0.021],
        [0.23, 0],
        [0.222, 0],
        [0.148, 0.163],
        [0.01, 0.201],
      ],
      0x314339,
      metal,
      [0, 0, 0],
      16,
    )
    b.ring([0, 0.005, 0], 0.23, 0.009, brass, metal, [PI / 2, 0, 0])
    b.rod([0, 0.047, 0], 0.2, 0.215, 0.067, 0xffd77b, lit)
    b.ball([0, 0.014, 0], [0.091, 0.088, 0.094], 0xfffac8, lit)
  })
  glow([-1.034, 1.607, -0.173], 1.196, 0.48, 0xffad46)
}

export function studio(mat: Material, shadeMat: Material, glassMat: Material, glow: Bloom) {
  const group = new Group(),
    b = new Build(),
    shade = new Build(),
    glass = new Build(),
    r = random(33)
  const occlude = (x: number, z: number, w: number, h: number, y = 0.904) =>
    shade.rect([x, y, z], w, h, 0xfafafa, 0, up)
  // Raked rafters, window casings and the library under the eaves.
  for (let i = -25; i <= 25; i++) {
    const x = i * 0.227
    const edge = abs(x) > 2.45
    if (edge) b.box([x, 2, -1.547], [0.225, 4, 0.161], tint(0x906446, 0.77 + r() * 0.28), wood)
    b.box([x, 0.237, -1.547], [0.225, 0.47, 0.16], 0x774829, wood)
  }
  for (const s of [-1, 1]) {
    b.box([2.46 * s, 2.19, -1.357], [0.164, 4.51, 0.308], 0x6c4832, wood)
    for (const x of [0.83, 1.801]) b.box([x * s, 2.15, -1.533], [0.07, 3.91, 0.14], 0x76452d, wood)
    b.beam([0, 4.148, -1.24], [s * 4.23, 0.41, -1.24], 0.252, 0.21, 0x5c3829, wood)
  }
  for (const y of [0.481, 2.914, 3.567]) b.box([0, y, -1.493], [5, 0.089, 0.208], 0x64402c, wood)
  b.box([0, 0.516, -1.314], [5.12, 0.085, 0.481], 0x95694c, wood)
  glass.rect([0, 2.17, -1.616], 4.86, 3.441, 0xe2f1ff)
  b.group([-3.39, 0.052, -1.362], [0, 0, 0], () => littleLibrary(b, 1.43, 4, 1.63, 0.345, 86))
  hangingLamp(b, -2.944, 2.157, -0.63, 1.83, 0.62)
  glow([-2.944, 2.1, -0.63], 1.76, 0.68)
  // Continuous grain top with a brass inlay and cut front arris.
  for (const s of [-1, 1])
    for (const j of [-1, 1]) b.box([1.86 * s, 0.407, 0.76 * j], [0.093, 0.824, 0.119], dark, wood)
  b.box([0, 0.756, 0], [4.155, 0.182, 1.832], 0x664028, wood)
  b.box([0, 0.786, 0.923], [4.13, 0.009, 0.013], brass, metal)
  for (let i = 0; i < 9; i++)
    b.box(
      [0, 0.856, (i - 4) * 0.217],
      [4.26, 0.088, 0.216],
      tint(0xb07851, 0.92 + 0.12 * r()),
      wood,
    )
  b.box([0, 0.863, 0.976], [4.225, 0.057, 0.018], 0x91613e, wood)
  notebook(b)
  laptop(b)
  readingLamp(b, glow)
  occlude(0.24, -0.319, 2.42, 1.56)
  occlude(-1.455, -0.324, 0.91, 0.7)
  occlude(0.16, 0.595, 1.97, 1.012)
  occlude(1.075, 0.18, 0.733, 0.58)
  // Teacup, books and a small juniper cutting in a stoneware vase.
  b.lathe(
    [1.04, 0.901, 0.18],
    [
      [0.055, 0],
      [0.117, 0],
      [0.135, 0.074],
      [0.146, 0.272],
      [0.14, 0.278],
      [0.132, 0.274],
      [0.124, 0.063],
      [0.06, 0.031],
    ],
    0x789794,
    0,
    [0, 0, 0],
    18,
  )
  b.ring([1.187, 1.04, 0.175], 0.087, 0.022, 0x718783)
  b.rod([1.04, 1.15, 0.18], 0.135, 0.13, 0.007, 0x5a2f17)
  for (let i = 0; i < 3; i++) {
    b.group([-0.838, 0.93 + 0.072 * i, 0.138], [0, -0.236 + i * 0.162, 0], () => {
      b.box([0, 0, 0], [0.491, 0.06, 0.345], 0xefd2a2)
      for (const y of [-0.032, 0.032])
        b.box([0, y, 0], [0.51, 0.008, 0.362], [ink, 0x9a6333, 0x50403a][i], leather)
      b.box([-0.247, 0, 0], [0.02, 0.07, 0.37], dark, leather)
    })
  }
  occlude(-0.838, 0.14, 1, 0.81)
  b.lathe(
    [1.574, 0.903, -0.62],
    [
      [0.1, 0],
      [0.141, 0.042],
      [0.148, 0.238],
      [0.064, 0.314],
      [0.055, 0.395],
      [0.048, 0.395],
    ],
    0xdfc7a4,
  )
  occlude(1.592, -0.611, 0.66, 0.613)
  for (let i = 0; i < 9; i++) {
    const x = 1.577 + (r() - 0.51) * 0.76,
      z = -0.61 + (r() - 0.49) * 0.59,
      h = 1.56 + r() * 0.67
    b.beam([1.57, 1.26, -0.62], [x, h, z], 0.008, 0.012, 0x82563c, wood)
    for (let j = 0; j < 11; j++) {
      const f = j / 17 + 0.41
      b.ball(
        [1.57 + (x - 1.57) * f, 1.263 + (h - 1.26) * f, -0.62 + (z + 0.62) * f],
        [0.036, 0.09, 0.014],
        tint(0x92a177, 0.59 + 0.57 * r()),
        leaf,
        [r(), r() * tau, r() * 2 - 1],
        true,
      )
    }
  }
  group.add(
    b.mesh(mat, 'Studio · walnut, brass and linen'),
    shade.mesh(shadeMat, 'Desk shadows'),
    glass.mesh(glassMat, 'Window'),
  )
  group.add(
    forest(mat, [
      [-7.7, -4, -7.1, 10.5],
      [-6.18, -4, -8, 6.6],
      [6.5, -4, -8.3, 8.8],
      [5.3, -4, -7, 6.1],
      [7.81, -4, -9, 8.8],
    ]),
  )
  return group
}
