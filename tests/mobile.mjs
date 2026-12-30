// Run the production build as a static site, without the localhost audio plugin.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium, webkit } from 'playwright-core'
import { preview } from 'vite'

const live = process.env.CAMPUS_URL
const base = '/Anime-Campus-Dev/'
const server = live
  ? null
  : await preview({
      configFile: false,
      base,
      preview: { port: 0, host: '127.0.0.1' },
      logLevel: 'error',
    })
const url =
  (live ?? 'http://127.0.0.1:' + server.httpServer.address().port + base) + '?qa=1&mobile=' + Date.now()
const out = 'test-results/' + (live ? 'online-' : '') + 'phone-'
mkdirSync('test-results', { recursive: true })
const results = {}
const targets = process.argv.includes('--webkit') ? [chromium, webkit] : [chromium]
const portrait = { width: 390, height: 844 },
  landscape = { width: 844, height: 390 }
try {
  for (const engine of targets) {
    const name = engine.name()
    const browser = await engine.launch({
      ignoreDefaultArgs: ['--mute-audio'],
      ...(engine === chromium
        ? process.env.CHROME_PATH
          ? { executablePath: process.env.CHROME_PATH }
          : { channel: 'chrome' }
        : {}),
      ...(live && process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {}),
    })
    const errors = []
    const report = (results[name] = { version: browser.version(), errors })
    try {
      const page = await browser.newPage({
        viewport: portrait,
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 2,
      })
      page.setDefaultTimeout(live ? 160000 : 20000)
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text().slice(0, 200))
      })
      page.on('pageerror', (e) => errors.push(e.message))
      let songRequests = 0
      page.on('request', (r) => {
        if (r.url().endsWith('/audio/class14-song.m4a')) songRequests++
        if (r.url().endsWith('/actors/teacher-library.glb')) errors.push('Studio should not load in campus')
        if (r.url().includes('/__class14/')) errors.push('Unexpected private audio request')
      })
      page.on('response', (r) => {
        if (r.status() >= 400) errors.push([r.status(), r.url()])
      })
      // Probe the actual stream after the master gain, separately from the
      // initial bell. The analyser passes no extra sound to the destination.
      await page.addInitScript(() => {
        const connect = AudioNode.prototype.connect
        AudioNode.prototype.connect = function (...args) {
          // Probe the two looping sources separately from ambience and footsteps.
          if (this instanceof AudioBufferSourceNode && this.loop && this.buffer?.duration > 10) {
            const meter = this.context.createAnalyser()
            if (this.buffer.duration > 25) window.songMeter = meter
            else window.lineMeter = meter
            connect.call(this, meter)
            return connect.apply(meter, args)
          }
          if (args[0] === this.context.destination && !window.meter) {
            window.meter = this.context.createAnalyser()
            const output = this.context.createGain()
            output.gain.value = 0.00001
            connect.call(this, window.meter)
            connect.call(window.meter, output)
            return connect.apply(output, args)
          }
          return connect.apply(this, args)
        }
        window.peak = (meter = window.meter) => {
          if (!meter) return 0
          const data = new Float32Array(meter.fftSize)
          meter.getFloatTimeDomainData(data)
          return data.reduce((v, x) => Math.max(v, Math.abs(x)), 0)
        }
      })
      const get = () => page.evaluate(() => window.campusQA.stats())
      const shot = async (id) => {
        await page.waitForTimeout(180)
        await page.screenshot({ path: out + name + '-' + id + '.jpg', quality: 91, scale: 'css' })
      }
      const checkButtons = async () => {
        const bad = await page.evaluate(() =>
          [
            ...document.querySelectorAll(
              '#homeTools button, #intro button, #hud button, #walkTools button, #toAlbum, #pad, #prints button, #retryVoice'
            ),
          ]
            .filter((b) => {
              const r = b.getBoundingClientRect()
              if (!r.width || !r.height) return false
              const elem = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
              return (
                r.x < -1 ||
                r.y < -1 ||
                r.right > innerWidth + 1 ||
                r.bottom > innerHeight + 1 ||
                !b.contains(elem)
              )
            })
            .map((b) => b.id || b.className)
        )
        assert.deepEqual(bad, [])
      }
      await page.goto(url, { waitUntil: 'domcontentloaded' })
      await page.waitForSelector('#soloEdition:enabled')
      await checkButtons()
      await shot('editions')
      await page.tap('#soloEdition')
      assert.equal((await get()).audio.active, false)
      await checkButtons()
      report.initial = (await get()).view
      assert.ok(report.initial.aspect > 1 && report.initial.rotated, '首次竖持手机应显示横屏画面')
      await shot('home')
      await page.tap('#homeTools [data-orient]')
      await page.waitForFunction(() => window.campusQA.stats().view.aspect < 1)
      await checkButtons()
      await shot('home-portrait')
      await page.setViewportSize(landscape)
      await page.waitForFunction(
        () => window.campusQA.stats().view.aspect < 1 && window.campusQA.stats().view.rotated
      )
      await checkButtons()
      await page.setViewportSize(portrait)
      await page.waitForFunction(() => !window.campusQA.stats().view.rotated)
      await page.tap('#homeTools [data-orient]')
      await page.waitForFunction(() => window.campusQA.stats().view.aspect > 1)
      await page.waitForFunction(() => window.campusQA.stats().audio.time > 1.2)
      await page.waitForFunction(() => window.peak() > 0.003)
      report.peak = await page.evaluate(() => window.peak())
      report.turned = (await get()).view
      await shot('turned')
      console.log(name, 'stream peak', report.peak, 'turn', report.turned)
      await checkButtons()
      await page.tap('#play')
      await page.waitForSelector('#pad')
      await checkButtons()
      await page.tap('#playAudio')
      await page.waitForFunction(() => window.campusQA.stats().audio.muted && window.peak() === 0)
      await page.tap('#playAudio')
      await page.waitForFunction(() => !window.campusQA.stats().audio.muted && window.peak() > 0.003)
      const before = await get()
      const pad = await page.locator('#pad').boundingBox()
      const px = pad.x + pad.width / 2,
        py = pad.y + pad.height / 2
      if (engine === chromium) {
        const cdp = await page.context().newCDPSession(page)
        const touch = (type, ...points) =>
          cdp.send('Input.dispatchTouchEvent', {
            type,
            touchPoints: points.map(([x, y], id) => ({ x, y, id })),
          })
        const turn = before.view.rotated
        const look = turn ? [200, 560] : [560, 200]
        await touch('touchStart', [px, py], look)
        await touch('touchMove', turn ? [px + 43, py] : [px, py - 43], turn ? [200, 480] : [480, 200])
        await page.waitForTimeout(790)
        await touch('touchEnd')
        assert.ok((await get()).yaw > 0.13)
      } else {
        await page.mouse.move(px, py)
        await page.mouse.down()
        await page.mouse.move(px + (before.view.rotated ? 43 : 0), py - (before.view.rotated ? 0 : 43))
        await page.waitForTimeout(800)
        await page.mouse.up()
      }
      const after = await get()
      assert.ok(after.z < before.z - 0.5)
      assert.ok(after.audio.steps > 0)
      report.moving = after.audio
      await page.tap('#map')
      await page.waitForSelector('#panel.map')
      await shot('map')
      await page.tap('#close')
      await page.setViewportSize(landscape)
      await page.waitForFunction(
        () => !window.campusQA.stats().view.rotated && window.campusQA.stats().view.aspect > 1
      )
      await shot('landscape')
      await page.tap('#pause')
      await page.tap('#pauseAlbum')
      await page.waitForFunction(() =>
        [...document.querySelectorAll('#prints img')].every((img) => img.naturalWidth)
      )
      await shot('album')
      assert.equal(songRequests, 0)
      await page.tap('[data-scene="0"]')
      await page.waitForSelector('#walkTools')
      assert.equal(songRequests, 1)
      await checkButtons()
      const song = (await get()).memory
      assert.ok(song.audio && Math.abs(song.duration - 31.28) < 0.1)
      const sampleSong = await page.waitForFunction(() => {
        if (!window.songMeter) return false
        const peak = window.peak(window.songMeter),
          output = window.peak()
        if (peak > 0.045 && output > 0.025) return { peak, output }
      })
      report.song = { duration: song.duration, ...(await sampleSong.jsonValue()) }
      await shot('song')
      await page.tap('#singVolume')
      await page.waitForFunction(() => window.campusQA.stats().audio.muted && window.peak() === 0)
      await page.tap('#singVolume')
      await page.waitForFunction(() => !window.campusQA.stats().audio.muted && window.peak() > 0.025)
      await page.tap('#toAlbum')
      await page.waitForFunction(() => window.campusQA.stats().audio.mix === 1)
      assert.equal((await get()).mode, 'album')
      // Verify the actual production path even without a voice pack.
      await page.evaluate(() =>
        Object.defineProperty(window, 'speechSynthesis', { value: undefined, configurable: true })
      )
      await page.tap('[data-scene="3"]')
      await page.waitForSelector('#meetingCue .phrase')
      await page.waitForSelector('#walkTools')
      await checkButtons()
      assert.equal((await get()).memory.quote.source, 'dialogue')
      assert.ok((await get()).audio.mix <= 0.04)
      const measureLine = async (index) => {
        const frame = await page.waitForFunction((index) => {
          const { quote, time } = window.campusQA.stats().memory
          const voice = window.lineMeter && window.peak(window.lineMeter)
          const output = window.peak()
          if (voice > 0.12 && output > 0.045 && quote.index === index && quote.speaking) {
            return { voice, output, time }
          }
        }, index)
        return frame.jsonValue()
      }
      report.dialogue = [await measureLine(0), await measureLine(1)]
      report.meeting = (await get()).memory.quote
      await shot('meeting')
      await page.waitForTimeout(800)
      const beforeReplay = (await get()).memory.time
      await page.tap('#replayVoice')
      await page.waitForFunction((t) => window.campusQA.stats().memory.time < t - 0.3, beforeReplay)
      report.replay = await measureLine(1)
      await page.setViewportSize(portrait)
      await page.waitForFunction(() => window.campusQA.stats().view.rotated)
      await checkButtons()
      await page.tap('#walkTools [data-orient]')
      await page.waitForFunction(() => window.campusQA.stats().view.aspect < 1)
      await checkButtons()
      await shot('portrait')
      await page.tap('#singVolume')
      await page.waitForFunction(() => window.campusQA.stats().audio.muted && window.peak() === 0)
      await page.reload({ waitUntil: 'domcontentloaded' })
      await page.waitForSelector('#soloEdition:enabled')
      await page.tap('#soloEdition')
      assert.ok((await get()).view.aspect < 1, '刷新后应保持手动选择的竖屏')
      await page.tap('#play')
      assert.equal((await get()).audio.muted, true)
      await page.tap('#playAudio')
      await page.waitForFunction(() => window.campusQA.stats().audio.time > 1.2 && window.peak() > 0.003)
      if (!live && engine === chromium) {
        // Simulate an interrupted audio session and a first play denied by policy.
        await page.evaluate(() => window.meter.context.suspend())
        await page.waitForSelector('#retrySound')
        await page.tap('#retrySound')
        await page.waitForFunction(() => window.peak() > 0.003 && window.meter.context.state === 'running')
        await page.setViewportSize({ width: 320, height: 568 })
        // Unreadable dialogue must still allow the browser speech fallback.
        await page.route('**/audio/encourage.mp3', (r) =>
          r.fulfill({ status: 200, contentType: 'audio/mpeg', body: 'invalid' })
        )
        await page.addInitScript(() => {
          Object.defineProperty(document, 'fullscreenEnabled', { value: false })
          screen.orientation.lock = () => Promise.reject(new DOMException('Unsupported', 'NotSupportedError'))
          const play = HTMLMediaElement.prototype.play
          HTMLMediaElement.prototype.play = function () {
            HTMLMediaElement.prototype.play = play
            return Promise.reject(new DOMException('Blocked', 'NotAllowedError'))
          }
          speechSynthesis.getVoices = () => []
          speechSynthesis.speak = (line) => {
            if (!line.text) return
            if (!window.retried) {
              window.retried = true
              line.onerror?.({ error: 'not-allowed' })
            } else {
              window.replayed = line.text
              line.onstart?.()
            }
          }
        })
        await page.reload({ waitUntil: 'domcontentloaded' })
        await page.waitForSelector('#soloEdition:enabled')
        await page.tap('#soloEdition')
        await checkButtons()
        await shot('small')
        await page.tap('#memories')
        await page.waitForSelector('#retrySound')
        await page.tap('#retrySound')
        await page.waitForFunction(() => window.campusQA.stats().audio.time > 1.2 && window.peak() > 0.003)
        await page.tap('[data-scene="3"]')
        await page.waitForSelector('#retryVoice')
        await shot('retry')
        await checkButtons()
        await page.tap('#retryVoice')
        await page.waitForFunction(() => window.campusQA.stats().memory.quote.speaking)
        assert.equal(await page.evaluate(() => window.replayed), (await get()).memory.quote.text)
        await page.tap('#walkTools [data-orient]')
        await page.waitForFunction(() => window.campusQA.stats().view.rotated)
        await checkButtons()
        await shot('small-turned')
        await page.tap('#toAlbum')
        await page.tap('#close')
        await shot('small-title')
        await checkButtons()
        report.recovered = true
      }
      assert.deepEqual(errors, [])
      console.log(name, 'passed', report)
    } catch (e) {
      console.log(name, 'errors', errors)
      const p = browser.contexts()[0]?.pages()[0]
      if (p) {
        console.log(
          await p
            .evaluate(() => [
              document.getElementById('msg')?.textContent,
              window.campusQA?.stats().audio,
              window.campusQA?.stats().view,
              window.peak(),
            ])
            .catch(() => {})
        )
        await p.screenshot({ path: out + name + '-failed.jpg', quality: 90, scale: 'css' }).catch(() => {})
      }
      throw e
    } finally {
      await browser.close()
    }
  }
} finally {
  writeFileSync(out + 'report.json', JSON.stringify(results, null, 2))
  await server?.close()
}
