// Source .blend files are public CC0 models and stay out of Git and dist.
// Web builds read the already-adapted meshes; this command is for artists.
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, mkdirSync, writeFileSync, renameSync, rmSync } from 'node:fs'

const base = 'references/others/anime-bases',
  build = 'blender/students',
  target = 'data/students/parts.json'
const manifest = build + '/sources.json',
  cache = 'blender/generated/students-cache.json'
const digest = (f) => createHash('sha256').update(readFileSync(f)).digest('hex')
const hash = createHash('sha256')
for (const file of [manifest, build + '/build.py', build + '/hands.py']) hash.update(readFileSync(file))
const key = hash.digest('hex')
const previous = existsSync(cache) ? JSON.parse(readFileSync(cache)) : null
if (
  previous?.key === key &&
  existsSync(target) &&
  existsSync('blender/projects/student-parts.blend') &&
  previous.output === digest(target) &&
  !process.argv.includes('--force')
) {
  console.log('学生共享网格已是最新')
  process.exit(0)
}
mkdirSync(base, { recursive: true })
mkdirSync('blender/generated', { recursive: true })
for (const record of JSON.parse(readFileSync(manifest))) {
  const file = base + '/' + record.file
  if (!existsSync(file)) {
    const tmp = file + '.partial-' + process.pid
    try {
      execFileSync(
        'curl',
        ['--proto', '=https', '-fsSL', '--retry', '2', '--max-time', '90', record.download, '-o', tmp],
        { stdio: 'inherit' }
      )
      if (digest(tmp) !== record.sha256) throw Error('下载的模型未通过哈希核对 ' + record.file)
      renameSync(tmp, file)
    } finally {
      rmSync(tmp, { force: true })
    }
  }
  if (digest(file) !== record.sha256) throw Error('本地模型与授权来源版本不符 ' + file)
}
const executable =
  process.env.BLENDER_BIN ||
  ['/Applications/Blender.app/Contents/MacOS/Blender', '.local/Blender.app/Contents/MacOS/Blender'].find(
    existsSync
  ) ||
  'blender'
execFileSync(
  executable,
  [
    '--background',
    '--factory-startup',
    '--disable-autoexec',
    '--python-exit-code',
    '1',
    '--python',
    build + '/build.py',
  ],
  { stdio: 'inherit' }
)
writeFileSync(cache, JSON.stringify({ key, output: digest(target) }))
