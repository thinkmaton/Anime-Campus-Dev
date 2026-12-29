import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const sha = '0123456789abcdef'.repeat(2) + '01234567'
const entry = 'assets/index-12345678.js'
const studio = 'assets/teacher-12345678.js'
const song = 'assets/audio/class14-song.m4a'
const teacher = 'assets/actors/teacher-library.glb'
const studioHTML = `<link rel="icon" href="data:,"><link rel="modulepreload" href="./${entry}"><script type="module" src="./${studio}"></script>`

function fixture(t) {
  const tmp = mkdtempSync(join(tmpdir(), 'campus-release-'))
  t.after(() => rmSync(tmp, { recursive: true, force: true }))
  const dir = join(tmp, 'site')
  const file = (p) => join(dir, p)
  const write = (p, data) => writeFileSync(file(p), data)
  cpSync('public', dir, { recursive: true })
  write('index.html', `<script type="module" src="./${entry}"></script>`)
  write(entry, 'console.log("test")')
  write('teacher.html', studioHTML)
  write(studio, 'console.log("studio")')
  function run(mode, commit = sha, reason) {
    const result = spawnSync(process.execPath, ['tools/release.mjs', mode, dir, commit], { encoding: 'utf8' })
    assert.equal(result.status, reason ? 1 : 0, result.stderr)
    if (reason) assert.match(result.stderr, reason)
  }
  return { file, write, run }
}

test('新构建可生成带完整版本、提交和 SHA-256 的站点清单', (t) => {
  const { file, run } = fixture(t)
  run('prepare', 'deadbeef', /Usage/)
  run('prepare')
  const m = JSON.parse(readFileSync(file('version.json')))
  assert.equal(m.sourceCommit, sha)
  assert.equal(m.version, JSON.parse(readFileSync('package.json')).version)
  assert.equal(new Date(m.buildTime).toISOString(), m.buildTime)
  assert.equal(
    m.files[entry],
    createHash('sha256')
      .update(readFileSync(file(entry)))
      .digest('hex')
  )
  assert.equal(m.files['version.json'], undefined)
  assert.equal(m.files['.nojekyll'], undefined)
  for (const path of ['teacher.html', studio, teacher, song]) assert.ok(m.files[path], path)
  run('verify')
  run('verify', 'a'.repeat(40), /wrong commit/)
  run('prepare', sha, /Unexpected file/)
  writeFileSync(file('version.json'), JSON.stringify({ ...m, version: 'invalid' }))
  run('verify', sha, /Invalid release metadata/)
})

test('工作室必须包含相对路径的入口、预加载资源和模型', (t) => {
  const { file, write, run } = fixture(t)
  write('teacher.html', studioHTML.replace('data:,', './plane.svg'))
  run('prepare')
  unlinkSync(file('version.json'))
  write('teacher.html', studioHTML.replace('./' + studio, '/' + studio))
  run('prepare', sha, /relative JS entry in teacher.html/)
  write('teacher.html', studioHTML.replace('./' + entry, './assets/missing.js'))
  run('prepare', sha, /teacher.html resource/)
  write('teacher.html', studioHTML.replace('data:,', 'data:text/plain,unexpected'))
  run('prepare', sha, /teacher.html resource/)
  write('teacher.html', studioHTML)
  unlinkSync(file(studio))
  run('prepare', sha, /teacher.html resource/)
  write(studio, 'console.log("studio")')
  unlinkSync(file(teacher))
  run('prepare', sha, /Missing file: assets\/actors\/teacher-library/)
})

test('原声只接受已获授权的文件，即使修改版本清单也不能替换音轨', (t) => {
  const { file, write, run } = fixture(t)
  run('prepare')
  const manifest = JSON.parse(readFileSync(file('version.json')))
  const replacement = 'not approved'
  write(song, replacement)
  manifest.files[song] = createHash('sha256').update(replacement).digest('hex')
  write('version.json', JSON.stringify(manifest))
  run('verify', sha, /Unapproved classroom audio/)
  unlinkSync(file('version.json'))
  run('prepare', sha, /Unapproved classroom audio/)
})

test('校验器拒绝篡改、新增和缺失的产物', (t) => {
  const { file, write, run } = fixture(t)
  run('prepare')
  const extra = 'assets/extra-abcdefgh.js'
  write(extra, 'console.log(1)')
  run('verify', sha, /count changed/)
  unlinkSync(file(extra))
  write(entry, 'console.log(2)')
  run('verify', sha, /hash mismatch/)
  unlinkSync(file('assets/audio/step1.mp3'))
  run('verify', sha, /Missing file/)
})

test('拒绝非发布文件、替换的音轨、链接以及引用缺失的入口', (t) => {
  const { file, write, run } = fixture(t)
  for (const name of [
    '.nojekyll',
    '.env',
    'assets/entry.ts',
    'assets/file.js.map',
    'assets/audio/song.mp3',
    'assets/audio/other.m4a',
    'assets/audio/class14-song.mp4',
    'assets/actors/other.glb',
    'other.html',
  ]) {
    write(name, 'unexpected')
    run('prepare', sha, /Unexpected file/)
    unlinkSync(file(name))
  }
  if (process.platform !== 'win32') {
    symlinkSync(file(entry), file('assets/extra-12345678.js'))
    run('prepare', sha, /regular file/)
    unlinkSync(file('assets/extra-12345678.js'))
  }
  write(entry, '//# sourceMappingURL=dev.js.map')
  run('prepare', sha, /Sensitive content/)
  write(entry, 'export {}')
  write('assets/audio/choices.mp3', 'replacement')
  run('prepare', sha, /Public asset missing or changed/)
  unlinkSync(file(entry))
  run('prepare', sha, /index.html resource/)
})
