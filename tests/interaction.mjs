import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync } from 'node:fs'
import { preview } from 'vite'
const dorm = JSON.parse(readFileSync('data/dorm.json'))
const site = JSON.parse(readFileSync('data/buildings.json')).find((b) => b.id === dorm.campus.building)
const web = process.env.CAMPUS_URL
  ? null
  : await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }
)
const errors = []
mkdirSync('test-results', { recursive: true })
const url = new URL(process.env.CAMPUS_URL || 'http://127.0.0.1:' + web.httpServer.address().port + '/')
url.searchParams.set('qa', '1')
try {
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile ? { width: 844, height: 390 } : { width: 1100, height: 660 },
      isMobile: mobile,
      hasTouch: mobile,
    })
    page.setDefaultTimeout(7500)
    page.on('pageerror', (e) => errors.push(e.message))
    await page.addInitScript(() =>
      localStorage.setItem(
        'summer-v1',
        JSON.stringify({ multiplayer: false, quality: 2, tested: true, muted: true })
      )
    )
    const click = (sel) => (mobile ? page.tap(sel) : page.click(sel))
    const stats = () => page.evaluate(() => window.campusQA.stats())
    const shot = async (name) => {
      await page.waitForTimeout(190)
      await page.screenshot({
        path: 'test-results/play-' + name + (mobile ? '-phone' : '') + '.jpg',
        quality: 94,
      })
    }
    async function dormView(x, z, yaw, pitch) {
      await page.evaluate(
        (args) => window.campusQA.visit(...args),
        [site.position[0] + x, site.position[2] + z, yaw, pitch, dorm.campus.offset[1]]
      )
      await page.waitForFunction(() => window.campusQA.stats().memory?.interactions)
      await page.waitForTimeout(120)
    }
    async function act(id, key = false) {
      const prior = (await stats()).memory.interactions
      assert.ok(prior.available.includes(id), '不可用 ' + id + ' ' + prior.available)
      if (key) {
        assert.equal(prior.target, id)
        await page.keyboard.press('e')
      } else await click('[data-fixture="' + id + '"]')
      await page.waitForFunction(
        ([id, label]) => window.campusQA.stats().memory.interactions.labels[id] !== label,
        [id, prior.labels[id]]
      )
      await page.waitForTimeout(460)
    }
    try {
      await page.goto(url.href)
      await page.waitForFunction(() => window.campusQA)
      await click('#soloEdition')
      await click('#account')
      await click('#uniform [value=female]')
      await click('#guest')
      await page.reload()
      await page.waitForFunction(() => window.campusQA)
      await click('#soloEdition')
      assert.equal((await stats()).multiplayer.gender, 'female')
      await click('#play')
      await page.waitForTimeout(400)
      if (mobile) await click('#camera')
      else await page.keyboard.press('f')
      await page.waitForTimeout(800)
      await shot('girl')
      if (!mobile) await page.keyboard.press('Escape')
      await dormView(0.32, -1.27, -0.38, 0.09)
      await act('curtain', !mobile)
      await shot('closed-curtain')
      await act('curtain')
      await dormView(0, 1.46, 3.1, -0.2)
      await act('entrance')
      await shot('door')
      await act('entrance')
      for (const side of [-1, 1]) {
        await dormView(0, 2.97, (-side * Math.PI) / 2, -0.1)
        const id = side === 1 ? 'locker-right' : 'locker-left'
        await act(id)
        await shot(id)
        await act(id)
      }
      await dormView(-0.62, -4.84, Math.PI / 2, -0.3)
      for (const n of [1, 2, 3]) await act('tap-' + n)
      await shot('taps')
      for (const n of [1, 2, 3]) await act('tap-' + n)
      for (const [i, z] of [-4.255, -5.745].entries()) {
        const id = 'stall-' + (i + 1)
        await dormView(-0.81, z, -Math.PI / 2, -0.27)
        await act(id)
        if (!mobile) {
          await page.keyboard.down('w')
          await page.waitForTimeout(960)
          await page.keyboard.up('w')
          await page.waitForTimeout(180)
          assert.ok((await stats()).memory.x < 0.42, '隔间关闭时应阻挡玩家')
          await page.keyboard.down('s')
          await page.waitForTimeout(560)
          await page.keyboard.up('s')
          await page.waitForTimeout(170)
        }
        await act(id)
        await dormView(1.3, z, -0.41, -0.28)
        await act('flush-' + (i + 1))
        await shot('flush-' + (i + 1))
      }
      await dormView(0.52, -4.255, -Math.PI / 2, 0.035)
      await act('shower', !mobile)
      await shot('shower-on')
      await click('#toAlbum')
      await page.waitForSelector('#prints')
      await dormView(0.52, -4.255, -Math.PI / 2, 0.035)
      assert.equal((await stats()).memory.interactions.labels.shower, '开启淋浴')
      await page.evaluate(() => window.campusQA.visit(-30.5, 71.6, 2.89, -0.45, 0))
      await page.waitForSelector('#basketball:enabled')
      await shot('ball')
      if (mobile) await click('#basketball')
      else await page.keyboard.press('e')
      // Raise the view to face the rim while retaining possession.
      await page.evaluate(() => window.campusQA.visit(-30.5, 71.6, 2.89, 0.27, 0))
      await page.waitForFunction(() => window.campusQA.stats().basketball.aim)
      await shot('dribble')
      if (mobile) await click('#hand')
      else await page.keyboard.press('e')
      await page.waitForFunction(() => window.campusQA.stats().basketball.score === 1)
      await shot('goal')
      await page.close()
      console.log(mobile ? '手机触控模拟通过' : '电脑操作通过')
    } catch (err) {
      const state = await stats().catch(() => null)
      console.log(state?.mode, state?.memory?.interactions, state?.basketball, errors)
      await shot('failure')
      throw err
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  web?.httpServer.close()
}
