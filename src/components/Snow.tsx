// Small independent flakes, with deterministic positions for the prerender.
// A closer flake falls faster and travels further in the same crosswind.
export default function Snow({ windowOnly = false }: { windowOnly?: boolean }) {
  return (
    <div className={windowOnly ? 'snow window-snow' : 'snow'} aria-hidden="true">
      {Array.from({ length: windowOnly ? 8 : 20 }, (_, i) => (
        <i
          key={i}
          style={{
            left: ((i * 37 + 2) % 98) + '%',
            top: ((i * 53) % 92) - 14 + '%',
            animationDelay: -((i * 2.73) % 9) + 's',
          }}
        />
      ))}
    </div>
  )
}
