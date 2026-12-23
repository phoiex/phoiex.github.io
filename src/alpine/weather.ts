import {
  Mesh,
  PlaneGeometry,
  InstancedBufferGeometry,
  InstancedBufferAttribute,
  ShaderMaterial,
  AdditiveBlending,
  NormalBlending,
} from 'three'
import { random, srgb, type Point } from './build'
import type { Paint } from './materials'
import type { Bloom } from './lodge'

export function atmosphere(u: Paint, indoors: boolean) {
  const lamps: number[] = [],
    flakes: number[] = [],
    cloud: number[] = []
  const r = random(404)
  function batch(entries: number[], mode: 'EMBER' | 'SNOW' | 'SMOKE') {
    const quad = new PlaneGeometry(1, 1)
    const geom = new InstancedBufferGeometry()
    geom.index = quad.index
    geom.setAttribute('position', quad.attributes.position)
    geom.setAttribute('uv', quad.attributes.uv)
    geom.setAttribute(
      'origin',
      new InstancedBufferAttribute(new Float32Array(entries.filter((_, i) => i % 8 < 4)), 4),
    )
    geom.setAttribute(
      'coloring',
      new InstancedBufferAttribute(new Float32Array(entries.filter((_, i) => i % 8 > 3)), 4),
    )
    geom.instanceCount = entries.length / 8
    const mat = new ShaderMaterial({
      uniforms: u,
      defines: { [mode]: 1 },
      transparent: true,
      depthWrite: false,
      blending: mode === 'EMBER' ? AdditiveBlending : NormalBlending,
      vertexShader: `
        attribute vec4 origin,coloring;
        varying vec2 U;
        varying vec4 col;
        uniform float time,day,room,spark,hot,pull;
        void main(){
          vec3 pos=origin.xyz;
          float size=origin.w;
          U=uv-.5;col=coloring;
          #ifdef EMBER
            col.a*=(.98+hot*.31)*(.88+.14*spark)*(1.-day*.58);
          #endif
          #ifdef SNOW
            pos.y=mod(pos.y-time*(.43+.57*coloring.a),17.);
            pos.x+=sin(time*.63+pos.z)*.41+.88*cos(.4*time+pos.y*.3+pos.x);
            pos.z+=.34*sin(.56*time+pos.x);
            col.a*=(.41+.26*sin(.91*time+pos.x)+.1*coloring.a)*(1.-day);
            float d=length(pos-cameraPosition);
            col.a*=smoothstep(.52,1.85,d)*(1.-smoothstep(18.,40.,d));
            if(room<.5&&pos.z<.4&&pos.z>-9.&&abs(pos.x)<4.5&&pos.y<8.)col.a=0.;
          #endif
          #ifdef SMOKE
            float t=fract(pos.x+time*origin.w);
            float a=t*3.+origin.y;
            vec3 chimney=vec3(2.43+t*(.36*sin(a)+.6)+t*t*2.6,9.1+4.7*t,-1.85-.5*t);
            vec3 tea=vec3(1.04+.047*t*sin(a*2.),1.19+.58*t,.18+sin(a)*.034);
            pos=mix(chimney,tea,room);
            col.a*=(1.-smoothstep(.06,1.,t))*(1.-pull);
            size=mix(.45+2.4*t,.044+.243*t,room);
          #endif
          vec4 mv=viewMatrix*vec4(pos,1.);
          mv.xy+=position.xy*size;
          #ifdef EMBER
          mv.z+=.065*size;
          #endif
          gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader: `
        varying vec2 U;
        varying vec4 col;
        uniform sampler2D rough;
        uniform float time;
        void main(){
          float d=length(U)*2.;
          if(d>=1.)discard;
          float a=1.-d;
          #ifdef EMBER
            a=a*a*(.17+exp(-d*6.)*.91);
          #endif
          #ifdef SNOW
            a=smoothstep(.0,.69,a);
          #endif
          #ifdef SMOKE
            a=a*a*(.39+texture2D(rough,U*.73+time*.022).r);
          #endif
          gl_FragColor=vec4(col.rgb,col.a*a);
        }`,
    })
    const mesh = new Mesh(geom, mat)
    mesh.name = mode
    mesh.frustumCulled = false
    mesh.renderOrder = mode === 'SNOW' ? 9 : 7
    return mesh
  }
  const glow: Bloom = (p: Point, size, alpha, c = 0xff922c) =>
    lamps.push(...p, size, ...srgb(c).toArray(), alpha)
  for (let i = 0; i < (indoors ? 550 : 1920); i++) {
    flakes.push(
      (r() - 0.5) * (indoors ? 23 : 52),
      17 * r(),
      indoors ? -2 - r() * 14 : 30 - r() * 49,
      0.017 + 0.046 * r(),
      0.84,
      0.911,
      1,
      0.36 + 0.64 * r(),
    )
  }
  if (indoors)
    for (let i = 0; i < 265; i++)
      flakes.push(
        5.65 + 9 * r(),
        17 * r(),
        r() * 12 - 3,
        0.016 + 0.041 * r(),
        0.84,
        0.911,
        1,
        0.36 + 0.64 * r(),
      )
  for (let i = 0; i < 32; i++)
    cloud.push(
      i / 32,
      r() * 6,
      0,
      (indoors ? 0.33 : 0.126) * (0.9 + 0.16 * r()),
      0.77,
      0.825,
      0.91,
      indoors ? 0.144 : 0.14,
    )
  return {
    glow,
    finish: () => ({
      halos: batch(lamps, 'EMBER'),
      snow: batch(flakes, 'SNOW'),
      vapor: batch(cloud, 'SMOKE'),
    }),
  }
}
