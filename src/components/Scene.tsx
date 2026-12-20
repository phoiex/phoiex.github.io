import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import './sceneEntry.css'

const PORTRAIT_QUERY = '(max-aspect-ratio: 9/10)'
const MAX_RIPPLES = 8
const MOTION_QUERY = '(prefers-reduced-motion: reduce)'

// Bounds in half-resolution source pixels, shared by the two lighting variants.
const landscape = {
  w: 1280,
  h: 720,
  anchorX: 0.8,
  anchorY: 0.43,
  x: 867,
  y: 229,
  width: 290,
  height: 235,
  windowX: 0.77,
  windowY: 0.525,
}
const portrait = {
  w: 426,
  h: 923,
  anchorX: 0.6,
  anchorY: 0.57,
  x: 236,
  y: 537,
  width: 172,
  height: 141,
  windowX: 0.71,
  windowY: 0.68,
}

// Reverse coverUv and the shader's camera push so only the cabin is interactive.
function positionEntry(
  entry: HTMLButtonElement,
  viewW: number,
  viewH: number,
  image: typeof landscape,
  zoom = 1.012,
  offsetX = 0,
  offsetY = 0,
) {
  const scale = Math.max(viewW / image.w, viewH / image.h)
  const x = (viewW - image.w * scale) * image.anchorX + (image.x - offsetX * image.w) * scale
  const y = (viewH - image.h * scale) * image.anchorY + (image.y - offsetY * image.h) * scale
  const tx = Math.round(x * zoom + viewW * 0.75 * (1 - zoom))
  const ty = Math.round(y * zoom + viewH * 0.54 * (1 - zoom))
  // Keep text-independent cues at native pixel resolution as the camera moves.
  const w = Math.round(image.width * scale * zoom)
  const h = Math.round(image.height * scale * zoom)
  const transform = `translate(${tx}px,${ty}px)`
  if (entry.style.transform !== transform) entry.style.transform = transform
  if (entry.style.width !== w + 'px') entry.style.width = w + 'px'
  if (entry.style.height !== h + 'px') entry.style.height = h + 'px'
}

// Let the visitor see the windows brighten before the pointer reaches the cabin.
// There is no step in brightness at the edge of the clickable area.
function proximity(x: number, y: number, box: DOMRect) {
  const dx = Math.max(0, box.left - x, x - box.right) / Math.max(innerWidth * 0.295, box.width)
  const dy = Math.max(0, box.top - y, y - box.bottom) / Math.max(innerHeight * 0.34, box.height)
  const t = Math.max(0, 1 - Math.hypot(dx, dy))
  return t * t * (3 - 2 * t)
}

type Device = Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
type Ripple = { x: number; y: number; time: number; strength: number }

const VERTEX_SHADER = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5);
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`

const FRAGMENT_SHADER = `
precision highp float;

varying vec2 v_uv;

uniform sampler2D u_night;
uniform sampler2D u_morning;
uniform float u_mix;
uniform float u_time;
uniform vec2 u_res;
uniform vec2 u_imgRes;
uniform vec2 u_anchor;
uniform vec2 u_mouse;
uniform float u_hover;
uniform float u_reflection;
uniform float u_scroll;
uniform float u_waterLine;
uniform vec2 u_cabinPos;
uniform vec4 u_ripples[${MAX_RIPPLES}];

vec2 coverUv(vec2 screenUv, vec2 viewSize, vec2 texSize, vec2 anchor) {
  float viewAspect = viewSize.x / max(viewSize.y, 1.0);
  float texAspect = texSize.x / max(texSize.y, 1.0);
  vec2 scale = vec2(1.0);
  if (viewAspect > texAspect) {
    scale.y = texAspect / viewAspect;
  } else {
    scale.x = viewAspect / texAspect;
  }
  return (screenUv - anchor) * scale + anchor;
}

void main() {
  // Subtle cinematic camera push toward the glowing cabin window as you scroll into Act II
  vec2 zoomCenter = vec2(0.75, 0.54);
  float zoom = 1.012 + u_scroll * 0.095;
  vec2 zUv = (v_uv - zoomCenter) / zoom + zoomCenter;
  vec2 baseUv = coverUv(zUv, u_res, u_imgRes, u_anchor);

  // Depth-weighted parallax: ultra-calm, stately cinematic camera breath (never jerky)
  float verticalDepth = smoothstep(0.12, 0.94, baseUv.y);
  float cabinZone = smoothstep(0.46, 0.88, baseUv.x) * smoothstep(0.24, 0.68, baseUv.y);
  float depthWeight = mix(0.08, 0.42, verticalDepth) + cabinZone * 0.10;

  vec2 parallax = vec2(
    u_mouse.x * 0.0042 * depthWeight,
    u_mouse.y * 0.0028 * depthWeight + u_scroll * 0.022 * verticalDepth
  );

  vec2 uv = baseUv + parallax;

  // Lake water mask: clean sharp transition right at shoreline
  float waterMask = smoothstep(u_waterLine - 0.008, u_waterLine + 0.018, uv.y);
  float waterDepth = clamp((uv.y - u_waterLine) / max(1.0 - u_waterLine, 0.01), 0.0, 1.0);

  // Natural gentle lake ripples (single-pass crisp refraction, zero ghosting)
  vec2 waveOffset = vec2(0.0);
  float rippleSparkle = 0.0;

  if (waterMask > 0.001) {
    float perspectiveFreq = mix(58.0, 22.0, sqrt(waterDepth));
    float w1 = sin(uv.y * perspectiveFreq + uv.x * 10.0 + u_time * 1.15);
    float w2 = sin(uv.y * (perspectiveFreq * 1.72) - uv.x * 16.0 - u_time * 0.82);
    float w3 = cos(uv.x * 28.0 + uv.y * 18.0 + u_time * 0.55);

    float amp = (0.00055 + 0.0022 * waterDepth) * waterMask;
    waveOffset.x += (w1 * 0.55 + w2 * 0.35 + w3 * 0.1) * amp;
    waveOffset.y += (w2 * 0.45 - w1 * 0.25) * amp * 0.32;

    // Interactive circular physical ripples triggered by cursor movement / click on lake
    float aspect = u_res.x / max(u_res.y, 1.0);
    for (int i = 0; i < ${MAX_RIPPLES}; i++) {
      vec4 rp = u_ripples[i];
      if (rp.w > 0.001) {
        float age = u_time - rp.z;
        if (age > 0.0 && age < 3.4) {
          vec2 delta = v_uv - rp.xy;
          // Perspective compression so ripples look flat on the water surface
          vec2 pDelta = vec2(delta.x * aspect, delta.y * 2.55);
          float dist = length(pDelta);
          float radius = age * 0.26;
          float band = exp(-pow(abs(dist - radius) * 18.0, 2.0));
          float fade = exp(-age * 1.08) * rp.w;
          float ring = sin((dist - radius) * 58.0) * band * fade;
          vec2 dir = dist > 0.0005 ? pDelta / dist : vec2(0.0);
          waveOffset.x += dir.x * ring * 0.0075 * waterMask;
          waveOffset.y += dir.y * ring * 0.0032 * waterMask;
          rippleSparkle += max(0.0, ring) * 0.24 * waterMask;
        }
      }
    }
  }

  vec2 sampleUv = clamp(uv + waveOffset, vec2(0.001), vec2(0.999));

  vec3 nightCol = texture2D(u_night, sampleUv).rgb;
  vec3 morningCol = texture2D(u_morning, sampleUv).rgb;

  // Optical twilight sweep when transitioning between Snow Night and Morning Paper
  float sweep = clamp((u_mix * 1.38) - (1.0 - baseUv.x) * 0.22 - baseUv.y * 0.16, 0.0, 1.0);
  float smoothMix = smoothstep(0.0, 1.0, sweep);
  vec3 col = mix(nightCol, morningCol, smoothMix);

  // Give the lit glass a warmer response than the surrounding snow.
  float warmth = smoothstep(0.04, 0.32, col.r - col.b);
  float visibility = 1.0 - smoothstep(0.0, 0.42, u_scroll);
  vec2 winDelta = (uv - u_cabinPos) * vec2(u_imgRes.x / u_imgRes.y, 1.0);
  float winGlow = exp(-dot(winDelta, winDelta) * 26.0);
  float nightStrength = 1.0 - smoothMix * 0.68;
  vec3 amber = vec3(0.98, 0.68, 0.30);
  // Preserve the photographic highlights. Warm the glass and the timber
  // immediately around it while leaving the roof and snow at their natural values.
  vec2 door = (uv - u_cabinPos - vec2(-0.011, 0.06)) * vec2(u_imgRes.x / u_imgRes.y,1.);
  float pool = exp(-dot(door, door) * 148.0);
  float glass = winGlow * winGlow * (0.047 + 0.28 * warmth) + pool * (0.085 + 0.13 * warmth);
  float radiance = 0.032 * nightStrength * winGlow + glass * u_hover * visibility;
  col += amber * radiance * (1.0 - waterMask) * (1.0 - 0.58 * col);

  // Shimmering golden cabin reflection on the lake directly below the cabin
  if (waterMask > 0.01) {
    float refX = abs(uv.x - u_cabinPos.x);
    float refColumn = exp(-pow(refX / (0.052 + waterDepth * 0.048), 2.0));
    float shimmer = 0.55 + 0.45 * sin(uv.y * 92.0 - u_time * 2.1 + uv.x * 24.0);
    vec3 refTint = mix(vec3(1.0, 0.72, 0.34), vec3(0.95, 0.82, 0.62), smoothMix);
    col += refTint * refColumn * shimmer * waterMask *
        (0.048 * nightStrength + (0.085 + 0.28 * warmth) * u_reflection * visibility);

    // Soft caustic light highlight on interactive water ripples
    vec3 rippleTint = mix(vec3(0.75, 0.85, 0.94), vec3(1.0, 0.97, 0.90), smoothMix);
    col += rippleTint * rippleSparkle * (0.65 + 0.6 * refColumn);
  }

  // Gentle vignette keeping edges grounded without muddying the alpine crispness
  float vig = 1.0 - smoothstep(0.35, 1.32, length((v_uv - vec2(0.55, 0.48)) * vec2(1.05, 1.15)));
  col *= mix(0.84, 1.0, vig);

  gl_FragColor = vec4(col, 1.0);
}
`

function compileShader(gl: WebGLRenderingContext, type: number, src: string) {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, src)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader)
    return null
  }
  return shader
}

function createTexture(gl: WebGLRenderingContext, img: HTMLImageElement) {
  const tex = gl.createTexture()
  if (!tex) return null
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
  return tex
}

type SceneProps = { light: boolean; onEnter: () => void; enterLabel: string }

export default function Scene({ light, onEnter, enterLabel }: SceneProps) {
  const entryRef = useRef<HTMLButtonElement>(null)
  const keyboardFocus = useRef(false)
  const approach = useRef(0)
  const [entering, setEntering] = useState(false)
  const timers = useRef<number[]>([])
  const stageRef = useRef<HTMLDivElement>(null)
  const glCanvasRef = useRef<HTMLCanvasElement>(null)
  const fxCanvasRef = useRef<HTMLCanvasElement>(null)
  const targetMixRef = useRef(light ? 1 : 0)

  function enter() {
    const stage = stageRef.current
    const entry = entryRef.current
    if (!entry || !stage || entering) return
    if (window.matchMedia(MOTION_QUERY).matches) return onEnter()

    const frame = stage.getBoundingClientRect()
    const cabin = entry.getBoundingClientRect()
    const x = cabin.left - frame.left + cabin.width * 0.352
    const y = cabin.top - frame.top + cabin.height * 0.827
    stage.style.transformOrigin = `${x}px ${y}px`
    stage.style.setProperty('--door-tx', (frame.width / 2 - x) * 0.97 + 'px')
    stage.style.setProperty('--door-ty', (frame.height / 2 - y) * 0.97 + 'px')
    stage.classList.add('is-entering')
    setEntering(true)
    timers.current = [
      window.setTimeout(() => {
        onEnter()
        stage.classList.remove('is-entering')
        document
          .querySelector<HTMLElement>('.cabin-interior')
          ?.animate([{ transform: 'scale(1.065)' }, { transform: 'scale(1)' }], {
            duration: 790,
            easing: 'cubic-bezier(.12,.7,.24,1)',
          })
      }, 465),
      window.setTimeout(() => setEntering(false), 860),
    ]
  }

  useEffect(() => {
    const stage = stageRef.current
    const entry = entryRef.current
    if (!stage || !entry) return
    const tall = window.matchMedia(PORTRAIT_QUERY)
    const motion = window.matchMedia(MOTION_QUERY)
    const align = () => {
      const image = tall.matches ? portrait : landscape
      positionEntry(entry, stage.clientWidth, stage.clientHeight, image)
    }
    const setLight = (amount: number) => {
      approach.current = amount
      if (!stage.classList.contains('webgl-ready') || motion.matches) {
        entry.style.setProperty('--proximity', String(amount))
      }
    }
    const point = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      if (window.scrollY > window.innerHeight * 0.5) {
        if (approach.current) setLight(0)
        return
      }
      setLight(proximity(event.clientX, event.clientY, entry.getBoundingClientRect()))
    }
    const away = () => setLight(0)
    align()
    window.addEventListener('pointermove', point, { passive: true })
    document.addEventListener('pointerleave', away)
    window.addEventListener('blur', away)
    window.addEventListener('resize', align)
    motion.addEventListener('change', align)
    return () => {
      timers.current.forEach(clearTimeout)
      window.removeEventListener('pointermove', point)
      document.removeEventListener('pointerleave', away)
      window.removeEventListener('blur', away)
      window.removeEventListener('resize', align)
      motion.removeEventListener('change', align)
    }
  }, [])

  useEffect(() => {
    targetMixRef.current = light ? 1 : 0
  }, [light])

  useEffect(() => {
    const stage = stageRef.current
    const glCanvas = glCanvasRef.current
    const fxCanvas = fxCanvasRef.current
    if (!stage || !glCanvas || !fxCanvas) return

    const motionQuery = window.matchMedia(MOTION_QUERY)
    const portraitQuery = window.matchMedia(PORTRAIT_QUERY)
    const device = navigator as Device
    const lowPower =
      Boolean(device.connection?.saveData) ||
      (device.deviceMemory ?? 8) <= 2 ||
      (window.matchMedia('(pointer: coarse)').matches && (device.hardwareConcurrency ?? 8) <= 4)

    if (lowPower || motionQuery.matches) return

    const gl = glCanvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
    })
    const fx = fxCanvas.getContext('2d')
    if (!gl || !fx) return

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER)
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER)
    if (!vs || !fs) return

    const program = gl.createProgram()
    if (!program) return
    gl.attachShader(program, vs)
    gl.attachShader(program, fs)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
    gl.useProgram(program)

    const quad = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, quad)
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    )
    const posLoc = gl.getAttribLocation(program, 'a_pos')
    gl.enableVertexAttribArray(posLoc)
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0)

    const uniforms = {
      night: gl.getUniformLocation(program, 'u_night'),
      morning: gl.getUniformLocation(program, 'u_morning'),
      mix: gl.getUniformLocation(program, 'u_mix'),
      time: gl.getUniformLocation(program, 'u_time'),
      res: gl.getUniformLocation(program, 'u_res'),
      imgRes: gl.getUniformLocation(program, 'u_imgRes'),
      anchor: gl.getUniformLocation(program, 'u_anchor'),
      mouse: gl.getUniformLocation(program, 'u_mouse'),
      hover: gl.getUniformLocation(program, 'u_hover'),
      reflection: gl.getUniformLocation(program, 'u_reflection'),
      scroll: gl.getUniformLocation(program, 'u_scroll'),
      waterLine: gl.getUniformLocation(program, 'u_waterLine'),
      cabinPos: gl.getUniformLocation(program, 'u_cabinPos'),
      ripples: gl.getUniformLocation(program, 'u_ripples'),
    }

    let texNight: WebGLTexture | null = null
    let texMorning: WebGLTexture | null = null
    let imgW = 2560
    let imgH = 1440
    let disposed = false
    let ready = false
    let painted = false

    const loadSceneImages = () => {
      const mobile = portraitQuery.matches
      ready = false
      painted = false
      stage.classList.remove('webgl-ready')
      const nightSrc = mobile ? '/scenes/cabin-night-mobile.webp' : '/scenes/cabin-night.webp'
      const morningSrc = mobile ? '/scenes/cabin-morning-mobile.webp' : '/scenes/cabin-morning.webp'

      const imgN = new Image()
      const imgM = new Image()
      imgN.decoding = 'async'
      imgM.decoding = 'async'

      let loaded = 0
      const onLoaded = () => {
        if (disposed || mobile !== portraitQuery.matches) return
        loaded += 1
        if (loaded === 2) {
          imgW = imgN.naturalWidth || 2560
          imgH = imgN.naturalHeight || 1440
          if (texNight) gl.deleteTexture(texNight)
          if (texMorning) gl.deleteTexture(texMorning)
          texNight = createTexture(gl, imgN)
          texMorning = createTexture(gl, imgM)
          if (texNight && texMorning) {
            gl.activeTexture(gl.TEXTURE0)
            gl.bindTexture(gl.TEXTURE_2D, texNight)
            gl.uniform1i(uniforms.night, 0)
            gl.activeTexture(gl.TEXTURE1)
            gl.bindTexture(gl.TEXTURE_2D, texMorning)
            gl.uniform1i(uniforms.morning, 1)
            ready = true
          }
        }
      }

      imgN.onload = onLoaded
      imgM.onload = onLoaded
      imgN.src = nightSrc
      imgM.src = morningSrc
    }

    loadSceneImages()

    let width = 0
    let height = 0
    let dpr = 1
    let currentMix = targetMixRef.current
    let mouseTargetX = 0
    let mouseTargetY = 0
    let mouseX = 0
    let mouseY = 0
    let hover = 0
    let reflection = 0
    let elapsed = 0
    let prevTs = 0
    let rafId = 0
    let visible = true
    let lastRippleTs = 0
    let rippleIdx = 0

    const ripples: Ripple[] = Array.from({ length: MAX_RIPPLES }, () => ({
      x: 0.5,
      y: 0.8,
      time: -10,
      strength: 0,
    }))
    const rippleData = new Float32Array(MAX_RIPPLES * 4)

    // Layered snow & stars particles rendered crisply on Retina 2D overlay
    const flakes = Array.from({ length: 95 }, () => ({
      x: Math.random(),
      y: Math.random(),
      depth: 0.25 + Math.random() * 0.75,
      phase: Math.random() * Math.PI * 2,
      drift: (Math.random() - 0.35) * 0.6,
    }))

    const stars = Array.from({ length: 28 }, () => ({
      x: 0.04 + Math.random() * 0.88,
      y: 0.03 + Math.random() * 0.32,
      r: 0.6 + Math.random() * 1.1,
      phase: Math.random() * Math.PI * 2,
      speed: 0.6 + Math.random() * 1.2,
    }))

    function spawnRipple(nx: number, ny: number, strength: number) {
      ripples[rippleIdx] = { x: nx, y: ny, time: elapsed, strength }
      rippleIdx = (rippleIdx + 1) % MAX_RIPPLES
    }

    function resize() {
      if (!stage || !glCanvas || !fxCanvas || !gl || !fx) return
      width = stage.clientWidth
      height = stage.clientHeight
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      glCanvas.width = Math.max(1, Math.round(width * dpr))
      glCanvas.height = Math.max(1, Math.round(height * dpr))
      fxCanvas.width = glCanvas.width
      fxCanvas.height = glCanvas.height
      gl.viewport(0, 0, glCanvas.width, glCanvas.height)
      fx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    function onPointerMove(e: PointerEvent) {
      if (!width || !height) return
      const rect = stage!.getBoundingClientRect()
      if (e.clientY > rect.bottom) return
      const nx = Math.min(1, Math.max(0, (e.clientX - rect.left) / width))
      const ny = Math.min(1, Math.max(0, (e.clientY - rect.top) / height))
      if (e.pointerType === 'mouse') {
        mouseTargetX = (nx - 0.5) * 2
        mouseTargetY = (ny - 0.5) * 2
      }
      const waterStart = portraitQuery.matches ? 0.72 : 0.66
      if (ny > waterStart && elapsed - lastRippleTs > 0.24) {
        spawnRipple(nx, ny, 0.72)
        lastRippleTs = elapsed
      }
    }

    function onPointerDown(e: PointerEvent) {
      if (!width || !height) return
      const target = e.target as HTMLElement | null
      if (target && target.closest('a, button, header')) return
      const rect = stage!.getBoundingClientRect()
      if (e.clientY > rect.bottom) return
      const nx = Math.min(1, Math.max(0, (e.clientX - rect.left) / width))
      const ny = Math.min(1, Math.max(0, (e.clientY - rect.top) / height))
      const waterStart = portraitQuery.matches ? 0.66 : 0.6
      if (ny > waterStart) {
        spawnRipple(nx, ny, 1.35)
        lastRippleTs = elapsed
      }
    }

    function drawAtmosphere(t: number, nightWeight: number, scrollProgress: number) {
      if (!fx) return
      fx.clearRect(0, 0, width, height)
      const tall = portraitQuery.matches
      const fadeOut = Math.max(0, 1 - scrollProgress * 1.25)
      if (fadeOut <= 0.01) return

      fx.save()
      fx.globalAlpha = fadeOut

      // Subtle twinkling alpine stars in night sky
      if (nightWeight > 0.05) {
        for (const s of stars) {
          const twinkle = 0.28 + 0.72 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase))
          fx.fillStyle = `rgba(235, 242, 255, ${(0.42 * twinkle * nightWeight).toFixed(3)})`
          fx.beginPath()
          fx.arc(s.x * width - mouseX * 4, s.y * height - mouseY * 3, s.r, 0, Math.PI * 2)
          fx.fill()
        }

        // Gentle curling chimney smoke anchored to cabin chimney
        const imgAspect = imgW / Math.max(imgH, 1)
        const viewAspect = width / Math.max(height, 1)
        const coverW = viewAspect > imgAspect ? width : height * imgAspect
        const coverH = coverW / imgAspect
        const anchorX = tall ? 0.6 : 0.8
        const anchorY = tall ? 0.57 : 0.43
        const offsetX = (width - coverW) * anchorX
        const offsetY = (height - coverH) * anchorY

        for (let i = 0; i < 12; i++) {
          const u = (t * 0.075 + i / 12) % 1
          const sx =
            offsetX +
            coverW * ((tall ? 0.824 : 0.834) + u * 0.032 + Math.sin(t * 0.7 - u * 5.2) * 0.007) -
            mouseX * 14
          const sy = offsetY + coverH * ((tall ? 0.585 : 0.345) - u * 0.13) - mouseY * 9
          const r = coverW * (0.005 + u * 0.022)
          const alpha = 0.055 * Math.sin(u * Math.PI) * nightWeight
          const grad = fx.createRadialGradient(sx, sy, 0, sx, sy, r)
          grad.addColorStop(0, `rgba(226, 236, 246, ${alpha.toFixed(3)})`)
          grad.addColorStop(1, 'rgba(226, 236, 246, 0)')
          fx.fillStyle = grad
          fx.beginPath()
          fx.arc(sx, sy, r, 0, Math.PI * 2)
          fx.fill()
        }

        // Crisp layered snowfall responding subtly to cursor breeze
        const flakeCount = Math.min(flakes.length, Math.max(40, Math.round(width / 15)))
        for (let i = 0; i < flakeCount; i++) {
          const f = flakes[i]
          const wind = mouseX * 16 * f.depth
          const fxPos =
            (((f.x * width +
              t * (6 + f.depth * 10 + f.drift * 8) +
              Math.sin(t * 0.55 + f.phase) * 18 +
              wind) %
              width) +
              width) %
            width
          const fyPos = (f.y * height + t * (14 + f.depth * 24)) % height
          const radius = 0.55 + f.depth * 1.15
          fx.fillStyle = `rgba(244, 248, 255, ${(0.22 + f.depth * 0.45) * nightWeight})`
          fx.beginPath()
          fx.arc(fxPos, fyPos, radius, 0, Math.PI * 2)
          fx.fill()
        }
      }

      // Delicate drifting alpine valley mist in morning mode
      const dayWeight = 1 - nightWeight
      if (dayWeight > 0.05) {
        for (let i = 0; i < 4; i++) {
          const drift = Math.sin(t * 0.12 + i * 2.1) * width * 0.06
          const mx = width * (0.18 + i * 0.16) + drift - mouseX * 10
          const my = height * (tall ? 0.67 : 0.61 - i * 0.015)
          const rx = width * 0.28
          const ry = height * 0.055
          fx.save()
          fx.translate(mx, my)
          fx.scale(rx, ry)
          const mistGrad = fx.createRadialGradient(0, 0, 0, 0, 0, 1)
          mistGrad.addColorStop(0, `rgba(255, 251, 242, ${(0.14 * dayWeight).toFixed(3)})`)
          mistGrad.addColorStop(1, 'rgba(255, 251, 242, 0)')
          fx.fillStyle = mistGrad
          fx.fillRect(-1, -1, 2, 2)
          fx.restore()
        }
      }

      fx.restore()
    }

    function tick(ts: number) {
      if (disposed) return
      const dt = prevTs ? Math.min((ts - prevTs) / 1000, 0.05) : 0.016
      prevTs = ts
      elapsed += dt

      // Smooth damped camera & theme optical morph
      mouseX += (mouseTargetX - mouseX) * 0.055
      mouseY += (mouseTargetY - mouseY) * 0.055
      currentMix += (targetMixRef.current - currentMix) * 0.065
      const goal = keyboardFocus.current ? 1 : approach.current
      hover += (goal - hover) * (1 - Math.exp(-dt / (goal > hover ? 0.24 : 0.42)))
      reflection += (hover - reflection) * (1 - Math.exp(-dt / 0.19))

      const scrollProgress = Math.min(1, Math.max(0, window.scrollY / Math.max(height, 1)))

      if (ready && gl) {
        const tall = portraitQuery.matches
        for (let i = 0; i < MAX_RIPPLES; i++) {
          rippleData[i * 4] = ripples[i].x
          rippleData[i * 4 + 1] = ripples[i].y
          rippleData[i * 4 + 2] = ripples[i].time
          rippleData[i * 4 + 3] = ripples[i].strength
        }

        const image = tall ? portrait : landscape
        if (entryRef.current) {
          // The shader varies depth by pixel; use the window depth at the centre of the hit area.
          const depth = tall ? 0.76 : 0.49
          const weight = 0.08 + 0.42 * depth
          positionEntry(
            entryRef.current,
            width,
            height,
            image,
            1.012 + 0.095 * scrollProgress,
            mouseX * 0.0042 * weight,
            mouseY * 0.0028 * weight + scrollProgress * 0.022 * depth,
          )
        }
        gl.uniform1f(uniforms.mix, currentMix)
        gl.uniform1f(uniforms.time, elapsed)
        gl.uniform2f(uniforms.res, width, height)
        gl.uniform2f(uniforms.imgRes, imgW, imgH)
        gl.uniform2f(uniforms.anchor, image.anchorX, image.anchorY)
        gl.uniform2f(uniforms.mouse, mouseX, mouseY)
        gl.uniform1f(uniforms.hover, hover)
        gl.uniform1f(uniforms.reflection, reflection)
        gl.uniform1f(uniforms.scroll, scrollProgress)
        gl.uniform1f(uniforms.waterLine, tall ? 0.725 : 0.665)
        gl.uniform2f(uniforms.cabinPos, image.windowX, image.windowY)
        gl.uniform4fv(uniforms.ripples, rippleData)
        gl.drawArrays(gl.TRIANGLES, 0, 6)
        drawAtmosphere(elapsed, 1 - currentMix, scrollProgress)
        if (!painted) {
          stage?.classList.add('webgl-ready')
          painted = true
        }
      }

      if (visible && !document.hidden) {
        rafId = requestAnimationFrame(tick)
      }
    }

    function schedule() {
      cancelAnimationFrame(rafId)
      if (!motionQuery.matches && visible && !document.hidden) {
        prevTs = 0
        rafId = requestAnimationFrame(tick)
      }
    }

    const observer = new IntersectionObserver(
      (entries) => {
        visible = Boolean(entries[0]?.isIntersecting)
        if (!visible) {
          approach.current = 0
          hover = reflection = 0
        }
        schedule()
      },
      { threshold: 0.02 },
    )
    observer.observe(stage.parentElement || stage)

    const onMediaChange = () => {
      loadSceneImages()
      resize()
    }

    resize()
    schedule()

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerdown', onPointerDown, { passive: true })
    window.addEventListener('resize', resize)
    document.addEventListener('visibilitychange', schedule)
    portraitQuery.addEventListener('change', onMediaChange)
    motionQuery.addEventListener('change', schedule)

    return () => {
      disposed = true
      cancelAnimationFrame(rafId)
      observer.disconnect()
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', schedule)
      portraitQuery.removeEventListener('change', onMediaChange)
      motionQuery.removeEventListener('change', schedule)
      if (texNight) gl.deleteTexture(texNight)
      if (texMorning) gl.deleteTexture(texMorning)
      gl.deleteBuffer(quad)
      gl.deleteProgram(program)
      gl.deleteShader(vs)
      gl.deleteShader(fs)
    }
  }, [])

  return (
    <div className="scene" ref={stageRef}>
      {['night', 'morning'].map((name, i) => (
        <picture key={name} className="scene-fallback">
          <source media={PORTRAIT_QUERY} srcSet={'/scenes/cabin-' + name + '-mobile.webp'} />
          <img
            alt=""
            src={'/scenes/cabin-' + name + '.webp'}
            fetchPriority={i === Number(light) ? 'high' : 'low'}
          />
        </picture>
      ))}
      <canvas ref={glCanvasRef} className="scene-gl" aria-hidden="true" />
      <canvas ref={fxCanvasRef} className="scene-fx" aria-hidden="true" />
      <button
        type="button"
        className="cabin-entry"
        ref={entryRef}
        aria-label={enterLabel}
        aria-controls="research"
        onFocus={(event) => {
          keyboardFocus.current = event.currentTarget.matches(':focus-visible')
        }}
        onBlur={() => {
          keyboardFocus.current = false
        }}
        onClick={enter}
      />
      {entering &&
        createPortal(<div className="cabin-passage" aria-hidden="true" />, document.body)}
    </div>
  )
}
