import { test } from 'node:test'
import assert from 'node:assert/strict'
import { runnerImport } from 'vite'
import { readFileSync } from 'node:fs'

const { phrases, gap } = JSON.parse(readFileSync('data/meeting.json'))
const testPrefs = (globalThis.testPrefs = { volume: 60, muted: false })
const { meetingVoice } = (
  await runnerImport('./src/memories/meetingVoice.ts', {
    configFile: false,
    plugins: [
      {
        name: 'mobile-preferences',
        enforce: 'pre',
        resolveId: (id) => (id === '../ui/view' ? '\0mobile-prefs' : null),
        load: (id) => (id === '\0mobile-prefs' ? 'export const prefs = globalThis.testPrefs' : null),
      },
    ],
  })
).module

delete globalThis.testPrefs

async function mobile(t, supported = true) {
  let seconds = 0
  const calls = []
  const synth = Object.assign(new EventTarget(), {
    getVoices: () => [{ lang: 'zh-Hans-CN', localService: true }],
    speak: (u) => calls.push(u),
    cancel() {},
  })
  t.mock.method(performance, 'now', () => seconds * 1000)
  Object.defineProperty(navigator, 'maxTouchPoints', { value: 5, configurable: true })
  globalThis.SpeechSynthesisUtterance = class {
    constructor(text) {
      this.text = text
    }
  }
  globalThis.window = supported ? { SpeechSynthesisUtterance, speechSynthesis: synth } : {}
  t.after(() => {
    delete navigator.maxTouchPoints
    delete globalThis.SpeechSynthesisUtterance
    delete globalThis.window
  })
  const voice = meetingVoice()
  const init = voice.init()
  if (supported) {
    assert.equal(calls.length, 1)
    assert.equal(calls.shift().text, '')
  }
  await init
  voice.resume()
  t.after(() => voice.cancel())
  function tick(dt) {
    seconds += dt
    voice.tick({ x: 0, y: 0, z: -2 })
  }
  return { voice, calls, synth, tick }
}

test('手机班会被拒后保留字幕，点击同步重试当前句，旧事件不能打断新播放', async (t) => {
  const { voice, calls, tick } = await mobile(t)
  tick(0.5)
  const stale = calls[0].onend
  calls[0].onerror({ error: 'not-allowed' })
  assert.equal(voice.needsRetry, true)
  assert.equal(voice.stats().source, 'captions')
  assert.equal(voice.stats().speaking, false)
  tick(4)
  tick(gap + 0.1)
  assert.equal(voice.index, 1)
  voice.retry()
  assert.deepEqual(
    calls.map((u) => u.text),
    phrases
  )
  assert.equal(voice.loaded, false)
  calls[1].onstart()
  stale()
  assert.equal(voice.needsRetry, false)
  assert.equal(voice.stats().speaking, true)
  calls[1].onend()
  tick(gap + 0.1)
  assert.equal(calls.at(-1).text, phrases[0])
  assert.equal(voice.stats().cycles, 1)
})

test('沉默超时允许重试，静音与暂停不触发重试，取消静音恢复当前句', async (t) => {
  const { voice, calls, tick } = await mobile(t)
  tick(0.5)
  tick(3.2)
  assert.equal(voice.needsRetry, true)
  voice.pause()
  voice.retry()
  assert.equal(voice.needsRetry, false)
  voice.resume()
  testPrefs.muted = true
  voice.mute()
  voice.retry()
  assert.equal(calls.length, 1)
  testPrefs.muted = false
  voice.mute()
  assert.equal(calls.length, 2)
  calls[1].onend()
  assert.equal(voice.needsRetry, true)
  voice.cancel()
  voice.retry()
  assert.equal(calls.length, 2)
})

test('识别中文语音缺失，异步装载完成后只在前台重新朗读', async (t) => {
  const { voice, calls, tick, synth } = await mobile(t)
  synth.getVoices = () => [{ lang: 'en-US', localService: true }]
  tick(0.5)
  assert.equal(voice.missingVoice, true)
  assert.equal(calls.length, 0)
  voice.pause()
  synth.getVoices = () => [
    { lang: 'en-US', localService: true },
    { lang: 'cmn-Hans-CN', localService: true },
  ]
  synth.dispatchEvent(new Event('voiceschanged'))
  tick(8)
  assert.equal(calls.length, 0)
  voice.resume()
  tick(0.1)
  assert.equal(calls[0].voice.lang, 'cmn-Hans-CN')
  assert.equal(voice.missingVoice, false)
})

test('没有系统朗读接口时继续轮播字幕且不反复提示重试', async (t) => {
  const { voice, calls, tick } = await mobile(t, false)
  assert.equal(voice.unsupported, true)
  tick(4)
  tick(gap + 0.1)
  voice.retry()
  assert.equal(voice.needsRetry, false)
  assert.equal(voice.stats().text, phrases[1])
  assert.equal(voice.stats().speaking, false)
  assert.equal(calls.length, 0)
})

test('浏览器报告正在朗读时也允许玩家主动重播，旧的完成回调不会切走', async (t) => {
  const { voice, calls, tick } = await mobile(t)
  tick(0.5)
  calls[0].onstart()
  const stale = calls[0].onend
  voice.replay()
  assert.equal(calls.length, 2)
  calls[1].onstart()
  stale()
  tick(0.1)
  assert.equal(voice.stats().speaking, true)
  assert.equal(voice.index, 0)
  assert.equal(calls[1].text, phrases[0])
})
