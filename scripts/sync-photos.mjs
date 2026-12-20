import { mkdir, readFile, readdir, rename, writeFile } from 'node:fs/promises'
import { join, parse } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = fileURLToPath(new URL('../', import.meta.url))
const raw = join(root, 'photos-raw')
const output = join(root, 'public/gallery')
const manifest = join(root, 'src/data/photos.json')
const labels = { zh: '', en: '' }

await mkdir(raw, { recursive: true })
const photos = JSON.parse(await readFile(manifest, 'utf8'))
const records = new Map(photos.map((photo) => [photo.id, photo]))
if (records.size !== photos.length) throw new Error('photos.json 中有重复 id')

const sources = (await readdir(raw, { withFileTypes: true }))
  .filter(
    (file) =>
      file.isFile() && !file.name.startsWith('.') && /\.(jpe?g|png|webp|avif|tiff?)$/i.test(file.name),
  )
  .map((file) => ({ file: file.name, id: parse(file.name).name.normalize('NFC') }))
  .sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))

// macOS 与 Pages 对大小写的处理有差异，在输出前排除会相互覆盖的文件名。
const ids = new Set()
for (const { id } of sources) {
  const key = id.toLowerCase()
  if (ids.has(key)) throw new Error(`原图文件名重复：${id}`)
  ids.add(key)
}

if (sources.length) {
  await mkdir(join(output, 'thumbs'), { recursive: true })
  for (const { id, file } of sources) {
    // rotate() 应用 EXIF 方向。Sharp 输出默认不保留原图定位等元数据。
    const image = sharp(join(raw, file)).rotate()
    const name = `${id}.webp`
    const url = encodeURIComponent(name)
    const { width, height } = await image
      .clone()
      .resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 84 })
      .toFile(join(output, name))
    await image
      .resize({ width: 800, withoutEnlargement: true })
      .webp({ quality: 80 })
      .toFile(join(output, 'thumbs', name))

    records.set(id, {
      title: labels,
      location: labels,
      date: '',
      caption: labels,
      category: '',
      ...records.get(id),
      id,
      src: `/gallery/${url}`,
      thumb: `/gallery/thumbs/${url}`,
      width,
      height,
    })
  }

  await writeFile(`${manifest}.tmp`, JSON.stringify([...records.values()], null, 2) + '\n')
  await rename(`${manifest}.tmp`, manifest)
}
console.log(`已同步 ${sources.length} 张原图，画廊共 ${records.size} 张。`)
