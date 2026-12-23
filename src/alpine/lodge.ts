import { Group, type Material } from 'three'
import {
  Build,
  PI,
  random,
  tint,
  wood,
  snow,
  metal,
  lit,
  leather,
  paper,
  light,
  type Point,
} from './build'

const ebony = 0x4f392e,
  planks = 0xb77947,
  cedar = 0xa06237,
  brass = 0xe0ac63,
  zinc = 0x525054
const shades = [
  0xb07a49, 0x874133, 0x967741, 0x293b39, 0x544639, 0x344854, 0x805438, 0x61524b, 0x8c6f49,
  0xede1b2,
]
export type Bloom = (p: Point, size: number, intensity: number, c?: number) => void

export function littleLibrary(
  b: Build,
  width: number,
  rows: number,
  height: number,
  depth: number,
  seed = 5,
) {
  const r = random(seed),
    d = depth
  b.box([0, height / 2, 0], [width, height, 0.036], 0x402c28, wood)
  for (let j = 0; j <= rows; j++) {
    const y = (j * height) / rows
    b.box([0, y, d * 0.49], [width + 0.08, 0.045, d], 0x976743, wood)
    if (j === rows) break
    let x = -width / 2 + 0.04
    while (x < width / 2 - 0.08) {
      const tw = 0.027 + r() * 0.064,
        h = (height / rows) * (0.49 + 0.38 * r())
      const lean = r() < 0.11 && x < width / 2 - 0.32
      if (lean) x += 0.074
      const c = shades[Math.floor(r() * shades.length)]
      b.group(
        [x + tw / 2, y + 0.018 + h / 2, d * 0.55 + r() * 0.04],
        [0, 0, lean ? 0.2 : 0],
        () => {
          b.box([0, 0, 0], [tw * 0.975, h, d * 0.78], c, leather)
          if (r() > 0.32)
            b.box([0, h * 0.24, d * 0.395], [tw * 0.86, 0.009, 0.008], 0xdbb773, metal)
          if (r() > 0.63) b.box([0, -h * 0.29, d * 0.395], [tw * 0.9, 0.005, 0.007], 0xe1cb9e)
        },
      )
      x += tw + 0.004 + (lean ? 0.04 : 0)
      if (r() > 0.942) x += 0.15
    }
  }
  for (const s of [-1, 1])
    b.box([s * width * 0.5, height * 0.5, d * 0.42], [0.055, height + 0.07, d * 1.04], cedar, wood)
}
export function hangingLamp(
  b: Build,
  x: number,
  y: number,
  z: number,
  drop: number,
  scale: number,
) {
  b.beam([x, y, z], [x, y + drop, z], 0.018, 0.018, ebony, metal, true)
  b.group(
    [x, y, z],
    [0, 0, 0],
    () => {
      b.lathe(
        [0, 0, 0],
        [
          [0.025, 0.32],
          [0.09, 0.31],
          [0.1, 0.23],
          [0.23, 0.16],
          [0.34, 0.04],
          [0.35, 0],
          [0.32, -0.03],
          [0.1, 0.2],
        ],
        0x936137,
        metal,
      )
      b.rod([0, -0.015, 0], 0.33, 0.32, 0.024, 0xffcf72, lit)
      b.ball([0, -0.056, 0], [0.106, 0.097, 0.106], 0xfff5c6, lit)
    },
    [scale, scale, scale],
  )
}
export function lantern(b: Build, p: Point, size = 1) {
  b.group(
    p,
    [0, 0, 0],
    () => {
      b.rod([0, 0.03, 0], 0.16, 0.17, 0.06, ebony, metal, [0, 0, 0], 8)
      b.rod([0, 0.243, 0], 0.108, 0.13, 0.39, 0xffc257, lit, [0, 0, 0], 8)
      b.rod([0, 0.5, 0], 0.06, 0.185, 0.15, 0x835331, metal, [0, 0, 0], 8)
      b.ring([0, 0.612, 0], 0.058, 0.013, brass, metal)
      for (const i of [-1, 1])
        for (const j of [-1, 1])
          b.box([i * 0.087, 0.235, j * 0.087], [0.02, 0.416, 0.02], 0x6c4a2d, metal)
      b.rod([0, 0.201, 0], 0.085, 0.085, 0.23, 0xfff9dd, lit)
    },
    [size, size, size],
  )
}

function rooms(b: Build, glow: Bloom) {
  // The mezzanine is open to the west stair. A clear sightline to the fireplace
  // runs from the boat, across the threshold and through the glass.
  const r = random(2026)
  b.box([0, 0.84, -3.72], [7.57, 0.34, 7.61], ebony, wood)
  for (let i = 0; i < 25; i++)
    b.box(
      [(i - 12) * 0.3, 1.026, -3.74],
      [0.295, 0.052, 7.55],
      tint(planks, 0.8 + r() * 0.25),
      wood,
    )
  for (let i = 0; i < 29; i++) {
    const h = 7.85 - Math.abs(i - 14) * 0.275 * 1.34
    b.box(
      [(i - 14) * 0.267, 1 + h * 0.5, -7.46],
      [0.263, h, 0.2],
      tint(cedar, 0.77 + r() * 0.31),
      wood,
    )
  }
  for (let i = 0; i < 24; i++) {
    const small = i < 4
    b.box(
      [(i - 11.5) * 0.297, 4.03, small ? -2.02 : -3.69],
      [0.297, 0.16, small ? 3.65 : 7.22],
      tint(planks, 0.81 + r() * 0.23),
      wood,
    )
  }
  b.box([0, 3.89, -0.16], [7.52, 0.32, 0.27], 0x694126, wood)
  b.box([0, 4.08, -0.185], [7.55, 0.044, 0.25], 0xb78753, wood)
  b.box([0, 3.74, -0.69], [5.18, 0.042, 0.04], 0xffba59, lit)
  // Oak steps, iron stringers and the balcony rail.
  for (let i = 0; i < 13; i++)
    b.box([-3.0, 1.16 + i * 0.237, -7.05 + i * 0.266], [1.07, 0.097, 0.28], planks, wood)
  for (const x of [-3.38, -2.64]) {
    b.beam([x, 1.05, -7.23], [x, 4, -3.91], 0.11, 0.112, ebony, wood)
    b.beam([x, 1.93, -7.23], [x, 4.88, -3.91], 0.052, 0.052, ebony, metal)
  }
  for (let i = 0; i <= 16; i++) {
    const x = (i - 8) * 0.39
    b.box([x, 4.545, -0.55], [0.029, 0.85, 0.029], ebony, metal)
  }
  b.box([0, 4.97, -0.55], [6.31, 0.075, 0.075], cedar, wood)
  // Upstairs bed with folded merino blanket and two pillows.
  b.box([0.15, 4.33, -4.38], [3, 0.38, 3.31], 0x784932, wood)
  b.box([0.15, 4.64, -4.38], [2.89, 0.31, 3.18], 0xdcc5a8)
  b.box([0.15, 4.82, -3.92], [2.956, 0.14, 2.32], 0x67817b)
  b.box([0.15, 4.91, -3.17], [2.979, 0.11, 0.82], 0xa85638, leather)
  for (const z of [-2.9, -2.97, -3.39]) b.box([0.15, 4.973, z], [2.98, 0.01, 0.033], 0xedd097)
  for (const s of [-1, 1]) {
    b.ball([0.15 + s * 0.68, 4.91, -5.47], [0.637, 0.18, 0.414], 0xffedcb)
    b.box([0.15 + s * 1.77, 4.4, -5.41], [0.56, 0.57, 0.52], cedar, wood)
    lantern(b, [0.15 + s * 1.77, 4.69, -5.41], 0.96)
    glow([0.15 + s * 1.77, 4.9, -5.41], 1.9, 0.53)
  }
  // A wool runner, brass-framed print and a small chest at the foot of the bed.
  b.box([0.18, 4.125, -3.922], [4.17, 0.029, 4.68], 0x344b45, leather)
  for (const side of [-1, 1]) {
    for (const k of [0, 0.043, 0.16])
      b.box([0.18, 4.142, -3.922 + side * (2.27 - k)], [4.11, 0.006, 0.017], 0xb18655)
    for (let i = 0; i < 31; i++)
      b.box([-1.8 + i * 0.131, 4.131, -3.922 + side * 2.394], [0.04, 0.009, 0.128], 0xb99b75)
    for (const k of [0, 0.04])
      b.box([0.18 + side * (1.97 - k), 4.142, -3.922], [0.016, 0.005, 4.48], 0xbe8a52)
    // Headboard slats with arched cushions and a rib along the selvedge.
    b.box([0.148 + side * 0.75, 4.81, -6.068], [1.482, 1.198, 0.128], 0x784b36, wood)
    for (let j = 0; j < 5; j++)
      b.box([0.144 + side * (0.123 + j * 0.302), 4.976, -6], [0.037, 0.813, 0.027], 0xbd8952, wood)
    b.box([0.148 + side * 1.533, 4.684, -3.911], [0.042, 0.433, 2.197], 0x476258, leather)
    b.box([0.148 + side * 1.557, 4.599, -3.201], [0.042, 0.811, 0.793], 0x983d27, leather)
    for (const k of [0.065, 0.163, 0.448])
      b.box([0.147 + side * 1.584, 4.599, -2.828 - k], [0.034, 0.81, 0.026], 0xebc27c)
  }
  b.box([0, 6.26, -7.314], [1.76, 1.12, 0.091], brass, metal)
  b.rect([0, 6.26, -7.26], 1.648, 1.027, 0xe6d9b7, paper)
  b.box([0.21, 4.337, -2.126], [1.737, 0.378, 0.64], 0x603624, leather)
  b.box([0.21, 4.574, -2.126], [1.765, 0.091, 0.67], 0x92492d, leather)
  for (const x of [-0.43, 0.846]) {
    b.box([x, 4.63, -2.123], [0.068, 0.018, 0.656], brass, metal)
    b.box([x, 4.36, -1.797], [0.068, 0.448, 0.02], brass, metal)
  }
  // A reading nook and warm recessed lights downstairs.
  b.group([-3.56, 1.075, -1.98], [0, PI / 2, 0], () => littleLibrary(b, 2.27, 5, 2.18, 0.337))
  // The photography installation on the north gable is shared with
  // the full-size room. Leave the north wall clear behind the sofa.
  b.box([-0.64, 1.07, -2.17], [3.48, 0.027, 2.12], 0xa55e42, leather)
  b.box([-1.09, 1.33, -3.21], [2.72, 0.46, 1.03], 0xd29861)
  b.box([-1.09, 1.73, -3.62], [2.78, 0.94, 0.3], 0xbe8051)
  for (const x of [-2.29, 0.11]) b.box([x, 1.622, -3.18], [0.35, 0.55, 1.1], 0xb98555)
  for (let i = 0; i < 3; i++) {
    const x = -1.92 + i * 0.84
    b.box([x, 1.614, -3.08], [0.812, 0.2, 0.75], 0xb9946f)
    b.ball([x, 1.939, -3.35], [0.44, 0.349, 0.18], i === 0 ? 0x4c6a64 : 0xb59e7c)
  }
  for (const i of [-1, 1])
    for (const j of [-1, 1])
      b.rod([-0.59 + i * 0.45, 1.262, -1.79 + j * 0.31], 0.047, 0.032, 0.4, ebony)
  b.rod([-0.59, 1.49, -1.79], 0.786, 0.775, 0.083, planks, wood)
  b.box([-0.79, 1.558, -1.73], [0.47, 0.074, 0.32], 0x21443f, 0, [0, 0.24, 0])
  b.rod([-0.238, 1.65, -1.58], 0.11, 0.075, 0.23, 0xf3d9c5)
  // A small desk beyond the stove, facing the east window.
  for (const x of [2.52, 3.32])
    for (const z of [-5.47, -3.25]) b.box([x, 1.514, z], [0.071, 0.966, 0.071], ebony, wood)
  b.box([2.925, 2.037, -4.349], [1.041, 0.106, 2.457], 0x9d5b33, wood)
  b.group([2.946, 2.116, -4.736], [0, -0.389, 0], () => {
    b.box([0, 0, 0.245], [0.884, 0.038, 0.534], 0xd2c8b1, metal)
    b.box([0, 0.024, 0.178], [0.79, 0.019, 0.271], 0x342f2b, metal)
    b.box([0, 0.291, 0], [0.88, 0.567, 0.042], 0x5e5950, metal, [-0.168, 0, 0])
    b.rect([0, 0.294, 0.031], 0.816, 0.492, 0x284c55, light, [-0.168, 0, 0])
  })
  for (let i = 0; i < 3; i++)
    b.box(
      [2.907, 2.138 + 0.082 * i, -3.632],
      [0.439, 0.082, 0.549],
      [0xf4d5a5, 0x35524e, 0xb7804d][i],
      leather,
      [0, i * 0.19, 0],
    )
  lantern(b, [3.08, 2.09, -5.267], 0.88)
  glow([3.05, 2.287, -5.273], 1.533, 0.72)
  for (const x of [1.653, 2.183])
    for (const z of [-4.947, -4.247]) b.box([x, 1.285, z], [0.054, 0.442, 0.054], ebony, wood)
  b.box([1.917, 1.572, -4.592], [0.676, 0.183, 0.79], 0x476559, leather)
  b.box([1.569, 1.924, -4.59], [0.106, 0.822, 0.826], 0x824a2a, wood, [0, 0, 0.117])
  // Hearth and log store, freestanding flue.
  b.box([2.51, 1.12, -1.94], [1.79, 0.13, 1.9], 0x635c55)
  b.box([2.46, 1.77, -1.85], [1.16, 1.18, 1.08], 0x363136, metal)
  b.box([2.46, 1.798, -1.298], [0.919, 0.74, 0.04], 0xee6622, lit)
  b.box([2.46, 2.38, -1.85], [1.24, 0.1, 1.16], 0x413b34, metal)
  for (let i = 0; i < 11; i++)
    b.ball(
      [2.094 + i * 0.072, 1.592, -1.271],
      [0.105, 0.243 + r() * 0.245, 0.037],
      i % 2 ? 0xffdf76 : 0xffa232,
      lit,
      [0, 0, 0.24 - r() * 0.48],
      true,
    )
  b.rod([2.46, 3.12, -1.85], 0.175, 0.18, 1.49, 0x373334, metal)
  for (let i = 0; i < 9; i++)
    b.rod(
      [1.519 + (i % 3) * 0.193, 1.223 + Math.floor(i / 3) * 0.19, -1.813],
      0.095,
      0.093,
      0.659,
      planks,
      wood,
      [PI / 2, 0, 0],
      8,
    )
  glow([2.46, 1.68, -1.12], 3.2, 0.82)
  glow([2.46, 1.69, -1.12], 0.91, 1.15, 0xffb335)
  for (const [x, y, z, drop, scale] of [
    [-0.68, 2.91, -1.97, 0.94, 1.03],
    [0.15, 6.39, -2.44, 2.13, 1.47],
    [-1.38, 5.81, -1.886, 0.92, 0.71],
    [1.82, 2.525, -5.47, 1.4, 0.73],
  ]) {
    hangingLamp(b, x, y, z, drop, scale)
    glow([x, y - 0.095, z], 2.8 * scale, 0.71)
    glow([x, y - 0.08, z], 0.62 * scale, 0.91, 0xffde9b)
  }
}
export function lodge(mat: Material, glassMat: Material, shadeMat: Material, glow: Bloom) {
  const main = new Group(),
    frame = new Build(),
    glass = new Build(),
    roof = new Build(),
    cap = new Build()
  const r = random(123)
  rooms(frame, glow)
  // Ambient occlusion footprints on the two decks, under the furniture.
  const cover = new Build()
  const shadow = (x: number, y: number, z: number, w: number, h: number) => {
    cover.rect([x, y, z], w, h, 0xe0e0e0, 0, [-PI / 2, 0, 0])
  }
  shadow(2.46, 1.055, -1.901, 2.71, 3.21)
  shadow(-0.653, 1.087, -1.822, 2.48, 2.196)
  shadow(-1.135, 1.088, -3.198, 4.293, 2.112)
  shadow(1.85, 1.058, -4.586, 1.816, 1.942)
  shadow(2.83, 1.056, -4.268, 1.692, 4.671)
  shadow(0.2, 4.149, -2.18, 2.98, 1.31)
  for (const s of [-1, 1]) {
    shadow(0.15 + s * 1.79, 4.151, -5.41, 1.25, 1.17)
    shadow(s * 3.33, 1.022, 1.204, 1.831, 2.201)
  }
  main.add(cover.mesh(shadeMat, 'Floor shadows'))
  for (let i = 0; i < 8; i++)
    frame.box([0, 0.537, -0.5 - i * 0.941], [7.46, 0.429, 0.932], 0x514d49)
  for (let i = 0; i < 9; i++)
    frame.box([-3.31 + i * 0.825, 0.492, 0.046], [0.821, 0.584, 0.226], 0x635b56)
  const pitch = Math.atan(1.34),
    rise = 8.91
  for (const sign of [-1, 1]) {
    const side = sign > 0 ? cap : frame
    const panel = sign > 0 ? roof : frame
    // Gable frame, eaves and recessed reveal with a second inner fascia.
    for (const z of [0.65, 0.2, -2.48, -5.17, -7.54]) {
      const front = z > 0.45
      ;(sign > 0 && !front ? panel : frame).beam(
        [0, rise, z],
        [sign * 4.258, 3.205, z],
        front ? 0.253 : 0.179,
        front ? 0.246 : 0.173,
        front ? 0x99603b : 0x6f452c,
        wood,
      )
    }
    for (let i = 0; i < 12; i++) {
      const x = sign * (i + 0.44) * 0.32
      side.box([x, 1.075 + r() * 0.012, -0.11], [0.31, 0.039, 0.22], 0x85624a, wood)
      if (i > 8)
        frame.box([x, 2.51, -0.081], [0.312, 2.941, 0.25], tint(cedar, 0.81 + 0.28 * r()), wood)
    }
    for (let i = 0; i < 28; i++) {
      const z = -(i + 0.63) * 0.265
      if (z < -2.18 && z > -5.713) {
        side.box([sign * 3.735, 1.4, z], [0.18, 0.927, 0.253], planks, wood)
        if (i % 4 === 1) side.box([sign * 3.729, 2.72, z], [0.16, 1.78, 0.068], ebony, wood)
        continue
      }
      side.box([sign * 3.735, 2.44, z], [0.187, 3.21, 0.254], tint(cedar, 0.75 + 0.36 * r()), wood)
    }
    for (const z of [-0.13, -2.11, -5.67, -7.41])
      side.box([sign * 3.766, 2.432, z], [0.211, 3.15, 0.151], ebony, wood)
    side.box([sign * 3.72, 1.85, -3.87], [0.26, 0.116, 3.683], 0xb97b43, wood)
    side.box([sign * 3.665, 3.902, -3.83], [0.34, 0.29, 8.19], ebony, wood)
    frame.box([sign * 3.329, 2.55, 0.071], [0.448, 0.145, 0.345], 0x46372e, metal)
    lantern(frame, [sign * 3.329, 2.62, 0.153], 0.9)
    glow([sign * 3.329, 2.85, 0.348], 2.6, 0.78)
    glow([sign * 3.329, 2.85, 0.33], 0.72, 0.86, 0xffc170)
    // Snow sits above standing seams, with irregularly loaded edges.
    panel.group([sign * 2.23, 5.924, -3.58], [0, 0, -sign * pitch], () => {
      panel.box([0, 0.15, 0], [7.87, 0.22, 8.922], ebony, wood)
      panel.box([0, 0.29, 0], [7.955, 0.078, 9.04], 0x43515a, metal)
      for (let i = 0; i <= 18; i++) {
        const z = -4.46 + i * 0.49
        panel.box([0, 0.341, z], [7.94, 0.062, 0.037], 0x7e8e9b, metal)
        panel.box([0, 0.018, z], [7.793, 0.045, 0.477], tint(0x8d552f, 0.79 + r() * 0.27), wood)
        panel.box(
          [0, 0.388, z],
          [7.89, 0.116 + r() * 0.11, 0.49],
          tint(0xffffff, 0.936 + r() * 0.056),
          snow,
        )
      }
      panel.box([0, 0.391, 4.399], [7.93, 0.16, 0.232], 0xf4f9ff, snow)
      for (let j = 0; j < 38; j++) {
        panel.ball(
          [(j - 18.5) * 0.2, 0.414, 4.47],
          [0.187 + r() * 0.14, 0.038 + r() * 0.092, 0.095],
          0xf5f9fc,
          snow,
          [0, 0, 0],
          true,
        )
        panel.ball(
          [sign * 3.855, 0.386, -4.32 + j * 0.23],
          [0.23, 0.127 + r() * 0.058, 0.27],
          0xe3edf3,
          snow,
          [0, 0, 0],
          true,
        )
      }
      panel.box([0, 0.113, 4.465], [7.83, 0.146, 0.04], 0x945e38, wood)
      panel.box([-sign * 0.246, 0.012, 4.103], [6.49, 0.032, 0.035], 0xffb957, lit)
    })
    for (let j = 0; j < 22; j++) {
      const z = -4.5 + r() * 5.1,
        h = 0.05 + r() ** 3 * 0.38
      panel.rod([sign * 4.768, 2.96 - h * 0.5, z], 0.028, 0.002, h, 0xc1d9ed, snow, [0, 0, 0], 5)
    }
  }
  for (let i = -2; i <= 2; i++) {
    const x = i * 1.367,
      h = 3.78 - 1.044
    if (i !== 0) {
      frame.box([x, 1.044 + h / 2, 0.046], [0.108, h, 0.136], 0x513429, wood)
      const ht = rise - Math.abs(x) * 1.34 - 4
      frame.box([x, 4 + ht * 0.5, 0.066], [0.127, ht, 0.144], ebony, wood)
    }
  }
  for (const y of [5.006, 6.53]) {
    const span = (rise - y) / 1.34
    frame.box([0, y, 0.044], [span * 2, 0.113, 0.12], ebony, wood)
  }
  frame.box([0, 6.46, 0.03], [0.148, 4.905, 0.178], 0x68422f, wood)
  frame.box([0, 3.42, 0.026], [5.65, 0.09, 0.129], ebony, wood)
  frame.box([0, 1.15, 0.026], [5.69, 0.125, 0.098], 0x835b41, wood)
  const doors = [-1, 1].map((s) => {
    const leaf = new Group(),
      stiles = new Build(),
      clear = new Build()
    const x = -s * 0.661
    leaf.position.set(1.31 * s, 1.16, 0.04)
    stiles.box([2 * x, 0.5 * 2.246, 0], [0.067, 2.246, 0.122], ebony, wood)
    for (const y of [0.063, 2.18]) stiles.box([x, y, 0.016], [1.32, 0.073, 0.097], ebony, wood)
    for (const y of [0.86, 1.233])
      stiles.box([x * 1.831, y, 0.079], [0.043, 0.041, 0.159], brass, metal)
    stiles.box([x * 1.831, 1.04, 0.135], [0.039, 0.471, 0.047], brass, metal)
    clear.rect([x, 1.093, 0.01], 1.295, 2.171, 0xe3eff5)
    glass.rect([2.075 * s, 2.397, 0.01], 1.409, 2.658, 0xe3eff5)
    leaf.add(stiles.mesh(mat, 'Entry stiles'), clear.mesh(glassMat, 'Door pane'))
    main.add(leaf)
    return leaf
  })
  glass.rect([0, 3.604, 0], 2.72, 0.35, 0xe3eff5)
  glass.face(
    [
      [-3.55, 4.03, 0],
      [3.55, 4.03, 0],
      [0, 8.82, 0],
    ],
    0xdaf4ff,
  )
  // A stone stack, copper flashing and a snow bonnet.
  for (let i = 0; i < 9; i++)
    roof.box(
      [2.43, 5.92 + i * 0.287, -1.856],
      [0.746, 0.29, 0.793],
      tint(0x6a6361, 0.84 + 0.25 * r()),
    )
  roof.box([2.43, 8.49, -1.856], [0.92, 0.17, 0.91], zinc, metal)
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      roof.box([2.43 + 0.312 * x, 8.757, -1.85 + 0.33 * z], [0.064, 0.38, 0.062], 0x292523, metal)
  roof.box([2.43, 8.97, -1.85], [0.88, 0.102, 0.911], ebony, metal)
  roof.box([2.43, 9.08, -1.85], [0.917, 0.141, 0.951], 0xecf4fd, snow)
  // Veranda with a four-step approach.
  for (let i = 0; i < 28; i++)
    frame.box(
      [(i - 13.5) * 0.31, 0.941, 1.29],
      [0.298, 0.167, 2.59],
      tint(planks, 0.69 + r() * 0.25),
      wood,
    )
  for (const x of [-4, -2, 0, 2, 4])
    frame.box([x, 0.326, 2.33], [0.26, 1.13, 0.296], 0x594136, wood)
  frame.box([0, 0.801, 2.43], [8.53, 0.27, 0.209], ebony, wood)
  for (let i = 0; i < 4; i++) {
    const w = 3.04 + 0.17 * i
    frame.box(
      [-0.65, 0.886 - i * 0.128, 2.735 + i * 0.36],
      [w, 0.168, 0.37],
      tint(planks, 0.985 - i * 0.055),
      wood,
    )
    frame.box([-0.65, 0.924 - i * 0.128, 2.923 + i * 0.36], [w - 0.22, 0.023, 0.016], 0xffbe6c, lit)
  }
  lantern(frame, [-2.96, 1.025, 2.34])
  glow([-2.96, 1.29, 2.34], 1.81, 0.69)
  main.add(frame.mesh(mat, 'Lodge · cut timber frame and loft'))
  const lid = roof.mesh(mat, 'East roof · snow and flashing')
  const side = cap.mesh(mat, 'Removable east wall')
  const pane = glass.mesh(glassMat, 'Annealed glass')
  pane.renderOrder = 3
  main.add(lid, side, pane)
  return { main, lid, side, pane, doors }
}
