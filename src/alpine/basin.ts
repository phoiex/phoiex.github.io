import {
  BufferGeometry,
  InterleavedBuffer,
  InterleavedBufferAttribute,
  Float32BufferAttribute,
  Group,
  Mesh,
  ShaderMaterial,
  DoubleSide,
} from 'three'
import { random, tau, sin, cos, abs, min, max, clamp, mix } from './build'
import type { Paint } from './materials'

// A closed ring of terrain around the lake. Sample on a tilted grid running
// from the water to a broken arête. The same vertices are used by both cameras.
const seed = random(20079)
const noiseTable = Float32Array.from({ length: 65536 }, () => seed() * 2 - 1)
const oct = (x: number, y: number) => noiseTable[(x & 255) + ((y & 255) << 8)]
export function noise(x: number, y: number) {
  const a = Math.floor(x),
    b = Math.floor(y)
  x -= a
  y -= b
  const i = x * x * (3 - 2 * x),
    j = y * y * (3 - 2 * y)
  return mix(mix(oct(a, b), oct(a + 1, b), i), mix(oct(a, b + 1), oct(a + 1, b + 1), i), j)
}
// The first light plate provides fine fractures, not a picture behind the
// camera. Survey the snow line and foot of the ice in a 810 x 456 reference.
// Only this strip of rock and ice is sampled. Forest, sky and the lodge are
// excluded. Everything between stations is triangulated in valley space.
const skyline = [
  [145, 166, 217],
  [166, 162, 226],
  [189, 150, 226],
  [209, 136, 233],
  [219, 137, 231],
  [228, 129, 222],
  [233, 131, 221],
  [239, 130, 222],
  [251, 139, 222],
  [267, 132, 229],
  [287, 137, 227],
  [303, 132, 231],
  [312, 134, 231],
  [322, 125, 228],
  [334, 120, 227],
  [349, 104, 225],
  [354, 107, 227],
  [360, 98, 227],
  [366, 99, 222],
  [379, 88, 221],
  [385, 84, 219],
  [401, 90, 220],
  [416, 92, 218],
  [427, 78, 221],
  [438, 81, 212],
  [453, 72, 200],
  [461, 69, 193],
  [476, 52, 184],
  [480, 49, 177],
  [492, 54, 174],
  [499, 60, 166],
  [506, 68, 156],
  [515, 68, 154],
  [530, 81, 141],
  [542, 84, 125],
  [557, 91, 117],
  [568, 88, 121],
  [573, 93, 123],
  [579, 87, 124],
  [587, 90, 129],
  [593, 83, 134],
  [600, 89, 131],
  [611, 81, 127],
  [631, 69, 124],
  [637, 71, 122],
  [646, 61, 120],
  [652, 62, 116],
  [662, 52, 107],
  [668, 56, 107],
  [677, 53, 99],
  [683, 61, 94],
  [689, 56, 88],
  [699, 66, 81],
]
// Azimuth, elevation and a point on the mineral strip above. Vary the
// scale and direction of the flanks around the back of the lake.
const divides = [
  [-Math.PI, 66, 485],
  [-2.82, 45, 310],
  [-2.66, 83, 477],
  [-2.44, 58, 578],
  [-2.34, 73, 664],
  [-2.18, 46, 551],
  [-1.94, 76, 477],
  [-1.8, 62, 399],
  [-1.53, 80, 477],
  [-1.35, 56, 333],
  [-1.19, 47, 232],
  ...skyline.map(([x, y]) => {
    const a = -0.56 + (x - 480) * 0.00164
    return [a, 3 + (0.568 - y * 0.00194) * 0.767 * (257 * cos(a + 0.358) + 28), x]
  }),
  [-0.122, 61, 554],
  [-0.048, 65, 515],
  [0.018, 81, 478],
  [0.075, 68, 429],
  [0.165, 55, 346],
  [0.297, 43, 276],
  [0.483, 74, 475],
  [0.542, 63, 523],
  [0.68, 59, 587],
  [0.817, 82, 663],
  [0.935, 57, 583],
  [1.135, 50, 353],
  [1.23, 63, 425],
  [1.322, 57, 393],
  [1.48, 72, 477],
  [1.544, 60, 514],
  [1.645, 50, 555],
  [1.77, 66, 661],
  [1.852, 61, 628],
  [1.993, 44, 546],
  [2.135, 65, 480],
  [2.28, 57, 417],
  [2.51, 73, 481],
  [2.742, 52, 542],
  [2.93, 78, 662],
  [3.024, 60, 601],
  [Math.PI, 66, 485],
]
function sample(data: number[][], x: number) {
  let lo = 0,
    hi = data.length - 1
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1
    if (x < data[m][0]) hi = m
    else lo = m
  }
  const a = data[lo],
    b = data[hi],
    t = clamp((x - a[0]) / (b[0] - a[0]))
  return [mix(a[1], b[1], t), mix(a[2], b[2], t)]
}
function iceField(angle: number, f: number, uv: number[]) {
  const c = cos(angle),
    s = sin(angle)
  const t = clamp(f)
  const apron = 1 - t
  // The glacier flows away from the arête. The central spur and two
  // lateral ribs stand forward of the saddles and occlude the cirque.
  const crest = (a: number, w: number) => Math.exp(-((angle - a) ** 2) / (w * w))
  const shelf = crest(-0.74, 0.049) * 25 + crest(-0.53, 0.026) * 11 + crest(-0.34, 0.061) * 17
  const sweep = noise(c * 6, s * 6) * 0.059 + 0.0038 * noise(c * 51 + t * 3, s * 51 + t)
  const alpha = angle + sweep * apron
  const [summit, x] = sample(
    divides,
    alpha > Math.PI ? alpha - tau : alpha < -Math.PI ? alpha + tau : alpha,
  )
  const [snow, limit] = sample(skyline, x)
  const grain = (scale: number, k: number) =>
    noise(c * scale + apron * k, s * scale + apron * k * 0.36)
  const corrie = grain(11, 1.84) * 19 + grain(24, 2.92) * 6.3
  const spine = grain(48, 4.13) * 0.91 + grain(135, 12) * 0.92 + grain(304, 26) * 0.47
  const toe = 154 + corrie - (19 * shelf) / 25
  const radius = mix(toe, 257 + 0.26 * corrie, t) + sin(t * Math.PI) * (-shelf + spine * 3.33)
  const level = (t * (radius + 27)) / 284
  const y =
    (summit + spine * 1.52) * level - 3 * apron + sin(Math.PI * t) * (0.34 * corrie + 1.45 * spine)
  // Keep a nearly square texel footprint on the steep faces. The print
  // runs out above the eastern treeline. Feather into a second, less
  // exposed face there instead of stretching the ridge all the way down.
  const sy = mix(264, snow + 3.1, t) + sin(Math.PI * t) * (0.5 * grain(15, 3) + spine * 0.65)
  const bleed = clamp(1 + (sy - limit) / min(46, (limit - snow) * 0.88))
  const seam = bleed * bleed * (3 - 2 * bleed)
  const toeX = 421 + 48 * sin(12.47 * (alpha + 0.225) + apron * 1.67 + grain(18, 2) * 0.163)
  const toeY = 126 + apron * 112 - 0.144 * (toeX - 420) + spine * 1.32 + grain(23, 4) * 4.16
  uv.push(x / 810, 1 - min(sy, limit) / 456, toeX / 810, 1 - min(toeY, 188) / 456, seam)
  return [s * radius, f > 1.001 ? -5 : y, -c * radius]
}
function vertex(angle: number, f: number, layer: number, uv?: number[]) {
  if (layer === 2) return iceField(angle, f, uv!)
  const c = cos(angle),
    s = sin(angle)
  const x = c * 9 + 30 * layer,
    z = s * 9
  const fold = (n: number, off = 0) => noise(n * x + off, n * z + off)
  const ridge = fold(0.48) * 0.45 + fold(1.5) * 0.21 + fold(3) * 0.13 + fold(6) * 0.09
  const band = fold(1.17, 3)
  const low = layer === 0
  const spur = (a: number, h: number, r: number) => max(0, h - r * abs(angle - a))
  const crest = max(
    spur(-0.38, 26, 79),
    spur(-1.14, 12, 49),
    spur(0.63, 17, 64),
    spur(1.22, 15, 57),
    spur(2.1, 17, 47),
  )
  const peak = low ? 4.61 + ridge * 5.27 + band * 1.13 : 11 + crest + ridge * 8 + band * 1.91
  const shore = low ? 56 + 9 * band + ridge * 9 : 80 + ridge * 19
  const range = low ? 29 : 67
  const w = f * 12 + 5 * layer
  const depth = shore + range * f + sin(Math.PI * f) * 3.53 * fold(1.8, w * 0.25)
  const g =
    (c - s) * 17 +
    sin(angle * 5 + f * 3) * 0.36 +
    noise(x * 0.55 + w * 0.17, z * 0.84 + w * 0.196) * 0.721
  const creases = (l: number) => 0.5 - abs(noise((g + w * 0.09) * l, w * l * 0.48))
  const crag = creases(0.7) + 0.62 * creases(1.82) + 0.29 * creases(4.31) + 0.17 * creases(9.21)
  const shape = Math.pow(clamp(f), low ? 0.8 : 1.21)
  const y =
    peak * shape +
    max(0, sin(Math.PI * f)) ** 0.72 * (low ? 1.93 : 5.164) * crag -
    (1 - shape) * (low ? 0.9 : 4)
  return [s * depth, f > 1.001 ? -5 : y, -c * depth]
}
// Plant the opposite shore on the same sampled surface so the silhouettes
// break at the snow line. The trees share the sector's draw call and culling.
function glade(i: number, layer: number, pos: number[], index: number[], values: number[]) {
  const r = random(94 + i * 817 + layer * 831)
  const count = layer ? 810 : 590
  for (let j = 0; j < count; j++) {
    const a = ((i + (j + r()) / count) * tau) / 16 - Math.PI
    const f = layer ? 0.33 + 0.67 * r() : 0.08 + 0.92 * r()
    const [x, y, z] = vertex(a, f, layer)
    const density = noise(x * 0.102, z * 0.102) * 0.5 + 0.545
    if (y < 0.25 || r() > density + 0.18) continue
    const h = (layer ? 1.02 + r() * 1.86 : 0.896 + r() * 1.625) * (0.64 + density * 0.581)
    const size = h * (0.082 + r() * 0.088)
    const lean = h * (r() - 0.5) * 0.082
    // Broken sprays and a narrow leader. Face the centre of the basin, not
    // the viewer: these trees must stay planted in the mirror and the window.
    const b = a + (r() - 0.5) * 0.95,
      dx = cos(b),
      dz = sin(b)
    for (let k = 0; k < 8; k++) {
      const progress = (k + 0.99) / 8
      const width = size * progress ** 0.661
      const centre = y + h * (1.06 - progress * 1.17)
      const bend = (1 - progress) * lean
      const n = pos.length / 3
      const left = bend - width * (0.65 + 0.55 * r())
      const right = bend + width * (0.65 + 0.55 * r())
      pos.push(
        x + dx * bend,
        centre + h * (0.205 + r() * 0.106),
        z + dz * bend,
        x + dx * left,
        centre - h * r() * 0.08,
        z + dz * left,
        x + dx * right,
        centre - h * r() * 0.08,
        z + dz * right,
      )
      values.push(-1 - layer, -1 - layer, -1 - layer)
      index.push(n, n + 1, n + 2)
    }
  }
}
let sectors: BufferGeometry[] | null = null
function ranges() {
  if (sectors) return sectors
  const result: BufferGeometry[] = []
  for (const layer of [0, 1, 2]) {
    const width = [49, 68, 169][layer],
      height = [14, 28, 48][layer]
    for (let i = 0; i < 16; i++) {
      const pos: number[] = [],
        index: number[] = [],
        coords: number[] = [],
        values: number[] = []
      for (let j = 0; j <= width; j++) {
        const a = ((i + j / width) * tau) / 16 - Math.PI
        for (let k = 0; k <= height + 1; k++) {
          pos.push(...vertex(a, k / height, layer, coords))
          values.push(layer)
          if (j && k) {
            const d = j * (height + 2) + k,
              b = d - height - 2
            index.push(b - 1, d - 1, b, b, d - 1, d)
          }
        }
      }
      if (layer < 2) glade(i, layer, pos, index, values)
      const g = new BufferGeometry()
      g.setAttribute('position', new Float32BufferAttribute(pos, 3))
      g.setAttribute('stratum', new Float32BufferAttribute(values, 1))
      if (coords.length) {
        const data = new InterleavedBuffer(Float32Array.from(coords), 5)
        g.setAttribute('stoneUV', new InterleavedBufferAttribute(data, 4, 0))
        g.setAttribute('seam', new InterleavedBufferAttribute(data, 1, 4))
      }
      g.setIndex(index)
      g.computeVertexNormals()
      g.computeBoundingSphere()
      result.push(g)
    }
  }
  sectors = result
  return result
}

export function basin(u: Paint) {
  const hills = new Group()
  hills.name = 'Cirque · three watersheds'
  const rock = new ShaderMaterial({
    uniforms: u,
    side: DoubleSide,
    vertexShader: `
 attribute float stratum,seam;
 attribute vec4 stoneUV;
 varying float tier;
 varying vec4 stone;
 varying float blend;
 varying vec3 pt,n;
 void main(){
  vec4 world=modelMatrix*vec4(position,1.);
  // Keep erosion, snow line and illumination in valley coordinates.
  // Turning the terrain into the study's frame then moves the lake datum too.
  pt=position;
  n=normal;
  tier=stratum;
  stone=stoneUV;
  blend=seam;
  gl_Position=projectionMatrix*viewMatrix*world;
 }`,
    fragmentShader: `
 varying float tier;
 varying vec4 stone;
 varying float blend;
 varying vec3 pt,n;
 uniform sampler2D rough,ice;
 uniform float day,time;
 void main(){
   if(pt.y<-.02) discard;
   vec3 slope=normalize(n);
   if(slope.y<0.)slope=-slope;
   float along=atan(pt.x,-pt.z)*length(pt.xz);
   vec2 q=vec2(along,pt.y);
   vec3 ridge=texture2D(rough,q*vec2(.009,.016)).rgb;
   vec2 seam=vec2(along+pt.y*.32+ridge.r*2.,pt.y*.9);
   vec3 grit=texture2D(rough,seam*.145).rgb;
   vec3 strata=texture2D(rough,vec2(seam.x*.046,seam.y*.26+.038*seam.x)).rgb;
   vec3 normal=normalize(slope+vec3(grit.r-.5,grit.b-.5,strata.r-.5)*.14);
   float h=pt.y;
   float light=max(0.,dot(normal,normalize(vec3(-.94,.485,.19))));
   vec3 dark=mix(vec3(.027,.069,.118),vec3(.136,.216,.276),day);
   vec3 cold=mix(vec3(.395,.53,.702),vec3(.726,.797,.896),day);
   vec3 mist=mix(vec3(.232,.362,.525),vec3(.896,.901,.928),day);
   float trunks=texture2D(rough,q*vec2(.46,.029)).r;
   float snow=smoothstep(.45,1.15,normal.y+trunks*.47);
   vec3 col=mix(dark,cold,.051+.159*snow)*(.68+.24*trunks+.17*light);
   if(tier<-.5)col=mix(dark,cold,.178*light+.045*grit.r+.062*grit.g)*(.69+.27*trunks);
   if(tier< -1.5) col+=mix(vec3(.021,.053,.092),vec3(.052,.084,.094),day);
   if(tier>.5 && tier<1.5){
     // Subalpine forest: needles etched across successively hazier spurs.
     float cover=trunks*.59+.35*ridge.r+.135*grit.g+.113*strata.r;
     float forest=smoothstep(.04,.863,cover);
     col=mix(dark,cold,.21+.19*forest+.12*light)*(.703+.24*light+.169*grit.r);
   }
   if(tier>1.5){
     vec3 mineral=texture2D(ice,stone.xy).rgb;
     vec3 schist=texture2D(ice,stone.zw).rgb;
     float flow=(ridge.r-.5)*.66+(strata.r-.5)*.37;
     mineral=mix(mineral,schist,clamp(blend+flow*blend*(1.-blend)*3.,0.,1.));
     float lum=dot(mineral,vec3(.34,.5,.16));
     float field=clamp((lum-.349)*1.71,.0,1.);
     float iceCap=smoothstep(.28,.83,field);
     float cut=clamp((mineral.r-mineral.b)*4.5,0.,1.);
     float shine=clamp(.6*cut+.89*field*field*field,0.,1.);
     float fleck=.986+.094*(grit.g-.5)+.084*(strata.r-.5);
     float face=clamp(.756+.19*light+.14*slope.y+.087*(ridge.r-.5),.61,1.03);
     vec3 rock=mix(vec3(.049,.106,.183),vec3(.318,.36,.44),day);
     vec3 blue=mix(vec3(.421,.556,.737),vec3(.86,.91,.973),day);
     vec3 gold=mix(vec3(.737,.794,.891),vec3(1.,.843,.628),day);
     col=mix(rock,blue,.68*field+.32*iceCap)*face*fleck;
     col=mix(col,gold,shine*smoothstep(44.,91.,h)*(.793+.12*light));
     col+=day*vec3(.132,.083,.013)*smoothstep(72.,106.,h)*field;
   }
   float phi=atan(pt.x,-pt.z);
   float height=h/(length(pt.xz)+22.);
   vec2 wind=vec2(phi*.91+time*.00195,height*5.-.091*sin(phi*9.));
   float cloud=texture2D(rough,wind).r*.636+.28*texture2D(rough,wind*2.77).r+.084*texture2D(rough,wind*7.).r;
   float vapor=smoothstep(.205,.775,cloud);
   float bank=tier< -1.5?1.:tier;
   float veil=(.12+.119*max(bank,0.)+.098*day)*(1.-.82*smoothstep(.052,.291,height));
   float ribbons=exp(-abs(height-.103-.026*sin(phi*8.7)-.031*cloud)*35.);
   ribbons+=.67*exp(-abs(height-.057+.033*cos(phi*10.4)-.032*cloud)*57.);
   veil+=ribbons*(.39+.099*day)*(.266+.793*vapor)*smoothstep(.0,1.,bank);
   veil+=exp(-abs(height-.044-.025*cloud)*36.)*(.236+.155*day)*(.38+vapor);
   // Thin wind-blown patches pick out the saddles, clear of the crest.
   veil+=.108*smoothstep(.09,.21,height)*(1.-smoothstep(.21,.32,height))*vapor;
   veil+=.093*exp(-abs(height-.032)*61.)*(.57+cloud);
   veil+=.21*day*(1.-smoothstep(0.,4.,h));
   gl_FragColor=vec4(mix(col,mist,clamp(veil,0.,.935)),1.);
 }`,
  })
  for (const g of ranges()) hills.add(new Mesh(g, rock))
  // The desk looks back out over the other side of the lake.
  if (u.room.value) {
    // From the desk the east window is straight ahead, the dock to the right.
    hills.rotation.y = Math.PI / 2
    hills.position.set(-4.4, -1.05, 2.9)
  }
  return hills
}
