import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runnerImport } from 'vite'

const { phrases, gap, spawn, lectern } = JSON.parse(readFileSync('data/meeting.json'))
const { seatX, seatZ } = JSON.parse(readFileSync('data/class14.json'))

test('班会逐字保留两句语录，相册和班级双门保留相同编号', async () => {
  assert.deepEqual(phrases, ['阳光自信，全力以赴', '每一科都有容易和难的题，你们要学会放弃'])
  const { album, entries } = (await runnerImport('./src/memories/album.ts')).module
  assert.deepEqual(
    entries.map((e) => e.id),
    ['song', 'meal', 'square', 'meeting', 'dorm']
  )
  const ids = (atDoor) => [...album(atDoor).matchAll(/data-scene="(\d+)"/g)].map((match) => +match[1])
  assert.deepEqual(ids(false), [0, 1, 2, 3, 4])
  assert.deepEqual(ids(true), [0, 1, 3])
})
test('班会相册落点朝向讲台，沿初始方向退到后排不擦碰桌角', () => {
  for (const z of seatZ) {
    if (z > spawn.z) continue
    const x = spawn.x + (z - spawn.z) * Math.tan(spawn.yaw)
    assert.ok(seatX.every((center) => Math.abs(center - x) > 0.2 + 0.716 / 2))
  }
  const bearing = Math.atan2(spawn.x - lectern.x, spawn.z - lectern.z)
  assert.ok(Math.cos(spawn.yaw - bearing) > 0.94)
})

// The macOS PCM path is exercised in the production browser tests. Here
// drive Web Speech callbacks explicitly to cover slower / missing voices.
test('系统朗读等待上一句结束才排下一句，暂停、退出时清除待播内容', async (t) => {
  const { meetingVoice } = (
    await runnerImport('./src/memories/meetingVoice.ts', {
      configFile: false,
      plugins: [
        {
          name: 'preferences',
          enforce: 'pre',
          resolveId: (id) => (id === '../ui/view' ? '\0preferences' : null),
          load: (id) => (id === '\0preferences' ? 'export const prefs={volume:60,muted:false}' : null),
        },
      ],
    })
  ).module
  let seconds = 0,
    active,
    stops = 0
  const spoken = []
  t.mock.method(performance, 'now', () => seconds * 1000)
  globalThis.SpeechSynthesisUtterance = class {
    constructor(text) {
      this.text = text
    }
  }
  globalThis.window = {
    SpeechSynthesisUtterance,
    speechSynthesis: {
      getVoices: () => [{ lang: 'zh-CN', localService: true }],
      speak(u) {
        assert.equal(active, undefined)
        active = u
        spoken.push(u.text)
        u.onstart()
      },
      cancel() {
        stops++
        active = undefined
      },
    },
  }
  t.after(() => {
    delete globalThis.SpeechSynthesisUtterance
    delete globalThis.window
  })
  const voice = meetingVoice()
  const advance = (n) => {
    seconds += n
    voice.tick({ x: 0, y: 0, z: -2 })
  }
  const finish = () => {
    active.onend()
    active = undefined
  }
  await voice.init()
  voice.resume()
  advance(0.5)
  assert.equal(active.lang, 'zh-CN')
  assert.equal(active.volume, 1)
  assert.ok(voice.amplitude > 0)
  advance(4.1)
  assert.deepEqual(spoken, phrases.slice(0, 1))
  finish()
  advance(0.1)
  assert.equal(voice.amplitude, 0)
  advance(gap)
  assert.deepEqual(spoken, phrases)
  finish()
  advance(gap + 0.1)
  assert.equal(voice.stats().cycles, 1)
  assert.equal(active.text, phrases[0])
  const lateEnd = active.onend
  voice.pause()
  const elapsed = voice.t
  advance(12)
  lateEnd()
  assert.equal(stops, 1)
  assert.equal(voice.t, elapsed)
  voice.resume()
  advance(0.1)
  assert.equal(active.text, phrases[0])
  voice.cancel()
  advance(20)
  assert.equal(stops, 2)
  assert.equal(active, undefined)
  assert.equal(voice.playing, false)
  assert.equal(spoken.length, 4)
})
