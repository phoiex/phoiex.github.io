// Match the crop and position of the print as it enters the darkroom. Animate
// a uniform scale plus an unclipping border so portraits are never squashed.
export function viewerMotion(
  dialog: HTMLDialogElement,
  source: HTMLElement | null,
  closing = false,
) {
  const frame = dialog.querySelector<HTMLElement>('.viewer-mat')!
  if (!frame.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const { width: w, height: h, x, y } = frame.getBoundingClientRect()
  if (!w || !h) return
  const rest = {
    transform: 'translate3d(0px,0px,0px) scale(1)',
    clipPath: 'inset(0% 0% 0% 0%)',
    opacity: 1,
  }
  let print = { ...rest, transform: 'translate3d(0px,0px,0px) scale(.97)', opacity: 0 }
  if (source?.isConnected) {
    const printSurface = source.querySelector('.exhibition-print, img') ?? source
    const rect = printSurface.getBoundingClientRect()
    const dx = rect.x + rect.width / 2 - x - w / 2
    const dy = rect.y + rect.height / 2 - y - h / 2
    const s = Math.max(rect.width / w, rect.height / h)
    const left = Math.max(0, 1 - rect.width / (w * s)) * 50
    const vertical = Math.max(0, 1 - rect.height / (h * s)) * 100
    const top = vertical * 0.5
    print = {
      transform: `translate3d(${dx}px,${dy}px,0) scale(${s})`,
      clipPath: `inset(${top}% ${left}% ${vertical - top}% ${left}%)`,
      opacity: 0,
    }
  }
  // Cross the last few pixels over the physical print. Its perspective
  // recedes slightly towards the far side of the wall.
  const frames = closing
    ? [rest, { offset: 0.865, opacity: 1 }, print]
    : [print, { offset: 0.135, opacity: 1 }, rest]
  return frame.animate(frames, {
    easing: closing ? 'cubic-bezier(.38,0,.5,1)' : 'cubic-bezier(.2,.8,.2,1)',
    duration: closing ? 365 : 580,
    fill: closing ? 'both' : 'backwards',
  })
}
