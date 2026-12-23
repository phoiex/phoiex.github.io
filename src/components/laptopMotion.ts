type Track = (element: Element, frames: Keyframe[], easing?: string) => void

// Keep the desk and the journal in the same coordinate system. For the
// first part of the move the journal is pinned to the glass in the WebGL
// scene. It changes aspect only after it has covered the physical display.
export function laptopMotion(desk: HTMLElement, screen: HTMLElement, focus: DOMRect, play: Track) {
  const r = screen.getBoundingClientRect()
  const cx = focus.x + focus.width / 2,
    cy = focus.y + focus.height / 2
  const dx = r.left + r.width / 2 - cx,
    dy = r.top + r.height / 2 - cy
  const sx = focus.width / r.width,
    sy = focus.height / r.height
  const zoom = Math.min(1.92, 1 / sx, 1 / sy)
  const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(x, b))
  const panX = clamp(dx, -(innerWidth - cx) * (zoom - 1), cx * (zoom - 1))
  const panY = clamp(innerHeight * 0.51 - cy, -(innerHeight - cy) * (zoom - 1), cy * (zoom - 1))
  const ease = 'cubic-bezier(.39,0,.46,1)'
  const transform = (x: number, y: number, w: number, h = w) =>
    `translate3d(${x}px,${y}px,0) scale(${w},${h})`

  play(desk, [{ transform: transform(0, 0, 1) }, { transform: transform(panX, panY, zoom) }], ease)

  // Use just the physical illustration. Two copies with different
  // exposures, even briefly cross-faded, produce a bright double image.
  const poses: Keyframe[] = []
  for (let i = 0; i <= 24; i++) {
    const p = i / 24
    const phase = clamp((p - 0.24) / 0.76, 0, 1)
    const unfold = phase * phase * (3 - 2 * phase)
    const z = 1 + (zoom - 1) * p
    const a = clamp((p - 0.06) / 0.37, 0, 1)
    poses.push({
      offset: p,
      opacity: a * a * (3 - 2 * a),
      transform: transform(
        (panX * p - dx) * (1 - unfold),
        (panY * p - dy) * (1 - unfold),
        sx * z * (1 - unfold) + unfold,
        sy * z * (1 - unfold) + unfold,
      ),
    })
  }
  play(screen, poses, ease)
  play(
    screen.closest('.computer-page')!.querySelector('.room-light')!,
    [{ opacity: 0 }, { opacity: 0, offset: 0.25 }, { opacity: 1, offset: 0.95 }, { opacity: 1 }],
    ease,
  )
  // Keep the type and the paper on one layer, especially on the light
  // theme. Fading the ink first leaves a conspicuous blank white panel.
  play(
    screen.querySelector('.screen-close')!,
    [{ opacity: 0 }, { opacity: 0, offset: 0.55 }, { opacity: 1, offset: 0.91 }, { opacity: 1 }],
    ease,
  )
}
