import { readFile, rename, writeFile } from 'node:fs/promises'

// Commit the last successful snapshot so even a fresh clone can build offline.
// Its keys also restrict the public data we copy into the client bundle.
const snapshot = new URL('../src/data/repos.generated.json', import.meta.url)
const previous = await readFile(snapshot, 'utf8')
const repos = JSON.parse(previous)

async function refresh() {
  if (process.env.SKIP_GITHUB_SYNC === '1') return
  try {
    const response = await fetch('https://api.github.com/users/phoiex/repos?per_page=100', {
      signal: AbortSignal.timeout(3500),
      headers: { Accept: 'application/vnd.github+json' },
    })
    if (!response.ok) return
    const data = await response.json()
    if (!Array.isArray(data)) return
    for (const name of Object.keys(repos)) {
      const repo = data.find((item) => item?.name === name)
      if (
        !repo ||
        repo.private ||
        !Number.isSafeInteger(repo.stargazers_count) ||
        repo.stargazers_count < 0
      )
        continue
      if (repo.language !== null && typeof repo.language !== 'string') continue
      repos[name] = { stars: repo.stargazers_count, language: repo.language }
    }
  } catch {
    // A timeout, invalid response or offline build leaves the snapshot untouched.
    return
  }

  const next = JSON.stringify(repos, null, 2) + '\n'
  if (next === previous) return
  const temp = new URL(`repos.${process.pid}.tmp`, snapshot)
  await writeFile(temp, next)
  await rename(temp, snapshot)
}

await refresh()
