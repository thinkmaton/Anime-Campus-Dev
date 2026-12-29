import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync, readdirSync } from 'node:fs'
const read = (f) => JSON.parse(readFileSync(f))
const room = read('data/class14.json')
test('14 班三场活动共用一份教室 GLB，座位避开四周和讲台', () => {
  const path = 'public/assets/models/'
  assert.deepEqual(
    readdirSync(path).filter((f) => f.startsWith('class14-')),
    ['class14-0.glb']
  )
  assert.equal(room.seatZ.length * room.seatX.length, 48)
  assert.ok(room.width / 2 > Math.max(...room.seatX) + 0.67)
  assert.ok(room.length / 2 > Math.max(...room.seatZ) + 2)
  for (const [list, min] of [
    [room.seatX, 0.72],
    [room.seatZ, 1.01],
  ]) {
    const sorted = [...list].sort((a, b) => a - b)
    for (let i = 1; i < sorted.length; i++) assert.ok(sorted[i] - sorted[i - 1] >= min)
  }
})
test('哲生广场的公开参考逐项登记，不作为游戏素材发布', () => {
  const refs = read('references/sources.json').filter((r) => r.id.startsWith('zhesheng-'))
  assert.ok(refs.length >= 5)
  for (const r of refs) {
    assert.ok(!r.allowedInGame)
    assert.match(r.url, /^https?:/)
  }
})
test('静态目录只包含登记的声音，排除私人录像和参考原图', () => {
  const files = readdirSync('public', { recursive: true })
  assert.deepEqual(
    files.filter((f) => /\.m4a$/i.test(f)).map((f) => f.replaceAll('\\', '/')),
    ['assets/audio/class14-song.m4a']
  )
  for (const f of files) assert.doesNotMatch(f, /\.(?:mp4|aac|mov|webm|wav|jpg|jpeg|heic|blend|dat)$/i)
  assert.deepEqual(
    files
      .filter((f) => f.endsWith('.mp3'))
      .map((f) => f.replaceAll('\\', '/'))
      .sort(),
    [
      'assets/audio/campus.mp3',
      'assets/audio/choices.mp3',
      'assets/audio/encourage.mp3',
      'assets/audio/step0.mp3',
      'assets/audio/step1.mp3',
    ]
  )
})
