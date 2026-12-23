import {
  BufferGeometry,
  BoxGeometry,
  CylinderGeometry,
  PlaneGeometry,
  SphereGeometry,
  IcosahedronGeometry,
  TorusGeometry,
  LatheGeometry,
  Vector2,
  Vector3,
  Euler,
  Matrix4,
  Float32BufferAttribute,
  Mesh,
  Quaternion,
  type Material,
  Color,
} from 'three'
export type Point = [number, number, number]
export const { sin, cos, PI, sqrt, hypot, max, min, abs } = Math
export const tau = 2 * PI
export const V = (p: Point) => new Vector3(...p)
export const clamp = (v: number, a = 0, b = 1) => max(a, min(b, v))
export const mix = (a: number, b: number, t: number) => a + t * (b - a)
export function random(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export const palette = {
  stone: 0,
  wood: 1,
  snow: 2,
  soft: 3,
  lit: 4,
  leaf: 5,
  metal: 6,
  light: 7,
  pine: 8,
  paper: 9,
  leather: 10,
  velvet: 11,
} as const
export const { wood, snow, soft, lit, leaf, metal, light, pine, paper, leather, velvet } = palette
type Rotation = Point | Quaternion
const zero: Point = [0, 0, 0],
  unit: Point = [1, 1, 1]
function mat(p: Point, r: Rotation = zero, s: Point = unit) {
  return new Matrix4().compose(
    V(p),
    r instanceof Quaternion ? r : new Quaternion().setFromEuler(new Euler(...r, 'YXZ')),
    V(s),
  )
}
const cube = new BoxGeometry(),
  plane = new PlaneGeometry()
const solid = new IcosahedronGeometry(1, 0)
const smooth = new SphereGeometry(1, 12, 8)
const hex = (n: number) => [(n >>> 16) & 255, (n >>> 8) & 255, n & 255].map((x) => x / 255)
export function tint(n: number, k: number) {
  return hex(n).reduce((acc, c) => acc * 256 + Math.round(clamp(c * k) * 255), 0)
}
// One indexed surface per rigid part. The fourth colour channel selects the finish.
// This keeps the number of draw calls independent of the number of beams and planks.
export class Build {
  private pos: number[] = []
  private norm: number[] = []
  private uv: number[] = []
  private tone: number[] = []
  private idx: number[] = []
  private frame = new Matrix4()
  group(p: Point, r: Rotation, create: () => void, s: Point = unit) {
    const prev = this.frame
    this.frame = prev.clone().multiply(mat(p, r, s))
    create()
    this.frame = prev
  }
  add(g: BufferGeometry, p: Point, s: Point, c: number, kind = 0, r: Rotation = zero) {
    const m = this.frame.clone().multiply(mat(p, r, s))
    const rot = m.clone().invert().transpose()
    const off = this.pos.length / 3,
      n = new Vector3(),
      pos = new Vector3()
    const a = g.attributes.position,
      b = g.attributes.normal,
      uv = g.attributes.uv
    const rgb = hex(c)
    for (let i = 0; i < a.count; i++) {
      pos.fromBufferAttribute(a, i).applyMatrix4(m)
      n.fromBufferAttribute(b, i).transformDirection(rot)
      this.pos.push(pos.x, pos.y, pos.z)
      this.norm.push(n.x, n.y, n.z)
      this.uv.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0)
      this.tone.push(rgb[0], rgb[1], rgb[2], kind)
    }
    if (g.index) {
      for (let i = 0; i < g.index.count; i++) this.idx.push(g.index.getX(i) + off)
    } else for (let i = 0; i < a.count; i++) this.idx.push(i + off)
  }
  box(p: Point, s: Point, c: number, kind = 0, r: Rotation = zero) {
    this.add(cube, p, s, c, kind, r)
  }
  rect(p: Point, w: number, h: number, c: number, kind = 0, r: Rotation = zero) {
    this.add(plane, p, [w, h, 1], c, kind, r)
  }
  ball(p: Point, s: Point, c: number, kind = 0, r: Rotation = zero, flat = false) {
    this.add(flat ? solid : smooth, p, s, c, kind, r)
  }
  rod(p: Point, t: number, b: number, h: number, c: number, kind = 0, r: Rotation = zero, n = 12) {
    this.add(new CylinderGeometry(t, b, h, n), p, unit, c, kind, r)
  }
  ring(p: Point, rad: number, t: number, c: number, kind = 0, r: Rotation = zero, n = 28) {
    this.add(new TorusGeometry(rad, t, 6, n), p, unit, c, kind, r)
  }
  lathe(p: Point, points: [number, number][], c: number, kind = 0, r: Rotation = zero, n = 24) {
    this.add(
      new LatheGeometry(
        points.map((q) => new Vector2(...q)),
        n,
      ),
      p,
      unit,
      c,
      kind,
      r,
    )
  }
  beam(a: Point, b: Point, w: number, d: number, c: number, kind = 0, round = false) {
    const dir = V(b).sub(V(a)),
      len = dir.length()
    const center = V(a).lerp(V(b), 0.5).toArray() as Point
    const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir.normalize())
    if (round) this.rod(center, w / 2, d / 2, len, c, kind, q, 8)
    else this.box(center, [w, len, d], c, kind, q)
  }
  rope(steps: number, route: (u: number) => Point, diameter: number, c: number, kind = 0) {
    for (let i = 0; i < steps; i++)
      this.beam(route(i / steps), route((i + 1) / steps), diameter, diameter, c, kind, true)
  }
  // Coordinates here are in the local frame of the active assembly.
  face(points: Point[], c: number, kind = 0, coords?: [number, number][]) {
    const p = points.map((q) => V(q).applyMatrix4(this.frame))
    const n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).normalize()
    const off = this.pos.length / 3,
      rgb = hex(c)
    p.forEach((v, i) => {
      this.pos.push(v.x, v.y, v.z)
      this.norm.push(n.x, n.y, n.z)
      this.tone.push(rgb[0], rgb[1], rgb[2], kind)
      this.uv.push(
        coords?.[i]?.[0] ?? Number(i === 1 || i === 2),
        coords?.[i]?.[1] ?? Number(i >= 2),
      )
    })
    for (let i = 1; i < points.length - 1; i++) this.idx.push(off, off + i, off + i + 1)
  }
  geometry() {
    const g = new BufferGeometry()
    g.setIndex(this.idx)
    g.setAttribute('position', new Float32BufferAttribute(this.pos, 3))
    g.setAttribute('normal', new Float32BufferAttribute(this.norm, 3))
    g.setAttribute('uv', new Float32BufferAttribute(this.uv, 2))
    g.setAttribute('tone', new Float32BufferAttribute(this.tone, 4))
    g.computeBoundingSphere()
    return g
  }
  mesh(material: Material, name: string) {
    const mesh = new Mesh(this.geometry(), material)
    mesh.name = name
    return mesh
  }
}
export const srgb = (n: number) => new Color(...(hex(n) as Point))
