// Let the HTML preload scanner pick the right file, including before hydration.
export default function RoomImage({ src, className }: { src: string; className?: string }) {
  return (
    <picture className="room-image">
      <source media="(max-width: 900px), (pointer: coarse)" srcSet={'/compact' + src} />
      <img
        className={className}
        src={src}
        loading="lazy"
        decoding="async"
        fetchPriority="low"
        alt=""
      />
    </picture>
  )
}
