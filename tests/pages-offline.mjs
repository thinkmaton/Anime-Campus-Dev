// node tests/pages-offline.mjs [dist] [another-build]
// Exercise the official origin entirely offline, including builds with an API override.
import assert from 'node:assert/strict'
import { realpathSync, statSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { chromium } from 'playwright-core'

const site = new URL('https://thinkmaton.github.io/Anime-Campus/')
const builds = process.argv.slice(2)
const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
  args: ['--host-resolver-rules=MAP * ~NOTFOUND'],
})

async function check(root, mobile) {
  const context = await browser.newContext({
    viewport: mobile ? { width: 844, height: 390 } : { width: 1200, height: 720 },
    isMobile: mobile,
    hasTouch: mobile,
    serviceWorkers: 'block',
    offline: true,
  })
  let blocked = 0
  await context.route('**/*', (route) => {
    const request = route.request()
    const { origin, pathname } = new URL(request.url())
    if (request.method() === 'GET' && origin === site.origin && pathname.startsWith(site.pathname)) {
      const file = resolve(root, pathname.slice(site.pathname.length) || 'index.html')
      if (
        file.startsWith(root + sep) &&
        statSync(file, { throwIfNoEntry: false })?.isFile() &&
        realpathSync(file).startsWith(root + sep)
      )
        return route.fulfill({ path: file })
    }
    blocked++
    return route.abort()
  })
  await context.routeWebSocket('**/*', (socket) => {
    blocked++
    return socket.close()
  })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  const click = (selector) => (mobile ? page.tap(selector) : page.click(selector))
  await page.goto(site.href + '?qa=1')
  await page.waitForSelector('#betaEdition:enabled')
  assert.equal(await page.innerText('#betaGuide'), '联机暂未开放')
  for (let attempt = 0; attempt < 2; attempt++) {
    await click('#betaEdition')
    await page.waitForSelector('#betaPrompt')
    assert.match(await page.innerText('#betaPrompt'), /联机功能正在准备中，暂未开放，敬请期待。/)
    assert.equal(await page.locator('#betaPrompt input, #verifyBeta').count(), 0)
    if (attempt) await click('#insteadSolo')
    else if (mobile) await click('#backEditions')
    else await page.keyboard.press('Escape')
    await page.waitForSelector('#betaPrompt', { state: 'hidden' })
  }
  await click('#play')
  await page.waitForFunction(() => window.campusQA.stats().mode === 'play')
  const start = await page.evaluate(() => window.campusQA.stats().z)
  if (mobile) {
    await page.waitForSelector('#pad')
    const pad = await page.locator('#pad').boundingBox()
    const cdp = await context.newCDPSession(page)
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: pad.x + pad.width / 2, y: pad.y + pad.height / 5 }],
    })
    await page.waitForFunction((z) => window.campusQA.stats().z < z - 1, start)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  } else {
    await page.keyboard.down('w')
    await page.waitForFunction((z) => window.campusQA.stats().z < z - 1, start)
    await page.keyboard.up('w')
  }
  const state = await page.evaluate(() => window.campusQA.stats())
  assert.equal(state.edition, 'solo')
  assert.equal(state.multiplayer.status, 'offline')
  assert(await page.isHidden('#presenceStatus'))
  await page.goto('about:blank')
  await context.close()
  assert.equal(blocked, 0, '出现本机构建以外的请求')
  assert.deepEqual(errors, [])
}

try {
  for (const build of builds.length ? builds : ['dist'])
    for (const mobile of [false, true]) await check(realpathSync(build), mobile)
  console.log('正式页本地模拟通过，桌面与触屏均可关闭、重开提示和单机漫游，外部请求为零')
} finally {
  await browser.close()
}
