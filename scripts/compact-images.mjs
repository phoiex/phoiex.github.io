import { mkdir } from 'node:fs/promises'
import sharp from 'sharp'

// Keep desktop art and model textures intact. The smaller desk uses the same crop
// as the original so that the notebook and laptop still match their touch targets.
const sizes = {
  'prints/alpine-plate': 480,
  'prints/workstation': 400,
  'scenes/interior-night': 1440,
  'scenes/interior-morning': 1440,
  'scenes/wall-night': 1024,
  'scenes/wall-morning': 1024,
  'scenes/alpine-night-phone': 780,
  'scenes/alpine-morning-phone': 780,
}
await mkdir('public/compact/scenes', { recursive: true })
await mkdir('public/compact/prints', { recursive: true })
await Promise.all(
  Object.entries(sizes).map(([name, width]) =>
    sharp('public/' + name + '.webp')
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: name.endsWith('-phone') ? 82 : 76 })
      .toFile('public/compact/' + name + '.webp'),
  ),
)
