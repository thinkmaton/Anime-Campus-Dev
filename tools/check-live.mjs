// Run after release.mjs verify. Only the local, verified manifest selects URLs.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'

const site = 'https://thinkmaton.github.io/Anime-Campus/'
const manifest = 'version.json'
const concurrency = 6
const budget = 6 * 60_000
const poll = 10_000

export async function checkLive(
  dir,
  sha,
  { request = fetch, now = Date.now, pause = sleep, log = console.log } = {}
) {
  if (!dir || !/^[0-9a-f]{40}$/.test(sha ?? '')) throw Error('Expected a build directory and full commit SHA')
  const raw = readFileSync(join(dir, manifest))
  const { sourceCommit, files } = JSON.parse(raw)
  if (sourceCommit !== sha) throw Error('Local version.json does not match ' + sha)
  if (!files?.['index.html']) throw Error('Missing index.html in local manifest')
  const entries = Object.entries(files)
  for (const [path, hash] of entries) {
    if (!/^[\w-][\w.-]*(\/[\w-][\w.-]*)*$/.test(path) || !/^[0-9a-f]{64}$/.test(hash))
      throw Error('Invalid path or SHA-256 in local manifest')
  }

  const deadline = now() + budget
  const marker = createHash('sha256').update(raw).digest('hex')
  let lastError
  async function verify(path, expected) {
    const remaining = deadline - now()
    if (remaining <= 0) throw Error('Time budget exhausted before ' + path)
    try {
      const url = new URL(path, site)
      url.searchParams.set('check', String(now()))
      const res = await request(url, {
        cache: 'no-store',
        redirect: 'error',
        signal: AbortSignal.timeout(Math.min(30_000, remaining)),
      })
      if (!res.ok) {
        await res.body?.cancel()
        throw Error('HTTP ' + res.status)
      }
      const digest = createHash('sha256')
      for await (const chunk of res.body) digest.update(chunk)
      if (digest.digest('hex') !== expected)
        throw Error(path === manifest ? 'version mismatch, expected ' + sha : 'SHA-256 mismatch')
    } catch (error) {
      throw Error((path || 'homepage') + ': ' + error.message, { cause: error })
    }
  }

  // Delay the large requests until both the version and the public entry match.
  // Retry only unsuccessful assets, rechecking the entry points on each pass.
  const pending = new Map(entries)
  while (now() < deadline) {
    try {
      await verify(manifest, marker)
      await verify('', files['index.html'])
      const work = [...pending]
      const workers = Array.from({ length: concurrency }, async () => {
        while (work.length) {
          const [path, hash] = work.pop()
          await verify(path, hash)
          pending.delete(path)
        }
      })
      const attempts = await Promise.allSettled(workers)
      const failure = attempts.find((attempt) => attempt.status === 'rejected')
      if (failure) throw failure.reason
      // Detect a superseding deployment during the asset scan.
      await verify(manifest, marker)
      await verify('', files['index.html'])
      log('Verified ' + entries.length + ' files, homepage and version.json at ' + site + ' for ' + sha)
      return
    } catch (error) {
      lastError = error
      const wait = Math.min(poll, deadline - now())
      if (wait <= 0) break
      log('Waiting for Pages: ' + error.message)
      await pause(wait)
    }
  }
  throw Error('Pages did not verify within 6 minutes for ' + sha + ': ' + lastError?.message)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv.length !== 4) throw Error('Usage: node tools/check-live.mjs <build-dir> <source-sha>')
    await checkLive(process.argv[2], process.argv[3])
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
