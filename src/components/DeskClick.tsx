// The whole illustration is part of its parent button, including the fingertip.
export default function DeskClick({ label }: { label?: string }) {
  return (
    <span className="desk-click" aria-hidden="true">
      {label && <span className="desk-label">{label}</span>}
      <svg
        viewBox="0 0 44 44"
        fill="none"
        stroke="#392c24"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <g className="tap-marks">
          <path d="M4 17l4 .6M6.8 8.9l3 3M15 5.6l.4 4" strokeWidth="3.5" />
          <path d="M4 17l4 .6M6.8 8.9l3 3M15 5.6l.4 4" stroke="#ffe4a4" strokeWidth="2.1" />
        </g>
        <g className="tap-hand">
          <path
            d="M22.7 37.1c-3.5-1.4-9.6-4.1-12-6.9-2.1-2.3-.1-5.2 2.7-4.4l5.2 1.9-6.3-11.1c-1.9-3.6 2.6-6 4.7-2.9l5.3 8.1-.6-1c-1.5-2.9 2.7-5.3 4.5-2.3l1.1 1.7c-1.1-2.7 2.7-4.3 4.3-1.9l1.2 1.9c-.6-2.1 2.4-3.6 4-1 2.8 4.6 2.5 8.3.5 12.4L24.6 38Z"
            fill="#fff6e2"
          />
          <path
            d="M19.8 32c4.2 1.4 11.2.1 16.7-4.6-.2 1.8-.7 3.1-1.2 4L24.5 37l-5.2-2.8Z"
            fill="#ebcc9b"
            stroke="none"
          />
          <path
            d="M22.8 35.4 35.9 29c2.7-1.3 5.1 3.3 2.6 4.8l-13.1 6.6c-2.6 1.2-5.2-3.8-2.6-5Z"
            fill="#eeb66d"
          />
          <path d="M26 37.6l1.2-.6" stroke="#ffecbc" strokeWidth="1.6" />
          <path d="M23.6 27.8l.4.7m6.3-3.8.4.7" strokeWidth="2.2" />
          <path d="M26.3 29.2c1 1.1 3.3.2 3.1-1.5" strokeWidth="1.55" />
        </g>
      </svg>
    </span>
  )
}
