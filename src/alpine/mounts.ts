import {
  CanvasTexture,
  Group,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  TextureLoader,
  type Texture,
  Uniform,
} from 'three'
import type { Paint } from './materials'
import { angle, prints, printSizes, world, type Stop } from './interiorPlan'
import { publications } from '../data/publications'
import { headings } from '../data/profile'

function plate(paint: (c: CanvasRenderingContext2D) => void, w = 760, h = 950) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  paint(canvas.getContext('2d')!)
  return new CanvasTexture(canvas)
}
function paper() {
  const [name, subtitle] = publications[0].title.split(': ')
  return plate((c) => {
    c.fillStyle = '#fbf2d6'
    c.fillRect(0, 0, 760, 950)
    c.textAlign = 'center'
    c.fillStyle = '#2a302e'
    c.font = '30px monospace'
    c.fillText(publications[0].venue, 380, 112)
    c.fillRect(55, 168, 650, 2)
    c.font = 'italic 162px Georgia, serif'
    c.fillText(name, 380, 361)
    c.font = '39px Georgia,serif'
    let row = '',
      y = 454
    for (const word of subtitle.split(' ')) {
      if (c.measureText(row + ' ' + word).width > 642) {
        c.fillText(row, 380, y)
        y += 51
        row = ''
      }
      row = (row + ' ' + word).trim()
    }
    c.fillText(row, 380, y)
    for (let i = 0; i < 25; i++) {
      c.strokeStyle = i < 12 ? '#22534b' : '#b35a31'
      c.lineWidth = 2.45
      c.beginPath()
      c.moveTo(43, 738 + i * 3.9)
      c.bezierCurveTo(192, 316 + i * 29, 220, 1120 - i * 21, 392, 763 + i * 2.8)
      c.bezierCurveTo(527, 530 + i * 25, 583, 998 - i * 17, 713, 713 + i * 2.86)
      c.stroke()
    }
  })
}
function plaques(key: 'works' | 'publications', en: boolean) {
  return plate(
    (c) => {
      c.fillStyle = '#4b3628'
      c.fillRect(0, 0, 580, 132)
      c.strokeStyle = '#c09661'
      c.lineWidth = 5
      c.strokeRect(4, 4, 572, 124)
      c.textAlign = 'center'
      c.fillStyle = '#f5dfbf'
      c.font = '56px Georgia, "Songti SC", serif'
      c.fillText(headings[key][en ? 'en' : 'zh'], 290, 85)
    },
    580,
    132,
  )
}
export async function art(u: Paint) {
  const group = new Group(),
    loader = new TextureLoader(),
    maps: Texture[] = []
  const english = new Uniform(false)
  const items = u.room.value
    ? await Promise.all(
        [...prints.map((p) => p.thumb), '/prints/workstation.webp'].map((path) =>
          loader.loadAsync(path),
        ),
      )
    : prints.map((p) => loader.load(p.thumb))
  function hang(
    wall: Stop,
    id: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    tex: Texture,
    en: Texture = tex,
  ) {
    maps.push(tex)
    if (en !== tex) maps.push(en)
    tex.anisotropy = 4
    const mat = new ShaderMaterial({
      uniforms: {
        day: u.day,
        time: u.time,
        ink: new Uniform(tex),
        alternate: new Uniform(en),
        english,
      },
      vertexShader: `
     varying vec2 paper;
     varying vec3 sight;
     void main(){
      vec4 p=modelMatrix*vec4(position,1.);
      sight=cameraPosition-p.xyz;
      paper=uv;gl_Position=projectionMatrix*viewMatrix*p;
     }`,
      fragmentShader: `
     varying vec2 paper;
     varying vec3 sight;
     uniform float day;
     uniform bool english;
     uniform sampler2D ink,alternate;
     void main(){
      vec3 raw=english?texture2D(alternate,paper).rgb:texture2D(ink,paper).rgb;
      float spot=.94+.088*paper.y-.125*length(paper-.5);
      vec3 c=raw*mix(vec3(1.07,1.,.91),vec3(1.03,1.,.957),day)*spot;
      vec3 v=normalize(sight);
      float sheen=smoothstep(.27,.0+1.,.27+.6*abs(v.x*v.z));
      c+=vec3(.055,.073,.084)*sheen;
      c+=.041*exp(-abs(v.x+v.z*.44+paper.x*.42-paper.y*.07)*13.);
      gl_FragColor=vec4(c,1.);
     }`,
    })
    const mesh = new Mesh(new PlaneGeometry(w, h), mat)
    mesh.position.set(...world(wall, [x, y, z]))
    mesh.rotation.y = angle(wall)
    mesh.name = id
    group.add(mesh)
  }
  prints.forEach((p, i) => {
    const { x, y, z, width, height } = printSizes[i]
    hang('wall', p.id, x, y, z, width, height, items[i])
  })
  if (u.room.value)
    for (const [i, id] of (['works', 'publications'] as const).entries()) {
      const x = i === 0 ? -1.094 : 1.094
      hang('library', id, x, 1.884, 0.126, 1.05, 1.313, i === 0 ? items[prints.length] : paper())
      hang(
        'library',
        id + ' plate',
        x,
        0.899,
        0.05,
        0.775,
        0.176,
        plaques(id, false),
        plaques(id, true),
      )
    }
  return { group, english, dispose: () => maps.forEach((t) => t.dispose()) }
}
