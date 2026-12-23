import {
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  PerspectiveCamera,
  WebGLRenderTarget,
  type Scene,
  type WebGLRenderer,
} from 'three'
import type { Paint } from './materials'

// Re-use the camera's off-axis perspective. Reflecting its frustum as well as
// the eye is what keeps the reflected posts joined at the waterline on mobile.
export function lake(u: Paint) {
  const target = new WebGLRenderTarget(4, 4)
  const lower = new PerspectiveCamera()
  u.bounce.value = target.texture
  const shader = new ShaderMaterial({
    uniforms: u,
    vertexShader: `
      varying vec3 P;
      void main(){
        P=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }
    `,
    fragmentShader: `
      varying vec3 P;
      uniform vec2 viewSize;
      uniform sampler2D bounce,rough;
      uniform float time,day,hot,room;
      uniform vec3 rings[5];
      void main(){
        if(room>.5 && abs(P.x)<4.32&&P.z> -1.65&&P.z<7.85)discard;
        vec3 ray=cameraPosition-P;
        float t=time;
        float dist=length(ray);
        float g=clamp(ray.y/dist,0.,1.);
        vec2 st=gl_FragCoord.xy/viewSize;
        st.y=1.-st.y;
        vec2 side=normalize(vec2(viewMatrix[0][0],viewMatrix[2][0]));

        // Two wave trains crossing the wind direction keep their position
        // under a moving eye. Shorter waves break up long specular streaks.
        vec2 valley=room>.5 ? vec2(2.9-P.z,P.x+4.4) : P.xz;
        vec2 p=valley*vec2(.049,.098);
        vec2 second=mat2(.624,-.781,.781,.624)*valley*vec2(.054,.198);
        vec3 a=texture2D(rough,p+vec2(.007,.013)*t).rgb-.5;
        vec3 b=texture2D(rough,second+vec2(-.008,-.018)*t+a.r*.039).rgb-.5;
        vec3 c=texture2D(rough,p*vec2(3.7,3.12)+t*vec2(.016,-.022)+b.r*.057).rgb-.5;
        vec2 slope=vec2(.7*b.r+.4*c.r+.24*a.r,a.b+b.b*.60+c.b*.595+a.r*.36);
        float crest=0.;
        for(int i=0;i<5;i++){
          float age=t-rings[i].z;
          if(age<0. || age>3.7)continue;
          vec2 dp=P.xz-rings[i].xy;
          float radius=length(dp);
          float d=radius-2.03*age;
          float w=sin(15.5*d)*exp(-d*d*3.3)*(1.-smoothstep(.0,3.7,age))*smoothstep(0.,.12,age);
          slope+=vec2(dot(side,dp),dot(vec2(-side.y,side.x),dp))/(radius+.01)*w*2.;
          crest+=w;
        }
        float far=1.-smoothstep(30.,106.,dist);
        vec2 duv=slope*vec2(.010,.042)*far;
        vec2 uv=st+duv;
        // Fade the reflection to the air at the horizon before the texture ends.
        uv=clamp(uv,vec2(.001),vec2(.999));
        vec3 light=texture2D(bounce,uv).rgb;
        vec3 flash=texture2D(bounce,uv+vec2(duv.x*.2,.012)).rgb;
        vec3 echo=texture2D(bounce,uv-vec2(duv.x*.5,.017)).rgb;
        vec3 warm=max(flash,max(echo,light));
        float gold=max(0.,warm.r-warm.b)*(.6+.37*hot);
        vec3 blue=mix(vec3(.012,.071,.091),vec3(.053,.301,.334),day);
        float fresnel=pow(1.-g,3.3);
        vec3 rgb=mix(blue,light,.41+.42*fresnel+.043*day);
        rgb+=vec3(.96,.605,.235)*gold*(.18+.32*abs(slope.y));
        rgb+=vec3(.86,.93,1.)*(.060*slope.y+.022*c.r+.11*crest)*far;
        rgb+=pow(max(0.,slope.y),4.)*far*(.13+day*.66);
        rgb+=blue*(.09+.09*day)*(1.-fresnel);
        // Thin pale mist grazing the distant water.
        vec3 haze=mix(vec3(.094,.155,.221),vec3(.71,.758,.81),day);
        rgb=mix(rgb,haze,smoothstep(37.,120.,dist)*.37);
        gl_FragColor=vec4(rgb,1.);
      }`,
  })
  const water = new Mesh(new PlaneGeometry(1320, 1320), shader)
  water.rotation.x = -Math.PI / 2
  if (u.room.value) water.position.y = -1.05
  water.name = 'Glacial lake · reflected frustum'
  return {
    water,
    target,
    reflect(renderer: WebGLRenderer, scene: Scene, eye: PerspectiveCamera) {
      lower.copy(eye)
      lower.position.y = 2 * water.position.y - eye.position.y
      lower.rotation.x *= -1
      lower.projectionMatrix.elements[9] *= -1
      lower.projectionMatrixInverse.copy(lower.projectionMatrix).invert()
      water.visible = false
      if (u.room.value) lower.layers.set(1)
      renderer.setRenderTarget(target)
      renderer.render(scene, lower)
      renderer.setRenderTarget(null)
      water.visible = true
    },
  }
}
