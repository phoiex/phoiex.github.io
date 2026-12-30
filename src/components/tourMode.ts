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
    const desktop = matchMedia('(min-width: 901px) and (hover: hover) and (pointer: fine)')
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const device = navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string }
      deviceMemory?: number
    }
    const limited =
      failed ||
      query.get('lite') === '1' ||
      device.connection?.saveData ||
      ['slow-2g', '2g', '3g'].includes(device.connection?.effectiveType ?? '') ||
      (device.deviceMemory ?? 8) <= 4 ||
      (device.hardwareConcurrency || 8) < 4
    const sync = () => {
      const still = limited || reduced.matches || (!desktop.matches && query.get('3d') !== '1')
      document.documentElement.toggleAttribute('data-lite', still)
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

export const staticTour = () => document.documentElement.hasAttribute('data-lite')
