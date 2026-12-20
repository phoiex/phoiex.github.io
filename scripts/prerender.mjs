import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { readFile, writeFile } from 'node:fs/promises'

// Ship the complete Chinese page for first paint, search engines and no-JS readers.
const vite = await createServer({
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
})
try {
  const { default: App } = await vite.ssrLoadModule('/src/App.tsx')
  const { profile } = await vite.ssrLoadModule('/src/data/profile.ts')
  const html = await readFile('dist/index.html', 'utf8')
  const title = profile.title.zh + ' · ' + profile.brand
  const meta = createElement('meta', { name: 'description', content: profile.subtitle.zh })
  await writeFile(
    'dist/index.html',
    html
      .replace('<title>phoiex</title>', () => '<title>' + title + '</title>' + renderToString(meta))
      .replace(
        '<div id="root"></div>',
        () => '<div id="root">' + renderToString(createElement(App)) + '</div>',
      ),
  )
} finally {
  await vite.close()
}
