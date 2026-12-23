import { Group, Mesh, PlaneGeometry, ShaderMaterial, AdditiveBlending, type Material } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import {
  Build,
  PI,
  sin,
  cos,
  tint,
  wood,
  metal,
  leather,
  random,
  lit,
  tau,
  type Point,
} from './build'
import type { Bloom } from './lodge'
import type { Paint } from './materials'
import { angle, world, origin } from './interiorPlan'
import { pottery } from './joinery'

const brass = 0xc79956,
  black = 0x262425,
  oak = 0x935931,
  iron = 0x3f3932
const horizontal: Point = [-PI / 2, 0, 0]

function embers(u: Paint) {
  const mat = new ShaderMaterial({
    uniforms: u,
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
  varying vec2 v;
  uniform float time;
  uniform sampler2D rough;
  void main(){
   vec2 p=v;float t=time;
   vec2 curl=texture2D(rough,vec2(p.x*.53,p.y*.28-t*.157)).rb-.5;
   p.x+=curl.x*.199*p.y+sin(t*1.79+p.y*10.)*.052*p.y;
   float f=texture2D(rough,vec2(p.x*1.18,p.y*.42-time*.391)+curl*.12).r;
   float noise=texture2D(rough,vec2(.41*p.x,.26*p.y-t*.166)+curl*.28).r;
   float flame=f*.76+noise*.64+(.37-abs(p.x-.5))*.98-p.y*1.18;
   float mask=smoothstep(.0,.071,v.x)*smoothstep(.0,.071,1.-v.x)*smoothstep(.0,.233,1.-v.y);
   vec3 fire=mix(vec3(.94,.177,.019),vec3(1.,.626,.084),smoothstep(.16,.47,flame));
   fire+=vec3(.14,.442,.668)*smoothstep(.376,.816,flame);
   float spark=0.;
   for(int i=0;i<9;i++){
     float a=float(i),y=fract(t*(.354+.042*a)+a*.38);
     spark+=exp(-length((v-vec2(.5+.3*sin(a*7.+t*.82+y*2.),y))*vec2(209.,96.)))*(1.-y);
   }
   gl_FragColor=vec4(fire*.919,mask*(smoothstep(.01,.14,flame)+.19*smoothstep(-.3,.21,flame)+spark));
 }`,
  })
  const fire = new Mesh(new PlaneGeometry(1.142, 0.817), mat)
  fire.position.set(0, 0.82, 0.903)
  fire.renderOrder = 5
  return fire
}

function stove(b: Build, glow: Bloom) {
  const r = random(493)
  b.box([0, 0.102, 0.577], [2.117, 0.174, 1.403], 0x645e58)
  for (let j = 0; j < 13; j++) {
    const n = 3 + (j % 2)
    for (let k = 0; k < n; k++) {
      const size = 1.724 / n
      b.box(
        [(k - (n - 1) / 2) * size, 0.164 + j * 0.225, 0.114],
        [size - 0.011, 0.219, 0.181 + r() * 0.052],
        tint(0x8d8881, 0.67 + 0.38 * r()),
      )
    }
  }
  b.rod([0, 2.334, 0.456], 0.139, 0.143, 1.814, black, metal)
  for (const y of [1.53, 1.729, 2.766, 3.025]) b.rod([0, y, 0.456], 0.16, 0.16, 0.043, iron, metal)
  for (const x of [-0.546, 0.546])
    for (const z of [0.322, 0.791]) b.rod([x, 0.29, z], 0.062, 0.082, 0.223, black, metal)
  b.box([0, 0.89, 0.563], [1.473, 1.092, 0.593], black, metal)
  b.box([0, 0.832, 0.875], [1.195, 0.818, 0.039], 0x2d120b)
  for (const s of [-1, 1]) {
    b.box([s * 0.608, 0.832, 0.923], [0.057, 0.849, 0.067], 0x524439, metal)
    b.box([0, 0.832 + s * 0.412, 0.924], [1.257, 0.048, 0.065], 0x806041, metal)
    b.box([s * 0.528, 0.839, 0.93], [0.024, 0.791, 0.042], iron, metal)
  }
  b.box([0, 1.454, 0.539], [1.617, 0.098, 0.807], 0x36332f, metal)
  b.box([0, 1.52, 0.49], [1.68, 0.041, 0.837], 0x47443d)
  b.box([0.698, 0.98, 0.953], [0.028, 0.31, 0.093], brass, metal)
  for (let i = 0; i < 4; i++)
    b.rod(
      [-0.28 + i * 0.184, 0.524 + i * 0.016, 0.948],
      0.061,
      0.074,
      0.493,
      tint(0x994329, 0.7 + r() * 0.41),
      wood,
      [0, 0, 1.3 + r() * 0.55],
      8,
    )
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 4 - j; i++)
      b.rod(
        [0.96 + 0.157 * i + 0.077 * j, 0.147 + 0.134 * j, 0.502],
        0.084,
        0.083,
        0.61,
        tint(0xb68148, 0.64 + r() * 0.41),
        wood,
        [PI / 2, 0, 0],
        8,
      )
  glow(world('hearth', [0, 0.749, 0.995]), 2.94, 0.257, 0xff7228)
  glow(world('hearth', [0, 0.613, 1.023]), 1.68, 0.309, 0xff7a1f)
}
function phonograph(b: Build) {
  b.box([1.691, 0.526, 0.414], [1.464, 0.771, 0.743], oak, wood)
  for (const x of [1.115, 2.255])
    for (const z of [0.188, 0.715]) b.box([x, 0.116, z], [0.077, 0.197, 0.084], black, metal)
  b.box([1.689, 0.517, 0.791], [1.374, 0.644, 0.039], 0x3a2218)
  b.box([1.515, 0.517, 0.838], [0.904, 0.564, 0.052], 0x55443c, leather)
  for (let i = 0; i < 29; i++)
    b.box([1.094 + i * 0.03, 0.518, 0.873], [0.012, 0.582, 0.01], 0xb88153, wood)
  for (const y of [0.397, 0.662])
    b.rod([2.139, y, 0.857], 0.082, 0.082, 0.089, brass, metal, [PI / 2, 0, 0], 20)
  b.box([1.691, 0.933, 0.423], [1.52, 0.074, 0.832], 0x653921, wood)
  b.box([1.536, 0.982, 0.461], [1.03, 0.084, 0.681], 0x292521, metal)
  for (const x of [1.054, 1.991]) b.rod([x, 1.032, 0.747], 0.029, 0.029, 0.022, brass, metal)
  b.rod([1.913, 1.081, 0.236], 0.066, 0.054, 0.144, brass, metal)
  b.beam([1.919, 1.145, 0.231], [1.886, 1.117, 0.519], 0.027, 0.029, 0xd3b57f, metal, true)
  b.beam([1.886, 1.117, 0.519], [1.617, 1.101, 0.603], 0.021, 0.025, 0xd3b57f, metal, true)
  b.box([1.613, 1.096, 0.608], [0.092, 0.046, 0.076], 0xc2924d, metal)
  // A sleeve leans against the wall.
  b.box([1.607, 1.381, 0.134], [0.714, 0.714, 0.032], 0xc9b489, leather, [-0.162, 0, 0])
  b.rect([1.607, 1.378, 0.156], 0.666, 0.581, 0x19383e, 7, [-0.162, 0, 0])
  const vinyl = new Build()
  vinyl.rod([0, 0, 0], 0.318, 0.32, 0.042, 0x11171c, metal, [0, 0, 0], 48)
  for (let i = 0; i < 10; i++)
    vinyl.ring([0, 0.023, 0], 0.106 + 0.021 * i, 0.003, 0x4a4444, metal, horizontal, 48)
  vinyl.rod([0, 0.026, 0], 0.105, 0.104, 0.004, 0xbb5728, 0, [0, 0, 0], 32)
  vinyl.rod([0, 0.035, 0], 0.014, 0.012, 0.026, brass, metal)
  vinyl.box([0, 0.03, 0.067], [0.091, 0.004, 0.019], 0xffe18e, lit)
  return vinyl
}
function readingChair(b: Build) {
  const pad = (p: Point, size: Point, r: number, col: number, rotation: Point = [0, 0, 0]) => {
    const g = new RoundedBoxGeometry(...size, 3, r)
    b.add(g, p, [1, 1, 1], col, leather, rotation)
    g.dispose()
  }
  b.group([-1.944, 0.016, 1.408], [0, 0.626, 0], () => {
    for (const s of [-1, 1]) {
      for (const z of [-0.463, 0.387])
        b.box([s * 0.564, 0.32, z], [0.088, 0.621, 0.093], oak, wood, [0, 0, s * 0.16])
      pad([s * 0.568, 0.671, -0.008], [0.196, 0.314, 1.022], 0.066, 0x365850)
      b.box([s * 0.571, 0.842, -0.03], [0.198, 0.054, 1.074], 0x925835, wood)
    }
    b.box([0, 0.382, 0], [1.089, 0.154, 1.082], 0x6d4131, wood)
    pad([0, 0.556, 0], [1.063, 0.236, 1.054], 0.112, 0x446155)
    pad([0, 1.043, -0.525], [1.223, 1.204, 0.279], 0.106, 0x305647, [-0.245, 0, 0])
    pad([0.003, 1.146, -0.412], [1.147, 0.976, 0.225], 0.111, 0x4a6b5e, [-0.245, 0, 0])
    pad([0.112, 0.981, -0.139], [0.675, 0.641, 0.266], 0.118, 0xbb663b, [-0.252, 0.147, 0.197])
    for (let i = 0; i < 16; i++) {
      const x = -0.58 + i * 0.029
      const c = i % 6 === 0 || i % 6 === 2 ? 0x763622 : 0xcfb385
      b.box([x, 0.687, 0.181], [0.033, 0.034, 0.728], c, leather)
      b.box([x, 0.493, 0.553], [0.033, 0.385 + 0.027 * cos(i * 1.21), 0.034], c, leather)
      b.box([x, 0.279 + 0.014 * sin(i), 0.551], [0.012, 0.109, 0.012], 0xe0c59c)
    }
  })
  b.rod([-0.78, 0.312, 1.887], 0.203, 0.346, 0.564, 0x61452d, wood)
  b.rod([-0.78, 0.627, 1.887], 0.479, 0.476, 0.081, oak, wood, [0, 0, 0], 34)
  b.box([-0.732, 0.702, 1.929], [0.409, 0.069, 0.281], 0xddc298, leather, [0, 0.43, 0])
  b.box([-0.732, 0.742, 1.929], [0.425, 0.017, 0.294], 0x29403e, leather, [0, 0.43, 0])
  b.rod([-0.981, 0.781, 1.719], 0.094, 0.083, 0.236, 0xecd0aa)
  b.ring([-1.068, 0.79, 1.719], 0.067, 0.018, 0xcaa883)
  b.rod([-0.981, 0.901, 1.719], 0.086, 0.084, 0.011, 0x29150b)
}
export function hearth(mat: Material, shadeMat: Material, glass: Material, u: Paint, glow: Bloom) {
  const g = new Group(),
    b = new Build(),
    sh = new Build(),
    pane = new Build()
  g.position.set(...origin.hearth)
  g.rotation.y = angle('hearth')
  for (const x of [-2.96, -1.895, -0.854])
    b.box([x, 1.85, 0.049], [0.093, 2.22, 0.152], 0x593823, wood)
  for (const y of [0.774, 1.978, 2.906])
    b.box([-1.914, y, 0.063], [2.226, 0.09, 0.146], 0x67452d, wood)
  b.box([-1.904, 0.764, 0.124], [2.314, 0.08, 0.341], oak, wood)
  pane.rect([-1.89, 1.852, -0.027], 2.086, 2.16, 0xd3e4ff)
  stove(b, glow)
  readingChair(b)
  const record = phonograph(b).mesh(mat, 'Turntable · LP')
  record.position.set(1.415, 1.044, 0.463)
  pottery(b, 2.26, 0.964, 0.369, 0.64)
  b.rod([2.776, 1.031, 0.74], 0.017, 0.02, 2.061, brass, metal)
  b.rod([2.776, 0.053, 0.74], 0.274, 0.317, 0.067, black, metal)
  b.rod([2.776, 1.911, 0.74], 0.264, 0.399, 0.542, 0xffcd74, lit)
  for (const t of [-1, 1])
    b.ring(
      [2.776, 1.911 + 0.265 * t, 0.74],
      t === 1 ? 0.264 : 0.397,
      0.011,
      brass,
      metal,
      horizontal,
    )
  glow(world('hearth', [2.775, 1.857, 0.841]), 2.341, 0.5)
  for (const [x, z, w, d] of [
    [0, 0.89, 3.44, 1.94],
    [-1.941, 1.383, 2.218, 2.654],
    [-0.782, 1.873, 1.446, 1.644],
    [1.691, 0.606, 2.56, 1.77],
  ]) {
    sh.rect([x, 0.028, z], w, d, 0xf2f2f2, 0, horizontal)
  }
  g.add(
    b.mesh(mat, 'Hearth · blackened iron, oak, wool'),
    sh.mesh(shadeMat, 'Fireplace shadows'),
    pane.mesh(glass, 'Eastern panes'),
    record,
    embers(u),
  )
  return { group: g, record }
}
