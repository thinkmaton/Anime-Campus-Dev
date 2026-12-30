import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright-core'

const url = new URL(process.env.CAMPUS_URL || 'http://127.0.0.1:5173/')
url.searchParams.set('qa', '1')
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }
)
const errors = []
mkdirSync('test-results', { recursive: true })

async function exercise(touch) {
  const page = await browser.newPage({
    viewport: touch ? { width: 844, height: 390 } : { width: 1200, height: 728 },
    hasTouch: touch,
    isMobile: touch,
  })
  page.setDefaultTimeout(15000)
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript((touch) => {
    localStorage.setItem('campus-guest-gender', touch ? 'female' : 'male')
    localStorage.setItem('summer-v1', JSON.stringify({ muted: true, tested: true, quality: 2 }))
  }, touch)
  await page.goto(url.href)
  await page.click('#soloEdition:enabled')
  const state = () => page.evaluate(() => window.campusQA.stats())
  const switchView = () => (touch ? page.tap('#camera') : page.keyboard.press('f'))
  const interact = () => (touch ? page.tap('#action') : page.keyboard.press('e'))
  const visit = async (...args) => {
    await page.evaluate((args) => window.campusQA.visit(...args), args)
    await page.waitForFunction(() => !window.campusQA.stats().pending)
  }
  const shot = async (id) => {
    await page.waitForTimeout(300)
    await page.screenshot({ path: 'test-results/seat-' + (touch ? 'touch-' : '') + id + '.jpg', quality: 91 })
  }
  for (const thirdFirst of [false, true]) {
    await visit(-119, -86.9, 0, -0.2, 0.32)
    const start = await state()
    await page.waitForSelector('#action:has-text("坐下")')
    if (thirdFirst) await switchView()
    await interact()
    await page.waitForSelector('#action:has-text("起身")')
    assert.equal((await state()).third, thirdFirst)
    assert.ok(await page.isVisible('#camera'))
    if (!thirdFirst) await switchView()
    await page.waitForSelector('#selfName')
    await page.waitForFunction(() => window.campusQA.stats().avatar?.z < -88)
    const seated = await state()
    assert.ok(seated.third && seated.boarding)
    assert.ok(Math.abs(seated.avatar.z + 88.235) < 0.01)
    assert.ok(Math.abs(seated.avatar.y - 0.357) < 0.01)
    if (thirdFirst) {
      await page.keyboard.down('ArrowLeft')
      await page.waitForFunction(() => window.campusQA.stats().yaw > 1.1)
      await page.keyboard.up('ArrowLeft')
      assert.deepEqual((await state()).avatar, seated.avatar)
    }
    await shot(thirdFirst ? 'orbit' : 'third')
    if (touch) assert.ok((await page.locator('#action').boundingBox()).y > page.viewportSize().height * 0.74)
    await switchView()
    await page.waitForSelector('#playerCard')
    const first = await state()
    assert.ok(first.boarding && !first.third && !first.avatar)
    assert.ok(Math.abs(first.eyeY - 1.567) < 0.001)
    await switchView()
    await page.waitForSelector('#selfName')
    await interact()
    await page.waitForFunction(() => !window.campusQA.stats().boarding)
    const end = await state()
    assert.ok(end.third)
    assert.ok(Math.hypot(end.x - start.x, end.z - start.z) < 0.01)
  }
  // Only the physical balustrade may obstruct a camera over the lake.
  await visit(-207.92, -70.5, -Math.PI / 2, 0, 0.16)
  await page.waitForSelector('#action:has-text("坐下")')
  await interact()
  await switchView()
  await page.waitForSelector('#selfName')
  const pavilion = await state()
  assert.ok(pavilion.boarding && pavilion.third && pavilion.avatar)
  await shot('pavilion')
  await interact()
  // Walk down the upper east stand. The camera follows the treads while the
  // collision cylinder remains grounded on individual 17 cm risers.
  if (!touch) {
    await visit(-186.9, -2.5, Math.PI / 2, -0.24, 7.712)
    await page.keyboard.down('w')
    const heights = await page.evaluate(async () => {
      const samples = []
      for (let i = 0; i < 500; i++) {
        await new Promise(requestAnimationFrame)
        const { x, y, eyeY } = window.campusQA.stats()
        samples.push([y, eyeY])
        if (x < -194.5) break
      }
      return samples
    })
    await page.keyboard.up('w')
    assert.ok(Math.abs(heights.at(-1)[0] - 5.332) < 0.01)
    assert.ok(heights.some(([y, eyeY]) => eyeY > y + 1.65))
    await page.waitForTimeout(450)
    const end = await state()
    assert.ok(Math.abs(end.eyeY - end.y - 1.61) < 0.002)
  }
  await page.close()
}
try {
  await exercise(false)
  await exercise(true)
  assert.deepEqual(errors, [])
  console.log('图书馆两种顺序切换座椅视角、环顾与起身、庆龄堂下楼镜头通过')
} finally {
  await browser.close()
}
