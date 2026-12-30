// Check the same build at the site root and a Pages-style subpath.
import { preview } from 'vite'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync, readdirSync } from 'node:fs'

const out = 'test-results'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }
)
const errors = [],
  report = { browser: browser.version(), errors }
const base = '/Anime-Campus-Dev/'
for (const f of readdirSync('dist', { recursive: true }))
  if (f.replaceAll('\\', '/') !== 'assets/audio/class14-song.m4a')
    assert.doesNotMatch(f, /\.m4a|\.mp4|\.aac|\.jpeg|\.jpg|references|\.local\//i)
const servers = []
try {
  for (const mobile of [false, true]) {
    const server = await preview({
      configFile: mobile ? false : undefined,
      base: mobile ? base : '/',
      preview: { port: 0, host: '127.0.0.1' },
      logLevel: 'error',
    })
    servers.push(server)
    const prefix = 'http://127.0.0.1:' + server.httpServer.address().port
    const name = mobile ? 'mobile' : 'desktop'
    const stats = (report[name] = {})
    const page = await browser.newPage({
      viewport: mobile ? { width: 844, height: 390 } : { width: 1360, height: 800 },
      hasTouch: mobile,
      isMobile: mobile,
      deviceScaleFactor: mobile ? 2 : 1,
    })
    await page.addInitScript((mobile) => {
      localStorage.setItem('summer-v1', JSON.stringify({ tested: true, quality: mobile ? 1 : 2 }))
    }, mobile)
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('response', (res) => {
      if (res.status() >= 400) errors.push(res.url() + ' ' + res.status())
    })
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    const requests = []
    page.on('request', (r) => requests.push(r.url()))
    const read = () => page.evaluate(() => window.campusQA.stats())
    const state = async () => (await read()).memory
    const click = (sel) => (mobile ? page.tap(sel) : page.click(sel))
    const shot = async (id) => {
      await page.waitForTimeout(160)
      await page.screenshot({ path: out + '/class14-' + name + '-' + id + '.jpg', quality: 92 })
    }
    page.setDefaultTimeout(10000)
    await page.goto(prefix + (mobile ? base : '/') + '?qa=1')
    await page.waitForFunction(() => window.campusQA)
    await click('#soloEdition')
    assert.equal(requests.filter((x) => /class14|actors-|room-|food-|square-/.test(x)).length, 0)
    await click('#memories')
    await page.waitForFunction(
      () =>
        [...document.querySelectorAll('#prints img')].length === 5 &&
        [...document.querySelectorAll('#prints img')].every((i) => i.naturalWidth > 0)
    )
    await shot('album')
    // Both entrances now stream actual campus LODs. Warm the zones, return
    // to the same place and wait for GLBs to settle before comparing GPU counts.
    async function settled() {
      await page.waitForFunction(() => window.campusQA.stats().pending === 0)
      await page.waitForTimeout(200)
      return read()
    }
    // A synthetic, amplitude-modulated sine wave exercises the file picker,
    // lip sync, mute and loop path without depending on any external recording.
    async function loadTestClip() {
      const rate = 16000
      const n = 2 * rate
      const wav = Buffer.alloc(44 + 2 * n)
      wav.write('RIFF')
      wav.writeUInt32LE(wav.length - 8, 4)
      wav.write('WAVEfmt ', 8)
      wav.writeUInt32LE(16, 16)
      wav.writeUInt16LE(1, 20)
      wav.writeUInt16LE(1, 22)
      wav.writeUInt32LE(rate, 24)
      wav.writeUInt32LE(rate * 2, 28)
      wav.writeUInt16LE(2, 32)
      wav.writeUInt16LE(16, 34)
      wav.write('data', 36)
      wav.writeUInt32LE(n * 2, 40)
      for (let i = 0; i < n; i++) {
        const t = i / rate
        wav.writeInt16LE(
          Math.round((2200 + 1950 * Math.sin(4 * Math.PI * t)) * Math.sin(440 * Math.PI * t)),
          44 + 2 * i
        )
      }
      await page.setInputFiles('#loadSong', { name: 'fixture.wav', mimeType: 'audio/wav', buffer: wav })
      await page.waitForFunction(() => Math.abs(window.campusQA.stats().memory.duration - 2) < 0.1)
    }
    const open = async (i) => {
      await click('[data-scene="' + i + '"]')
      await page.waitForSelector('#walkTools')
      await page.waitForFunction(() => window.campusQA.stats().memory?.playing)
      await page.waitForTimeout(300)
    }
    for (const [i, id] of ['song', 'meal', 'square', 'meeting'].entries()) {
      const models = () => requests.filter((url) => url.endsWith('/actors/meeting.glb')).length
      assert.equal(models(), 0, 'The teacher must only load in the class meeting')
      await open(i)
      if (id === 'meeting') assert.equal(models(), 1)
      const s = await state()
      assert.equal(s.entry, id)
      const global = await read()
      assert.ok(i === 2 ? global.events.plaza && global.z < -155 : global.events.class14 && global.y > 4.2)
      assert.equal(global.events.lesson, ['song', 'meal', 'quiet', 'meeting'][i])
      assert.ok(i === 2 ? global.events.npcs > 25 : global.events.participants >= 49)
      assert.ok(s.time > 0)
      if (id === 'meeting') {
        assert.equal(global.events.participants, 49)
        assert.equal(s.quote.index, 0)
        assert.equal(s.quote.text, '阳光自信，全力以赴')
        assert.equal(s.quote.source, 'dialogue')
        assert.ok(await page.locator('#meetingCue').isVisible())
        assert.equal(await page.locator('#meetingCue .speaker').textContent(), '蔡老师')
        assert.ok(await page.locator('#pickSong').isHidden())
      }
      if (!i) {
        assert.equal(s.audio, true)
        assert.ok(Math.abs(s.duration - 31.28) < 0.1)
        assert.equal(requests.filter((url) => url.endsWith('/class14-song.m4a')).length, 1)
        assert.ok(await page.locator('#pickSong').isVisible())
        await click('#singVolume')
        assert.equal(await page.locator('#singVolume').getAttribute('aria-label'), '开启原声')
        await click('#singVolume')
      }
      const samples = await page.evaluate(async () => {
        const start = performance.now()
        let frames = 0,
          maxCalls = 0,
          maxTriangles = 0,
          low = 1,
          high = 0,
          last = start
        const times = []
        do {
          await new Promise((r) => requestAnimationFrame(r))
          const now = performance.now()
          frames++
          times.push(now - last)
          last = now
          const { calls, triangles, memory } = window.campusQA.stats()
          low = Math.min(low, memory.level)
          high = Math.max(high, memory.level)
          maxCalls = Math.max(calls, maxCalls)
          maxTriangles = Math.max(triangles, maxTriangles)
        } while (last - start < 1600)
        return {
          fps: +((1000 * frames) / (last - start)).toFixed(1),
          p95ms: +times.sort((a, b) => a - b)[Math.floor(frames * 0.95)].toFixed(2),
          maxCalls,
          maxTriangles,
          low,
          high,
        }
      })
      assert.ok(samples.maxCalls < 100)
      if (mobile) assert.ok(samples.maxTriangles < 200000)
      if (!i || id === 'meeting') assert.ok(samples.high - samples.low > 0.04)
      stats[id] = {
        ...samples,
        audioAtStart: s.audio,
        audioDuringTest: (await state()).audio,
        duration: (await state()).duration,
      }
      console.log(name, id, stats[id])
      const hold = async (key, fn) => {
        await page.keyboard.down(key)
        try {
          await page.waitForFunction(fn, null, { timeout: 5000 })
        } finally {
          await page.keyboard.up(key)
        }
        await page.waitForTimeout(180)
      }
      // No cut, pan or drift should occur on a stationary player.
      assert.equal(await page.locator('video,#shots,#scrub,#toggleClip,#autoShot').count(), 0)
      for (const k of ['x', 'z', 'yaw', 'pitch']) assert.equal((await state())[k], s[k])
      assert.ok((await state()).time > s.time + 1)
      await shot(id + '-0')
      const beforeMap = await read()
      if (mobile) await click('#memoryMap')
      else await page.keyboard.press('m')
      await page.waitForSelector('#panel.map')
      assert.ok(!(await state()).playing)
      if (id === 'meeting') {
        const paused = await state()
        await page.waitForTimeout(250)
        assert.equal((await state()).time, paused.time)
        assert.ok(await page.locator('#meetingCue').isHidden())
      }
      await click('#close')
      await page.waitForFunction(() => window.campusQA.stats().memory?.playing)
      const resumed = await read()
      for (const key of ['x', 'y', 'z', 'yaw']) assert.equal(resumed[key], beforeMap[key])

      if (id === 'meeting') {
        await click('#singVolume')
        assert.equal(await page.locator('#singVolume').getAttribute('aria-label'), '开启班会语音')
        await click('#singVolume')
        await page.waitForFunction(
          () =>
            window.campusQA.stats().memory.quote.index === 1 && window.campusQA.stats().memory.level > 0.1,
          null,
          { timeout: 15000 }
        )
        assert.equal(
          await page.locator('#meetingCue .phrase').textContent(),
          '每一科都有容易和难的题，你们要学会放弃'
        )
        assert.equal(await page.locator('#meetingCue .speaker').textContent(), '蔡老师')
        const q = await state()
        assert.equal(q.quote.text, '每一科都有容易和难的题，你们要学会放弃')
        await shot('meeting-second')
        await page.waitForFunction(
          () =>
            window.campusQA.stats().memory.quote.cycles >= 1 &&
            window.campusQA.stats().memory.quote.index === 0,
          null,
          { timeout: 17000 }
        )
        assert.equal(await page.locator('#meetingCue .phrase').textContent(), '阳光自信，全力以赴')
        const cycle = await state()
        assert.equal(cycle.quote.cycles, 1)
        assert.equal(cycle.x, s.x)
        assert.equal(cycle.yaw, s.yaw)
        Object.assign(stats[id], {
          source: q.quote.source,
          loopSeconds: +cycle.time.toFixed(2),
          didLoop: true,
        })
        if (mobile) {
          // Verify a clear path for a multitouch walk along this aisle.
          assert.ok(Math.abs(cycle.x + 2.14) < 0.02)
        }
      }
      if (mobile) {
        const cdp = await page.context().newCDPSession(page)
        const touch = (type, points) =>
          cdp.send('Input.dispatchTouchEvent', {
            type,
            touchPoints: points.map(([id, x, y]) => ({ id, x, y })),
          })
        const pad = await page.locator('#pad').boundingBox()
        const x = pad.x + pad.width / 2,
          y = pad.y + pad.height / 2
        await touch('touchStart', [[1, x, y]])
        await touch('touchMove', [[1, x, y - 51]])
        await page.waitForTimeout(390)
        await touch('touchStart', [
          [1, x, y - 51],
          [2, 638, 137],
        ])
        await touch('touchMove', [
          [1, x, y - 51],
          [2, 556, 158],
        ])
        await page.waitForTimeout(70)
        await touch('touchEnd', [])
        await page.waitForTimeout(220)
        const moved = await state()
        assert.ok(Math.hypot(moved.x - s.x, moved.z - s.z) > 0.45)
        assert.ok(moved.yaw > s.yaw + 0.2)
        await click('#jump')
        await page.waitForTimeout(135)
        assert.ok((await state()).y > 0.08)
        await page.waitForTimeout(510)
        await click('#run')
        await click('#crouch')
        await page.waitForTimeout(285)
        assert.ok((await state()).eye < 1.14)
        await shot(id + '-walk')
        await click('#respawnMemory')
        assert.equal((await state()).x, s.x)
        assert.ok(!(await state()).crouched)
        await page.setViewportSize({ width: 390, height: 844 })
        await click('#walkTools [data-orient]')
        await page.waitForFunction(() => window.campusQA.stats().view.aspect < 1)
        await shot(id + '-portrait')
        const bar = await page.locator('#walkTools').boundingBox()
        assert.ok(bar.x >= 0 && bar.x + bar.width <= 390)
        assert.ok(
          bar.x >=
            (await page.locator('#toAlbum').boundingBox()).x +
              (await page.locator('#toAlbum').boundingBox()).width
        )
        await click('#walkTools [data-orient]')
        await page.setViewportSize({ width: 844, height: 390 })
        await page.waitForFunction(
          () => window.campusQA.stats().view.aspect > 1 && !window.campusQA.stats().view.rotated
        )
      } else {
        await page.keyboard.press('Space')
        await page.waitForTimeout(120)
        assert.ok((await state()).y > 0.09, 'Space jumps')
        await page.waitForTimeout(515)
        if (id === 'song') {
          const here = await read()
          assert.ok(here.y > 4.2 && here.y < 4.3 && here.events.participants === 49)
          await hold('ArrowRight', () => window.campusQA.stats().memory.yaw < 1.81)
          await hold('w', () => window.campusQA.stats().memory.x < -1.6)
          await hold('ArrowLeft', () => window.campusQA.stats().memory.yaw > 2.88)
          await shot('song-lead')
          await page.keyboard.press('Home')
          await hold('ArrowRight', () => window.campusQA.stats().memory.yaw < -0.7)
          await page.keyboard.press('c')
          await page.waitForTimeout(300)
          assert.ok((await state()).eye < 1.12)
          await shot('song-1')
        } else if (id === 'meal') {
          await hold('w', () => window.campusQA.stats().memory.z < 2.72)
          await hold('a', () => window.campusQA.stats().memory.x < -0.97)
          await hold('ArrowLeft', () => window.campusQA.stats().memory.yaw > 1.09)
          await hold('ArrowDown', () => window.campusQA.stats().memory.pitch < -0.71)
          await shot('meal-1')
          await page.keyboard.press('Home')
          await hold('w', () => window.campusQA.stats().memory.z < 2.75)
          await hold('d', () => window.campusQA.stats().memory.x > 0.97)
          await hold('ArrowRight', () => window.campusQA.stats().memory.yaw < -1.08)
          await hold('ArrowDown', () => window.campusQA.stats().memory.pitch < -0.67)
          await shot('meal-2')
          await page.keyboard.press('Home')
          await hold('w', () => window.campusQA.stats().memory.z < -3.2)
          await shot('meal-back')
        } else if (id === 'meeting') {
          await hold('w', () => window.campusQA.stats().memory.z > 3.1)
          assert.equal((await read()).events.speaker.level, 0)
          await page.waitForFunction(() => window.campusQA.stats().memory.level > 0.38)
          await shot('meeting-close')
          await page.keyboard.press('Home')
          await hold('s', () => window.campusQA.stats().memory.z < -0.9)
          await shot('meeting-seats')
        } else {
          await hold('w', () => window.campusQA.stats().memory.x > -3.8)
          await shot('square-walk')
          await page.keyboard.press('Home')
          await hold('ArrowLeft', () => window.campusQA.stats().memory.yaw > 0.18)
          await shot('square-stage')
        }
        await page.keyboard.press('Home')
        const reset = await state()
        for (const prop of ['x', 'z', 'yaw', 'pitch']) assert.equal(reset[prop], s[prop])
        await page.mouse.move(686, 361)
        await page.mouse.down()
        await page.mouse.move(755, 319, { steps: 6 })
        await page.mouse.up()
        await page.waitForTimeout(130)
        assert.ok(Math.abs((await state()).yaw - s.yaw) > 0.04)
        await page.keyboard.press('r')
      }
      if (mobile) await click('#toAlbum')
      await page.waitForTimeout(170)
      assert.equal((await read()).mode, 'album')
      const after = await settled()
      assert.equal(after.events.class14, false)
      assert.equal(after.events.plaza, false)
      assert.equal(after.events.npcs, 0)
      assert.equal(after.events.speaker, undefined)
      assert.equal(await page.locator('#meetingCue').count(), 0)
    }
    // The animated title camera can change which permanent campus meshes
    // enter the frustum. Compare GPU counts from the same fixed gate pose.
    const activities = ['song', 'meal', 'square', 'meeting']
    const gate = async () => {
      await page.evaluate(() => window.campusQA.visit(0, 20, 0, 0.14))
      await settled()
      await page.keyboard.press('r')
      await page.waitForSelector('#prints')
      return settled()
    }
    await click('#close')
    assert.equal((await read()).mode, 'home')
    await gate()
    const revisit = async (i) => {
      await open(i)
      await click('#toAlbum')
      const closed = await settled()
      assert.ok(!closed.events.class14 && !closed.events.plaza)
      return gate()
    }
    for (const i of activities.keys()) await revisit(i)
    const baseline = await settled()
    stats.warm = { geometries: baseline.geometries, textures: baseline.textures }
    for (const [i, id] of activities.entries()) {
      const after = await revisit(i)
      for (const k of ['geometries', 'textures']) {
        const delta = after[k] - baseline[k]
        stats[id][k + 'Delta'] = delta
        assert.ok(delta <= 0, id + ': unreleased ' + k + ' ' + delta + ' vs ' + baseline[k])
      }
    }
    await click('#close')
    await page.keyboard.press('Escape')
    await click('#home')
    await click('#memories')
    if (mobile) {
      await open(3)
      await click('#walkTools [data-orient]')
      await click('#toAlbum')
      await page.setViewportSize({ width: 390, height: 844 })
      await shot('album-portrait')
      assert.ok(!requests.some((x) => x.includes('/__class14/')))
    }
    await open(0)
    if (mobile) {
      await loadTestClip()
      assert.ok(Math.abs((await state()).duration - 2) < 0.1)
    } else {
      // Cross a complete audio loop while idle. The world continues to move,
      // the player's position and direction must remain entirely under input control.
      const first = await state()
      await page.waitForFunction(
        () => {
          const m = window.campusQA.stats().memory
          return m.time > m.duration + 0.35
        },
        null,
        { timeout: 41000 }
      )
      const later = await state()
      for (const key of ['x', 'y', 'z', 'yaw', 'pitch', 'eye']) assert.equal(later[key], first[key])
      assert.ok(later.audio && later.playing && Math.abs(later.duration - 31.28) < 0.1)
      report.loopSeconds = +later.time.toFixed(2)
    }
    await page.keyboard.press('Escape')
    await click('#close')
    assert.equal((await read()).mode, 'home')
    await page.evaluate(() => window.campusQA.visit(-184, 192.75, 0.39, 0, 0.045))
    await page.keyboard.press('r')
    await page.waitForSelector('#prints')
    await open(1)
    await page.keyboard.down('w')
    await page.waitForTimeout(510)
    await page.keyboard.up('w')
    assert.ok((await state()).z < 3.2)
    await click('#toAlbum')
    await click('#close')
    const returned = await read()
    assert.equal(returned.mode, 'play')
    assert.equal(returned.yaw, 0.39)
    assert.ok(Math.abs(returned.x + 184) < 0.05 && Math.abs(returned.z - 192.75) < 0.05)
    await page.keyboard.press('Escape')
    await click('#pauseAlbum')
    await click('#close')
    assert.equal((await read()).mode, 'pause')
    await page.keyboard.press('r')
    assert.equal((await read()).mode, 'album')
    await page.keyboard.press('Escape')
    assert.equal((await read()).mode, 'pause')
    await page.close()
  }
  assert.deepEqual(errors, [])
  console.log('Memory browser checks passed')
} finally {
  writeFileSync(out + '/memories.json', JSON.stringify(report, null, 2) + '\n')
  if (errors.length) console.error(errors)
  for (const server of servers) await server.close()
  await browser.close()
}
