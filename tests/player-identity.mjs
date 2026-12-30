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

async function check(touch) {
  const page = await browser.newPage({
    viewport: touch ? { width: 844, height: 390 } : { width: 1152, height: 700 },
    hasTouch: touch,
    isMobile: touch,
  })
  page.setDefaultTimeout(20000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => {
    if (r.method() !== 'GET') errors.push('单机版意外发送 ' + r.method() + ' ' + r.url())
  })
  const click = (s) => (touch ? page.tap(s) : page.click(s))
  const image = page.locator('#playerPortrait')
  const where = page.locator('#playerId')
  const shot = (name) =>
    page.screenshot({ path: 'test-results/identity-' + name + '.jpg', quality: 92, scale: 'css' })
  const start = async () => {
    await page.goto(url.href)
    await click('#soloEdition:enabled')
    await click('#play')
    await where.waitFor()
    assert.ok(await page.isHidden('#selfName'))
    return await where.textContent()
  }
  const name = await start()
  assert.match(name, /^玩家 \d{4}$/)
  assert.equal(await page.textContent('.portrait title'), '？')
  assert.ok(await page.isVisible('.portrait svg'))
  assert.ok(await image.isHidden())
  await shot(touch ? 'touch' : 'desktop')
  if (touch) {
    await page.tap('#hud [data-orient]')
    await page.setViewportSize({ width: 375, height: 812 })
    await page.waitForFunction(() => window.campusQA.stats().view.aspect < 1)
    const card = await page.locator('#playerCard').boundingBox()
    const tools = await page.locator('#hud .toolbar').boundingBox()
    assert.ok(card.x + card.width < tools.x)
    await shot('portrait')
  } else {
    // Mouse lock routes pointer events to the canvas. Esc must offer the same file picker.
    await page.keyboard.press('Escape')
    await page.waitForSelector('#changeAvatar')
  }
  const [picker] = await Promise.all([
    page.waitForEvent('filechooser'),
    click(touch ? '#playerCard' : '#changeAvatar'),
  ])
  const png = await page.evaluate(() => {
    const c = document.createElement('canvas')
    c.width = 300
    c.height = 80
    const g = c.getContext('2d')
    g.fillStyle = '#ff6700'
    g.fillRect(0, 0, 300, 80)
    g.fillStyle = '#1199aa'
    g.fillRect(110, 0, 80, 80)
    return c.toDataURL().split(',')[1]
  })
  const file = { name: 'test.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') }
  await picker.setFiles(file)
  await page.waitForFunction(() => document.querySelector('#playerPortrait').naturalWidth === 128)
  const uri = await image.getAttribute('src')
  assert.match(uri, /^data:image\/png;base64,/)
  assert.notEqual(uri.split(',')[1], png)
  const pixel = await image.evaluate((img) => {
    const g = document.createElement('canvas').getContext('2d')
    g.drawImage(img, 0, 0)
    return [...g.getImageData(10, 20, 1, 1).data]
  })
  assert.deepEqual(pixel, [17, 153, 170, 255], '宽图应居中裁剪')
  await page.setInputFiles('#avatarFile', { ...file, buffer: Buffer.from('not a PNG') })
  await page.waitForSelector('#msg:has-text("无法打开")')
  assert.equal(await image.getAttribute('src'), uri)
  await page.setInputFiles('#avatarFile', file)
  await page.waitForSelector('#msg:has-text("头像已更换")')
  if (!touch) await click('#continue')
  await shot(touch ? 'portrait-custom' : 'custom')
  if (touch) await click('#camera')
  else await page.keyboard.press('f')
  await page.waitForSelector('#selfName')
  assert.ok(await page.isHidden('#playerCard'))
  assert.equal(await page.textContent('#selfName'), '我（' + name + '）')
  const label = await page.locator('#selfName').boundingBox()
  const { width, height } = page.viewportSize()
  assert.ok(Math.abs(label.x + label.width / 2 - width / 2) < 2)
  assert.ok(label.y > 0 && label.y + label.height < height / 2)
  await page.waitForTimeout(600)
  await shot(touch ? 'portrait-third' : 'third')
  assert.equal(await start(), name)
  assert.equal(await image.getAttribute('src'), uri)
  if (touch) await click('#pause')
  else await page.keyboard.press('Escape')
  await click('#clearAvatar')
  assert.ok(await image.isHidden())
  await click('#pauseAlbum')
  await click('[data-scene="2"]')
  await page.waitForFunction(() => window.campusQA.stats().memory?.ready)
  assert.ok(await where.isVisible())
  const exit = await page.locator('#toAlbum').boundingBox()
  const card = await page.locator('#playerCard').boundingBox()
  assert.ok(card.y > exit.y + exit.height || card.x > exit.x + exit.width)
  await shot(touch ? 'portrait-memory' : 'memory')
  await page.close()
}
try {
  await check(false)
  await check(true)
  assert.deepEqual(errors, [])
  console.log('桌面与手机模拟：头像选择、裁剪、保存、重置、坏图保护及两种视角与回忆身份显示通过')
} finally {
  await browser.close()
}
