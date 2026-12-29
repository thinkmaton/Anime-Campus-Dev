// Only prepare needs the source checkout. The publisher adds .nojekyll after verify.
import { createHash } from 'node:crypto'
import { lstatSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const folders = [
  'assets',
  ...['actors', 'audio', 'environments', 'fonts', 'models', 'views'].map((s) => 'assets/' + s),
]
const required = [
  'index.html',
  'plane.svg',
  'THIRD_PARTY.txt',
  'assets/actors/meeting.glb',
  'assets/models/class14-0.glb',
  'assets/models/class14.json',
  'assets/models/gate-0.glb',
  'assets/models/flora-0.glb',
  'assets/environments/summer.webp',
  'assets/fonts/title.ttf',
  'assets/fonts/OFL.txt',
  ...['campus', 'step0', 'step1', 'encourage', 'choices'].map((s) => 'assets/audio/' + s + '.mp3'),
  ...['song', 'meal', 'square', 'meeting'].map((s) => 'assets/views/class14-' + s + '.webp'),
]
const chunk = /^assets\/[\w-]+-[\w-]{8}\.(?:js|css)$/
const model = /^assets\/models\/[a-zA-Z0-9][\w-]*(?:\.json|-[0-3]\.glb)$/
const view = /^assets\/views\/[a-zA-Z0-9][\w-]*\.webp$/
const sensitive =
  /-----BEGIN [A-Z ]*PRIVATE KEY-----|github_pat_|gh[opusr]_\w{24,}|file:\/\/|\/(Users|home)\/|[a-z]:\\Users\\|内部素材|__class14\/|sourceMappingURL=/i
const validVersion = (value) =>
  typeof value === 'string' &&
  /^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.+-]{1,80})?$/.test(value) &&
  !sensitive.test(value)
const hash = (data) => createHash('sha256').update(data).digest('hex')

function check(ok, message) {
  if (!ok) throw new Error(message)
}

function scan(root, verify) {
  const files = Object.create(null)
  const names = new Set()
  let total = 0
  let html, metadata
  function walk(dir) {
    const path = join(root, dir)
    check(lstatSync(path).isDirectory(), 'Expected a directory, not a link: ' + dir)
    for (const name of readdirSync(path).sort()) {
      const key = dir ? dir + '/' + name : name
      const file = join(root, key)
      const stat = lstatSync(file)
      if (stat.isDirectory()) {
        check(folders.includes(key), 'Unexpected directory: ' + key)
        walk(key)
        continue
      }
      check(stat.isFile(), 'Not a regular file: ' + key)
      check(!names.has(key.toLowerCase()), 'Case collision: ' + key)
      names.add(key.toLowerCase())
      total += stat.size
      check(
        stat.size > 0 && stat.size <= 100_000_000 && total <= 200_000_000 && names.size <= 4096,
        'Invalid size or file count: ' + key
      )
      if (verify && key === 'version.json') {
        check(stat.size < 1_000_000, 'Oversized version.json')
        try {
          metadata = JSON.parse(readFileSync(file, 'utf8'))
        } catch {
          throw new Error('Invalid version.json')
        }
        continue
      }
      check(
        required.includes(key) || chunk.test(key) || model.test(key) || view.test(key),
        'Unexpected file: ' + key
      )
      const data = readFileSync(file)
      if (/\.(?:html|js|css|json|svg|txt)$/.test(key)) {
        const text = data.toString('utf8')
        check(!sensitive.test(text), 'Sensitive content in ' + key)
        if (key === 'index.html') html = text
      }
      files[key] = hash(data)
    }
  }
  walk('')
  for (const key of required) check(files[key], 'Missing file: ' + key)
  const entry = html.match(/<script\b[^>]*\bsrc=["']([^"']+)["']/i)?.[1]
  check(entry?.startsWith('./assets/') && entry.endsWith('.js'), 'Missing relative JS entry')
  for (const [, ref] of html.matchAll(/\b(?:href|src)=["']([^"']+)["']/gi)) {
    check(ref.startsWith('./') && files[ref.slice(2)], 'Missing or non-relative index.html resource')
  }
  return { files, metadata }
}

// Require every public asset. Only the HTML and bundled JS/CSS may be new files.
function checkAssets(files) {
  const assets = fileURLToPath(new URL('../public/', import.meta.url))
  const known = new Set()
  for (const name of readdirSync(assets, { recursive: true })) {
    const path = join(assets, name)
    const key = name.replaceAll('\\', '/')
    const stat = lstatSync(path)
    if (stat.isDirectory()) continue
    check(stat.isFile() && files[key] === hash(readFileSync(path)), 'Public asset missing or changed: ' + key)
    known.add(key)
  }
  for (const key of Object.keys(files))
    check(key === 'index.html' || chunk.test(key) || known.has(key), 'Unknown bundled asset: ' + key)
}

function run(mode, dir, sourceCommit, ...extra) {
  check(
    ['prepare', 'verify'].includes(mode) && dir && !extra.length && /^[0-9a-f]{40}$/.test(sourceCommit ?? ''),
    'Usage: node tools/release.mjs prepare|verify <dir> <40-character commit SHA>'
  )
  const root = resolve(dir)
  const { files, metadata } = scan(root, mode === 'verify')
  const keys = Object.keys(files)
  if (mode === 'prepare') {
    checkAssets(files)
    const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
    check(validVersion(version), 'Invalid package version')
    const release = { sourceCommit, buildTime: new Date().toISOString(), version, files }
    writeFileSync(join(root, 'version.json'), JSON.stringify(release, null, 2) + '\n', { flag: 'wx' })
  } else {
    check(metadata?.sourceCommit === sourceCommit, 'Missing version.json or wrong commit')
    const { version, buildTime, files: expected } = metadata
    check(
      Object.keys(metadata).length === 4 &&
        validVersion(version) &&
        typeof buildTime === 'string' &&
        new Date(buildTime).toISOString() === buildTime,
      'Invalid release metadata'
    )
    check(expected && Object.keys(expected).length === keys.length, 'Release file count changed')
    for (const key of keys) check(expected[key] === files[key], 'Release hash mismatch: ' + key)
  }
  console.log(mode, sourceCommit, keys.length, 'files')
}

try {
  run(...process.argv.slice(2))
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
