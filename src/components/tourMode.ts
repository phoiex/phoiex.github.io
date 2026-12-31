import { createContext, useCallback, useEffect, useState } from 'react'

type Mode = 'still' | 'classic' | '3d'
export const Tour = createContext<{ mode: Mode; light: boolean; fallback: () => void }>({
  mode: 'still',
  light: false,
  fallback: () => {},
})

// The HTML and first client render are usable without a GPU. Both scenes must
// agree on the mode before either can request Three.js or allocate a canvas.
export function useTourMode(light: boolean) {
  const [mode, setMode] = useState<Mode>('still')
  const [failed, setFailed] = useState(false)
  const fallback = useCallback(() => setFailed(true), [])
  useEffect(() => {
    const query = new URLSearchParams(location.search)
    const desktop = matchMedia('(hover: hover) and (pointer: fine)')
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    // A narrow laptop window or an estimated connection speed says nothing
    // about the GPU. Use the primary input and respect explicit preferences.
    const sync = () => {
      const quiet = reduced.matches || query.get('lite') === '1'
      const still = failed || quiet || (!desktop.matches && query.get('3d') !== '1')
      document.documentElement.toggleAttribute('data-lite', still)
      document.documentElement.toggleAttribute('data-soft-motion', still && !quiet)
      setMode(still ? 'still' : query.has('classic') ? 'classic' : '3d')
    }
    sync()
    desktop.addEventListener('change', sync)
    reduced.addEventListener('change', sync)
    return () => {
      desktop.removeEventListener('change', sync)
      reduced.removeEventListener('change', sync)
    }
  }, [failed])
  return { mode, light, fallback }
}

export const liteTour = () => document.documentElement.hasAttribute('data-lite')
export const softMotion = () => document.documentElement.hasAttribute('data-soft-motion')
