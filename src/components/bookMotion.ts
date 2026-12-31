import { liteTour, softMotion } from './tourMode'

// The front board and the reverse leaf share a hinge. Their normals are
// opposite so that the inside paper becomes visible as the cover passes 90°.
export function bookMotion(dialog: HTMLDialogElement, closing: boolean) {
  if ((liteTour() && !softMotion()) || !dialog.animate) return []
  const volume = dialog.querySelector<HTMLElement>('.book-volume')!
  const binding = dialog.querySelector<HTMLElement>('.book-binding')!
  const desk = document.querySelector('.notebook-hotspot')!.getBoundingClientRect()
  const view = dialog.getBoundingClientRect()
  const spread = volume.getBoundingClientRect()
  const dx = desk.left + desk.width / 2 - view.width / 2
  const dy = desk.top + desk.height / 2 - view.height / 2
  if (softMotion()) {
    // Keep the volume's page translation intact, including when closing on
    // the right page. The lift follows the real position of the notebook.
    const timing: KeyframeAnimationOptions = {
      duration: closing ? 280 : 420,
      direction: closing ? 'reverse' : 'normal',
      easing: closing ? 'cubic-bezier(.3,.65,.35,1)' : 'cubic-bezier(.18,.78,.22,1)',
      fill: 'both',
    }
    return [
      volume.animate(
        [
          { translate: `${dx}px ${dy}px`, scale: '.44', opacity: 0 },
          { opacity: 1, offset: 0.38 },
          { translate: '0px 0px', scale: '1', opacity: 1 },
        ],
        timing,
      ),
      dialog.querySelector('.book-shroud')!.animate([{ opacity: 0 }, { opacity: 1 }], timing),
    ]
  }
  const small = Math.min(0.78, (2 * desk.width) / spread.width)
  const pan = spread.x + spread.width / 2 - view.width / 2
  const tracks: Animation[] = []
  function animate(node: Element, frames: Keyframe[]) {
    tracks.push(
      node.animate(frames, {
        duration: closing ? 1050 : 1260,
        direction: closing ? 'reverse' : 'normal',
        fill: 'both',
      }),
    )
  }
  const pose = (x: number, y: number, tilt: number, turn: number, scale: number) =>
    `translate3d(${x}px,${y}px,0) perspective(1900px) rotateX(${tilt}deg) rotateZ(${turn}deg) scale(${scale})`
  animate(volume, [
    {
      offset: 0,
      transform: pose(dx, dy, 72, 3, small),
      opacity: 0,
      easing: 'cubic-bezier(.36,.01,.23,1)',
    },
    { offset: 0.09, opacity: 1 },
    { offset: 0.38, transform: pose(0, 5, 8, -2, 0.84), easing: 'cubic-bezier(.45,.01,.17,1)' },
    { offset: 0.77, transform: pose(pan * 0.92, 0, 1.6, -0.32, 0.987), easing: 'ease-out' },
    { offset: 1, transform: 'translate3d(' + pan + 'px,0,0)', opacity: 1 },
  ])
  const hinge = (node: Element, a: string, b: string) =>
    animate(node, [
      { offset: 0, transform: a },
      { offset: 0.32, transform: a, easing: 'cubic-bezier(.49,.005,.25,1)' },
      { offset: 0.96, transform: b },
      { offset: 1, transform: b },
    ])
  hinge(binding, 'translateX(-25%)', 'translateX(0)')
  hinge(dialog.querySelector('.book-front')!, 'rotateY(0deg)', 'rotateY(-180deg)')
  for (const part of dialog.querySelectorAll('.book-stock.left,.book-leaf[data-side="left"]'))
    hinge(part, 'rotateY(180deg)', 'rotateY(0deg)')
  animate(dialog.querySelector('.book-shade')!, [
    { opacity: 0.86 },
    { offset: 0.42, opacity: 0.77 },
    { offset: 0.87, opacity: 0 },
    { opacity: 0 },
  ])
  animate(dialog.querySelector('.book-shroud')!, [
    { opacity: 0 },
    { offset: 0.47, opacity: 1 },
    { opacity: 1 },
  ])
  return tracks
}
