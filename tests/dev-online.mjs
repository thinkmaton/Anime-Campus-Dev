// Exercise the same disposable launcher and sign-in UI as local developers.
// Keep Playwright call logs, screenshots and generated credentials out of the report.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { serverVersion } from '../server/api.mjs'
import { startOnlineDev } from '../tools/dev-online.mjs'

let run, browser
let stage = '启动本机联机环境'
let unexpected = false
let pageError = false

async function login({ handle, password, admin }) {
  const page = await browser.newPage({ viewport: { width: 1120, height: 680 }, serviceWorkers: 'block' })
  page.setDefaultTimeout(20000)
  page.on('pageerror', () => (pageError = true))
  const origin = new URL(run.url).origin
  const calls = new Set()
  // No request replay or mock API. Only the local Vite server may serve the
  // game and only this run's API may receive authentication and player data.
  await page.context().route('**/*', (route) => {
    const request = route.request()
    const url = new URL(request.url())
    if (url.origin === run.endpoint) return route.continue()
    if (
      url.origin === origin &&
      request.method() === 'GET' &&
      !/^\/(health|pending|tracks|beta|login|presence)(\/|$)/.test(url.pathname)
    )
      return route.continue()
    unexpected = true
    return route.abort()
  })
  await page.context().routeWebSocket('**/*', (socket) => {
    if (new URL(socket.url()).origin === origin.replace('http:', 'ws:')) {
      socket.connectToServer()
      return
    }
    unexpected = true
    return socket.close()
  })
  page.on('response', (response) => {
    const url = new URL(response.url())
    if (url.origin === run.endpoint && response.status() === 200)
      calls.add(response.request().method() + ' ' + url.pathname)
  })
  await page.goto(run.url + '?qa=1')
  await page.click('#betaEdition:enabled')
  await page.fill('#betaCode', run.code)
  await page.click('#verifyBeta')
  await page
    .locator('#modes')
    .getByRole('button', { name: admin ? '管理员' : '校友登录', exact: true })
    .click()
  await page.fill('#credentials [name=handle]', handle)
  await page.fill('#credentials [name=password]', password)
  await page.click('#credentials button')
  await page.waitForSelector('#identity')
  assert((await page.innerText('#identity')).split('（')[0] === handle)
  assert(calls.has('POST /beta') && calls.has('POST /login'))
  if (admin) {
    await page.getByRole('button', { name: '审核音频', exact: true }).click()
    await page.waitForSelector('#reviewTabs')
    await page.waitForSelector('#tracks:has-text("暂无音频")')
    assert(calls.has('GET /pending'))
  } else {
    assert.equal(await page.getByRole('button', { name: '审核音频', exact: true }).count(), 0)
    await page.click('#dismiss')
    await page.click('#play')
    await page.waitForFunction(() => window.campusQA.stats().multiplayer.status === 'online')
    assert(calls.has('POST /presence'))
  }
  return page
}

try {
  run = await startOnlineDev({ port: 5195 })
  const { url, endpoint, code, accounts } = run
  assert(url === 'http://127.0.0.1:5195/')
  assert(/^http:\/\/127\.0\.0\.1:\d+$/.test(endpoint))
  assert(!['5195', '8787'].includes(new URL(endpoint).port))
  assert(code && accounts.length === 3 && new Set(accounts.map((a) => a.handle)).size === 3)
  assert(accounts.every((account, i) => account.admin === (i === 2) && account.password))

  stage = '核对健康检查与版本'
  const res = await fetch(endpoint + '/health', { redirect: 'error', signal: AbortSignal.timeout(5000) })
  assert.equal(res.status, 200)
  const health = await res.json()
  assert(health.ok === true && health.version === serverVersion && /^[\da-f]{64}$/.test(health.version))
  assert(Object.keys(health).sort().join(',') === 'ok,version')
  const privateValues = [code, ...accounts.flatMap(({ handle, password }) => [handle, password])]
  assert(!privateValues.some((value) => health.version.includes(value)))

  stage = '两名校友分别登录'
  browser = await chromium.launch(
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }
  )
  const players = [await login(accounts[0]), await login(accounts[1])]
  stage = '两端同场互见'
  for (const [i, page] of players.entries()) {
    await page.waitForFunction(() => {
      const m = window.campusQA.stats().multiplayer
      return m.room === 'campus' && m.count === 2 && m.peers.length === 1 && m.peers[0].visible
    })
    const { self, peers } = await page.evaluate(() => window.campusQA.stats().multiplayer)
    assert(self === accounts[i].handle && peers[0].name === accounts[1 - i].handle)
    assert(await page.isVisible('#nearestPlayer'))
  }
  await Promise.all(players.map((page) => page.close()))
  stage = '管理员登录与查看待审核列表'
  await login(accounts[2])
  stage = '检查浏览器错误和请求目标'
  assert(!unexpected && !pageError)
} catch {
  // A failed fill() can include the literal value in Playwright's error.
  throw Error('本机联机测试失败，' + (unexpected ? '检测到非预期网络请求' : stage))
} finally {
  try {
    await browser?.close()
  } finally {
    await run?.close()
  }
}
console.log('本机联机环境、独立接口、两名校友同场互见及管理员审核入口通过')
