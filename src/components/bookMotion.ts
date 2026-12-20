// The front board and the reverse leaf share a hinge. Their normals are
// opposite so that the inside paper becomes visible as the cover passes 90°.
export function bookMotion(dialog: HTMLDialogElement, closing: boolean) {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches || !dialog.animate) return []
  const volume = dialog.querySelector<HTMLElement>('.book-volume')!
  const binding = dialog.querySelector<HTMLElement>('.book-binding')!
  const desk = document.querySelector('.notebook-hotspot')!.getBoundingClientRect()
  const dx = desk.left + desk.width / 2 - innerWidth / 2
  const dy = desk.top + desk.height / 2 - innerHeight / 2
  const width = volume.offsetWidth
  const small = Math.min(0.78, (2 * desk.width) / width)
  const pan = volume.getBoundingClientRect().left + width / 2 - innerWidth / 2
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
      easing: 'cubic-bezier(.26,.04,.26,1)',
    },
    { offset: 0.09, opacity: 1 },
    { offset: 0.38, transform: pose(0, 5, 8, -2, 0.84), easing: 'cubic-bezier(.45,.01,.17,1)' },
    { offset: 0.77, transform: pose(pan * 0.65, -4, 2, -0.5, 0.985), easing: 'ease-out' },
    { offset: 1, transform: pose(pan, 0, 0, 0, 1), opacity: 1 },
  ])
  const hinge = (node: Element, a: string, b: string) =>
    animate(node, [
      { offset: 0, transform: a },
      { offset: 0.32, transform: a, easing: 'cubic-bezier(.49,.005,.25,1)' },
      { offset: 0.96, transform: b },
      { offset: 1, transform: b },
    ])
  hinge(binding, 'translateX(-25%)', 'translateX(0)')
  hinge(dialog.querySelector('.book-front')!, 'rotateY(0deg)', 'rotateY(-179.95deg)')
  for (const part of dialog.querySelectorAll('.book-stock.left,.book-leaf[data-side="left"]'))
    hinge(part, 'rotateY(180deg)', 'rotateY(.05deg)')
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
