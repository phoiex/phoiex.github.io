import {
  ShaderMaterial,
  DataTexture,
  RGBAFormat,
  DoubleSide,
  RepeatWrapping,
  LinearFilter,
  LinearMipmapLinearFilter,
  Uniform,
  Vector2,
  Texture,
  Vector3,
  Mesh,
  Matrix4,
  PlaneGeometry,
  TextureLoader,
} from 'three'
import { random, tau, sin, cos, mix } from './build'

// Periodic value noise with independent fine grain and a small water normal field.
function surfaceTexture() {
  const rng = random(6613),
    size = 256
  const d = new Uint8Array(size * size * 4)
  const noise = new Float32Array(size * size)
  for (let step = 64; step >= 1; step /= 2) {
    const n = size / step
    const v = Float32Array.from({ length: n * n }, () => rng() - 0.5)
    const f = (x: number, y: number) => v[(x % n) + (y % n) * n]
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const i = Math.floor(x / step),
          j = Math.floor(y / step)
        const a = (x % step) / step,
          b = (y % step) / step
        const u = a * a * (3 - 2 * a),
          w = b * b * (3 - 2 * b)
        noise[y * size + x] +=
          mix(mix(f(i, j), f(i + 1, j), u), mix(f(i, j + 1), f(i + 1, j + 1), u), w) *
          (0.19 + step ** 0.42 * 0.09)
      }
  }
  for (let i = 0; i < size * size; i++) {
    d[4 * i] = Math.min(255, Math.max(0, Math.round((noise[i] + 0.5) * 255)))
    d[4 * i + 1] = 255 * rng()
    const x = ((i % size) * tau) / size,
      y = (Math.floor(i / size) * tau) / size
    d[4 * i + 2] =
      128 +
      40 * sin(y * 12 + 3 * cos(x * 2 - y)) +
      23 * cos(y * 17 + x * 3) +
      18 * sin(x * 4 - 27 * y + sin(3 * x) * 1.8) +
      34 * noise[i]
    d[4 * i + 3] = 255
  }
  const t = new DataTexture(d, size, size, RGBAFormat)
  t.wrapS = t.wrapT = RepeatWrapping
  t.magFilter = LinearFilter
  t.minFilter = LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.needsUpdate = true
  return t
}
export async function paint() {
  const loader = new TextureLoader()
  const [illustration, ice] = await Promise.all([
    loader.loadAsync('/prints/alpine-plate.webp'),
    loader.loadAsync('/scenes/cabin-morning.webp'),
  ])
  const uniforms = {
    day: new Uniform(0),
    time: new Uniform(0),
    pull: new Uniform(0),
    rough: new Uniform(surfaceTexture()),
    room: new Uniform(0),
    illustration: new Uniform(illustration),
    ice: new Uniform(ice),
    viewSize: new Uniform(new Vector2(1, 1)),
    bounce: new Uniform<Texture | null>(null),
    shadeMap: new Uniform<Texture | null>(null),
    openShadeMap: new Uniform<Texture | null>(null),
    lightSpace: new Uniform(new Matrix4()),
    depthPass: new Uniform(false),
    tree: new Uniform<Texture | null>(null),
    spark: new Uniform(0),
    hot: new Uniform(0),
    rings: new Uniform(Array.from({ length: 5 }, () => new Vector3(0, 0, -99))),
  }
  return uniforms
}
export type Paint = Awaited<ReturnType<typeof paint>>
export function material(u: Paint, mode: 'solid' | 'glass' | 'shade' | 'roof' = 'solid') {
  const solid = mode === 'solid'
  return new ShaderMaterial({
    uniforms: u,
    side: DoubleSide,
    transparent: !solid,
    forceSinglePass: true,
    depthWrite: solid || mode === 'roof',
    defines:
      mode === 'glass'
        ? { GLASS: 1 }
        : mode === 'shade'
          ? { SHADE: 1 }
          : mode === 'roof'
            ? { ROOF: 1 }
            : {},
    vertexShader: `
      attribute vec4 tone;
      varying vec3 P,N;
      varying vec4 T;
      varying vec2 U;
      void main(){
        vec4 v=vec4(position,1.);
        vec3 n=normal;
        #ifdef USE_INSTANCING
          v=instanceMatrix*v;
          n=mat3(instanceMatrix)*n;
        #endif
        vec4 world=modelMatrix*v;
        P=world.xyz;
        N=normalize(mat3(modelMatrix)*n);
        T=tone;U=uv;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader: `
      uniform float day,time,pull,room,spark,hot;
      uniform sampler2D rough,tree,illustration,shadeMap,openShadeMap;
      uniform mat4 lightSpace;
      uniform bool depthPass;
      float shade(vec3 p,vec3 n){
         vec3 q=(lightSpace*vec4(p+.029*n,1.)).xyz*.5+.5;
         float edge=max(abs(q.x-.5),abs(q.y-.5));
         if(edge>.499||q.z<0. || q.z>1.)return 0.;
         float sum=0.;
         float lift=smoothstep(.08,.88,pull);
         for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
           vec2 uv=q.xy+vec2(float(i),float(j))/1536.;
           if(lift<1.) sum+=(1.-lift)*smoothstep(.00025,.00136,q.z-texture2D(shadeMap,uv).r);
           if(lift>0.) sum+=lift*smoothstep(.00025,.00136,q.z-texture2D(openShadeMap,uv).r);
         }
         return sum*(1.-smoothstep(.38,.499,edge))/9.;
      }
      varying vec3 P,N;
      varying vec4 T;
      varying vec2 U;
      float power(vec3 r){return 1./(1.+dot(r,r));}
      float sat(float n){return clamp(n,0.,1.);}
      void main(){
        if(cameraPosition.y<0. && P.y<0.)discard;
        vec3 n=normalize(N);
        vec3 camera=normalize(cameraPosition-P);
        vec3 base=T.rgb;
        float k=T.w;
        float a=1.;
        float facing=clamp(abs(dot(n,camera)),0.,1.);
        #ifdef SHADE
          // Light occlusion under objects, with no hard contact-mask edges.
          float occlusion=pow(max(1.-length((U-.5)*2.),0.),1.76);
          gl_FragColor=vec4(0.035,0.022,0.022,base.r*occlusion);
          return;
        #endif
        #ifdef GLASS
          vec3 r=reflect(-camera,n);
          float glint=pow(1.-facing,2.);
          float peaks=texture2D(rough,vec2(r.x*.5+0.2,r.y*.3)).r;
          float ref=smoothstep(.11,.15,r.y+peaks*.24);
          base=mix(vec3(.08,.165,.25),vec3(.38,.58,.74),ref)*(.76+.27*peaks);
          base+=day*vec3(.33,.28,.2);
          float gloss=texture2D(rough,vec2(P.x*.09,P.y*.002)).r;
          float seam=.18*exp(-abs(fract(r.x*.9+r.y*.4+.3)-.4)*54.);
          a=(.103+.154*day+min(.45,glint)+seam+.062*gloss)*(1.-pull)*(1.-.7*room);
          gl_FragColor=vec4(base,a);
          return;
        #endif
        if(depthPass){
           if(abs(k-8.)<.3&&texture2D(tree,U).a<.375)discard;
           gl_FragColor=vec4(1.);
           return;
        }
        vec2 plane=abs(n.y)>.53?P.xz:(abs(n.z)>.56?P.xy:P.zy);
        vec3 chip=texture2D(rough,plane*.28).rgb;
        bool timber=abs(k-1.)<.3;
        bool snow=abs(k-2.)<.3;
        bool foliage=abs(k-8.)<.3;
        bool metallic=abs(k-6.)<.3;
        if(foliage){
          vec4 f=texture2D(tree,U);
          if(f.a<.375)discard;
          base*=f.rgb;
          n=normalize(n*vec3(.7,.26,.7)+vec3(0.,.87,0.));
        } else if(timber){
          float grain=texture2D(rough,vec2(U.x*1.37,U.y*.21+.006*chip.r)).r;
          float fine=texture2D(rough,vec2(U.x*6.,U.y*.7)).r;
          base*=.79+.26*grain+.14*fine+.07*chip.g;
          base*=.82+.18*smoothstep(0.,.024,min(U.x,1.-U.x));
        } else if(snow){
          base*=.892+.14*chip.r+.052*chip.g;
        }else if(abs(k-9.)<.3){
          float ink=texture2D(illustration,U).r;
          base*=.4+.64*ink;
        }else if(abs(k-10.)<.3){
          base*=.89+.17*chip.g;
        }else if(k<.1){
          base*=.84+.22*chip.r+.10*chip.g;
        }
        vec3 amber=vec3(1.,.605,.258);
        vec3 key=normalize(vec3(-.62,.69,.31));
        float l=sat(dot(n,key));
        float rim=pow(1.-facing,3.);


        float sun=.5+.5*n.y;
        vec3 rgb=base*(mix(vec3(.115,.171,.245),vec3(.43,.49,.57),day)*(.46+.54*sun)+
          mix(vec3(.13,.185,.235),vec3(.585,.489,.364),day)*l);
        if(snow || foliage){
          rgb=base*mix( vec3(.117,.18,.259)+vec3(.163,.21,.25)*sun+vec3(.127,.165,.22)*l,
                    vec3(.43,.51,.62)+vec3(.22,.21,.19)*sun+vec3(.52,.422,.295)*l,day);
          if(snow){
            float chimney=length((P.xz-vec2(2.443,-1.855))*vec2(1.,.803));
            if(P.y>4.) rgb*=.60+.4*smoothstep(.34,1.306,chimney);
            rgb+=rim*vec3(.074,.09,.115);
            rgb+=day*.18*pow(chip.g,10.)*l;
          }
        }
        if(room<.5){
          if(dot(P,P)<1070.&&!foliage)rgb*=1.-mix(.344,.438,day)*shade(P,n);
          float master=(.742+.115*hot)*(1.-.25*day)+.015*sin(time*1.3);
          float x=abs(P.x);
          float inHouse=(1.-smoothstep(3.40,4.25,x))*(1.-smoothstep(-.26,.50,P.z))*smoothstep(-8.3,-6.9,P.z)*smoothstep(.55,1.,P.y);
          inHouse*=1.-smoothstep(8.23,8.94,P.y+x*1.28);
          float den=power((P-vec3(-1.2,2.35,-2.66))*vec3(.48,.65,.53));
          float loft=power((P-vec3(.75,5.75,-3.72))*vec3(.54,.65,.40));
          float fire=power((P-vec3(2.42,1.75,-1.42))*1.55)*spark;
          float lamp=power((P-vec3(3.08,2.26,-5.267))*2.6);
          float local=(.49+1.25*den+1.44*loft+fire*2.6+lamp*1.45)*inHouse*master;
          vec3 warm=vec3(1.,.694,.412);
          rgb+=base*warm*local*(.72+.28*sun);
          rgb+=vec3(.135,.056,.019)*local;
          float floorDist=abs(P.y-4.108);
          if(floorDist<.011 && n.y>.76 && P.z<0.){
            float bed=length(max(abs(P.xz-vec2(.15,-4.38))-vec2(1.48,1.56),vec2(0.)));
            rgb*=.49+.51*smoothstep(.02,.625,bed);
          }
          // Dusk skylight around the roof eaves and under the open veranda.
          if(n.y>.5 && P.y<1.06 && P.z>.12){
            float shelter=1.-smoothstep(3.51,5.3,x);
            rgb*=1.-.30*shelter*(1.-smoothstep(.12,2.04,P.z));
          }
          vec3 s=P-vec3(0.,2.4,.15);
          float spill=power(s*vec3(.29,.46,.73))*(.58+.31*hot);
          float lamps=power((P-vec3(3.3*sign(P.x),2.67,.1))*2.1);
          spill+=lamps*1.22;
          spill+=power((P-vec3(3.8,2.2,-3.6))*vec3(2.,1.,.6))*.6;
          spill+=power((P-vec3(-2.96,1.13,2.4))*2.3)*1.31;
          spill+=power((P-vec3(-6.05,1.,5.58))*2.55)*1.55;
          spill*=1.-smoothstep(3.95,6.1,P.y);
          rgb+=(base*.73+.18)*amber*spill*(1.-.66*day);
          if(snow && P.y<1.5){
             rgb*=.55+.45*smoothstep(-.05,.62,P.y);
             rgb*=1.-.43*(1.-smoothstep(0.,1.8,length(max(vec2(x-4.,P.z-1.7),0.))));
          }
          if(k<.15)rgb*=mix(.45,1.,smoothstep(.04,.44,P.y));
          if(foliage)rgb*=.76+.24*sat((P.y-1.)/6.);

        }else{
          // A cool window, oak bounce and a focused pool from the reading light.
          vec3 toBulb=vec3(-1.05,1.64,-.28)-P;
          float pool=power(toBulb*1.87)*(.48+1.6*sat(dot(n,normalize(toBulb))));
          float cone=dot(normalize(toBulb),normalize(vec3(-.47,1.,-.09)));
          float spot=smoothstep(.55,.93,cone);
          vec3 warm=vec3(1.,.683,.37);
          float glow=(.13+pool*(.72+2.85*spot))*(1.-day*.46);
          float win=sat(.34-.63*n.z+.57*n.y);
          float side=1.-.63*smoothstep(1.65,4.1,abs(P.x));
          rgb=base*(mix(vec3(.116,.13,.16)+vec3(.165,.26,.4)*win,vec3(.47,.46,.46)+vec3(.60,.565,.51)*win,day)*side+glow*warm);
          rgb+=warm*glow*.045;
          rgb+=base.r*vec3(.045,.042,.033)*rim;
          rgb+=vec3(.12,.15,.16)*power((P-vec3(.27,1.26,-.36))*3.);
          rgb+=vec3(.45,.305,.15)*base*power((P-vec3(-3.05,2.32,-.65))*1.66);
          // Raking light from the picture rails, side window and hearth.
          float west=smoothstep(2.31,4.11,-P.x);
          float east=smoothstep(1.47,3.93,P.x);
          float north=smoothstep(5.54,7.55,P.z);
          vec3 honey=vec3(1.,.718,.426);
          float lights=0.;
          float xx=abs(P.z-3.24);
          float v=2.962-P.y;
          float radius=.49+max(v,0.)*.292;
          float beam=exp(-pow(min(xx,abs(xx-1.982))/radius,2.));
          float height=exp(-abs(v)*.604)*smoothstep(-.04,.253,v);
          lights+=west*(.12+1.49*beam*height);
          lights+=north*(.12+1.54*exp(-pow((abs(abs(P.x)-1.094))/radius,2.))*height);
          lights+=1.01*power((P-vec3(.0,.958,7.247))*2.4);
          lights+=1.05*power((P-vec3(-3.855,1.0,5.59))*2.7);
          lights+=east*.119+power((P-vec3(3.516,1.86,6.02))*1.68)*1.24;
          lights+=.21*smoothstep(2.66,4.86,P.y);
          float baseLight=exp(-abs(P.y-1.4)*.14);
          lights+=.104*baseLight*smoothstep(.95,2.54,P.z);
          rgb+=(base+.035)*honey*lights*(.79-.29*day);
          float hearth=power((P-vec3(3.07,.784,3.24))*1.057);
          rgb+=(base+.049)*vec3(1.,.47,.189)*hearth*(.93+spark*.66)*(1.-.32*day);
          vec3 window=vec3(4.28,1.94,1.26)-P;
          float edge=power(window*.54)*(.46+.54*sat(dot(normalize(window),n)));
          rgb+=base*mix(vec3(.22,.41,.68),vec3(.98,.924,.814),day)*edge;
          rgb*=.68+.32*smoothstep(.0,.341,P.y);
          if(timber){
            vec2 grainPos=vec2(plane.x*.55,plane.y*4.1);
            float flow=texture2D(rough,grainPos*.082).r;
            float streak=texture2D(rough,grainPos+flow*.08).r;
            rgb*=.91+.20*streak;
          }
          if(metallic)rgb*=.81;
          if(abs(k-9.)<.2)rgb=base*vec3(1.3,1.14,.82);
          if(k>10.8)rgb=base*(.94+.14*day);
        }
        if(metallic){
          float spec=pow(sat(dot(n,normalize(camera+key))),19.);
          float brushed=sin(n.x*7.+n.y*4.)*.18+.24;
          rgb+=base*(rim*.38+spec*.7+brushed*.52)+spec*.32;
        }
        if(abs(k-3.)<.22){
          rgb=base*(.64+.25*day+.14*n.y);
        }
        if(abs(k-4.)<.22){
          rgb=base*(.86+.11*hot+.11*sun);
        }
        if(abs(k-7.)<.22){
          float ink=1.-texture2D(illustration,U).r;
          rgb=base*(.72+.28*U.y)+vec3(.96,.855,.652)*ink*.92;
        }
        float dist=length(P-cameraPosition);
        float fog=1.-exp(-max(0.,dist-34.)*mix(.016,.023,day));
        float air=1.-smoothstep(1.,8.,P.y);
        fog=min(.995,fog*(.78+air*.34));
        vec3 haze=mix(vec3(.088,.16,.235),vec3(.741,.793,.821),day);
        rgb=mix(rgb,haze,fog);
        // Roll off highlights without clipping the grain in the brightest timber.
        if(k<3.){
          vec3 e=max(rgb-.775,vec3(0.));
          rgb=rgb-e+e/(1.+e*3.96);
        }
        #ifdef ROOF
          a=1.-smoothstep(.24,.86,pull);
        #endif
        gl_FragColor=vec4(rgb,a);
      }`,
  })
}

export function firmament(u: Paint) {
  const surface = new ShaderMaterial({
    uniforms: u,
    depthTest: false,
    depthWrite: false,
    vertexShader: `
    varying vec3 ray;
    void main(){
      vec2 slope=(position.xy+vec2(projectionMatrix[2].xy))/vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
      ray=vec3(slope,-1.)*mat3(viewMatrix);
      gl_Position=vec4(position.xy,1.,1.);
    }`,
    fragmentShader: `
    varying vec3 ray;
    uniform float day,time,room;
    uniform sampler2D rough;
    float star(vec2 p){
      vec2 cell=floor(p);
      vec2 id=fract(sin(vec2(dot(cell,vec2(16.13,41.77)),dot(cell,vec2(1.13,54.46))))*5157.);
      float d=length(fract(p)-.18-.63*id);
      return smoothstep(.964,1.,id.y)*exp(-d*21.)*(.77+.23*cos(id.x*81.+.72*time));
    }
    void main(){
      vec3 dir=normalize(ray);
      if(room>.5)dir=vec3(-dir.z,dir.y,dir.x);
      float elevation=dir.y/max(.06,length(dir.xz));
      float phi=atan(dir.x,-dir.z);
      float h=max(0.,dir.y);
      float band=pow(1.-clamp(h*1.6,0.,1.),2.35);
      vec3 horizon=mix(vec3(.302,.437,.59),vec3(.998,.865,.687),day);
      vec3 zenith=mix(vec3(.056,.118,.205),vec3(.365,.58,.793),day);
      vec3 col=mix(zenith,horizon,band);
      col+=vec3(.035,.071,.105)*smoothstep(.0,.3,h)*(1.-smoothstep(.3,.65,h));
      vec2 uv=dir.xz/(.059+h)*.139;
      float cirrus=texture2D(rough,uv+vec2(.0017*time,.00044*time)).r;
      cirrus+=.55*texture2D(rough,uv*2.557+vec2(.003*time,.001*time)).r;
      cirrus+=.236*texture2D(rough,uv*5.711+vec2(.0065*time,.002*time)).r;
      float cloud=smoothstep(.8,1.45,cirrus)*(.45+.2*day);
      col=mix(col,mix(vec3(.237,.317,.419),vec3(1.,.91,.814),day),cloud);
      float meteorTime=mod(time+15.68,21.);
      vec2 q=vec2(phi+.634,elevation-.339);
      vec2 comet=vec2(dot(q,vec2(.907,.421)),dot(q,vec2(.421,-.907)));
      float flight=meteorTime*.404-.303+comet.x;
      float streak=(1.-smoothstep(0.,.112,flight))*smoothstep(-.002,.001,flight);
      col+=vec3(.77,.865,1.)*streak*exp(-abs(comet.y)*1210.)*
           smoothstep(0.,.35,meteorTime)*(1.-smoothstep(.87,1.14,meteorTime))*(1.-day);
      float starshine=star(vec2(phi*130.,atan(elevation)*130.))*.85+star(vec2(phi*250.,elevation*250.))*.34;
      col+=starshine*smoothstep(.08,.34,h)*(1.-day)*(1.-cloud);
      gl_FragColor=vec4(col,1.);
    }`,
  })
  const mesh = new Mesh(new PlaneGeometry(2, 2), surface)
  mesh.name = 'World-space sky · stars and moving cirrus'
  mesh.renderOrder = -100
  mesh.frustumCulled = false
  return mesh
}
