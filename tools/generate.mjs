import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { optimize } from './optimize.mjs'

const args = process.argv.slice(2),
  read = (file) => JSON.parse(readFileSync(file, 'utf8'))
const configs = read('data/buildings.json')
const ids = configs.map((b) => b.id)
if (!args.includes('--buildings')) ids.push('flora', 'class14')
const selected = args.filter((a) => !a.startsWith('--'))
for (const id of selected) if (!ids.includes(id)) throw Error('无效建筑 ID ' + id)
const cache = 'blender/generated/cache.json',
  old = existsSync(cache) ? read(cache) : {}
mkdirSync('blender/generated', { recursive: true })
const common = createHash('sha256')
for (const file of readdirSync('blender/scripts')
  .filter((f) => f.endsWith('.py'))
  .sort())
  common.update(readFileSync('blender/scripts/' + file))
common.update(readFileSync('tools/optimize.mjs'))
const changed = []
for (const id of ids) {
  if ((selected.length && !selected.includes(id)) || (args.includes('--vegetation') && id !== 'flora'))
    continue
  const detail =
    id === 'class14'
      ? read('data/class14.json')
      : id === 'flora'
        ? read('data/vegetation.json')
        : configs.find((b) => b.id === id)
  const digest = common.copy()
  if (id === 'class14') digest.update(readFileSync('blender/scripts/memories/room.py'))
  if (id === 'senior2') digest.update(readFileSync('data/class14.json'))
  const hash = digest.update(JSON.stringify(detail)).digest('hex')
  const complete =
    existsSync('blender/projects/' + id + '.blend') &&
    existsSync('public/assets/models/' + id + '.json') &&
    (id === 'flora' || id === 'class14' ? [0] : [0, 1, 2, 3]).every((lod) =>
      ['blender/generated/', 'public/assets/models/'].every((d) => existsSync(d + id + '-' + lod + '.glb'))
    )
  if (old[id] !== hash || !complete || args.includes('--force')) changed.push(id)
  old[id] = hash
}
if (changed.length) {
  const binary =
    process.env.BLENDER_BIN ||
    ['/Applications/Blender.app/Contents/MacOS/Blender', '.local/Blender.app/Contents/MacOS/Blender'].find(
      existsSync
    ) ||
    'blender'
  execFileSync(
    binary,
    [
      '--background',
      '--factory-startup',
      '--python-exit-code',
      '1',
      '--python',
      'blender/scripts/main.py',
      '--',
      ...changed,
    ],
    { stdio: 'inherit' }
  )
  await optimize(changed)
  writeFileSync(cache, JSON.stringify(old))
} else console.log('已是最新，无需再生成')
