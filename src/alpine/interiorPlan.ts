import type { Point } from './build'
import photos from '../data/photos.json'

export const stops = ['research', 'wall', 'library', 'hearth'] as const
export type Stop = (typeof stops)[number]
export const angle = (id: Stop) => (stops.indexOf(id) * Math.PI) / 2
export const direction = (i: number) => stops[((Math.round(i) % 4) + 4) % 4]
export const bearing = (yaw: number) => direction(yaw / (Math.PI / 2))
export const indoor = (id: string): id is Stop => stops.includes(id as Stop)
export const origin: Record<Stop, Point> = {
  research: [0, 0, 0],
  wall: [-4.25, 0, 3.24],
  library: [0, 0, 7.65],
  hearth: [4.25, 0, 3.24],
}
export function world(id: Stop, [x, y, z]: Point): Point {
  const a = angle(id),
    [cx, , cz] = origin[id]
  return [cx + x * Math.cos(a) + z * Math.sin(a), y, cz + z * Math.cos(a) - x * Math.sin(a)]
}
const series = photos.filter((p) => p.featured)
export const prints = ['p001', 'p064', 'p081']
  .map((id) => series.find((p) => p.id === id))
  .filter((p) => !!p)

export const printSizes = prints.map((p, i) => {
  const aspect = p.width / p.height
  const width = Math.min(1.409, 1.104 * aspect)
  return { x: (i - 1) * 1.982, y: 1.967, z: 0.126, width, height: width / aspect }
})
export type Anchor = { id: string; wall: Stop; points: Point[] }
function panel(
  id: string,
  wall: Stop,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
): Anchor {
  return {
    id,
    wall,
    points: [
      world(wall, [x - w / 2, y - h / 2, z]),
      world(wall, [x + w / 2, y - h / 2, z]),
      world(wall, [x + w / 2, y + h / 2, z]),
      world(wall, [x - w / 2, y + h / 2, z]),
    ],
  }
}
export const anchors: Anchor[] = [
  {
    id: 'laptop',
    wall: 'research',
    points: [
      [-0.361, 1.735, -0.84],
      [0.811, 1.735, -0.84],
      [-0.366, 0.925, 0.037],
      [0.826, 0.925, 0.037],
    ],
  },
  {
    id: 'notebook',
    wall: 'research',
    points: [
      [-0.46, 0.98, 0.218],
      [0.768, 0.98, 0.298],
      [-0.473, 0.949, 0.855],
      [0.709, 0.949, 0.96],
    ],
  },
  ...prints.map((p, i) => {
    const { x, y, z, width, height } = printSizes[i]
    return panel(p.id, 'wall', x, y, z, width, height)
  }),
  panel('album', 'wall', 0.03, 1.015, 0.645, 0.768, 0.474),
  panel('works', 'library', -1.094, 1.778, 0.155, 1.34, 1.96),
  panel('publications', 'library', 1.094, 1.778, 0.155, 1.34, 1.96),
  panel('exit', 'library', -3.124, 1.337, 0.142, 1.241, 2.612),
  panel('record', 'hearth', 1.6, 0.813, 0.699, 1.491, 0.903),
]
