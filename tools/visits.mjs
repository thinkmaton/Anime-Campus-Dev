// Render original in-game previews for the destination picker. Requires a running local dev server.
import { chromium } from 'playwright-core'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
const views = JSON.parse(readFileSync('data/visits.json'))
const dest = 'public/assets/views'
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }
)
const images = []
const failures = []
try {
  const p = await browser.newPage({ viewport: { width: 640, height: 354 } })
  await p.addInitScript(() =>
    localStorage.setItem('summer-v1', JSON.stringify({ multiplayer: false, quality: 2, tested: true }))
  )
  p.on('pageerror', (e) => failures.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') failures.push(m.text())
  })
  p.setDefaultTimeout(12000)
  await p.goto(new URL('?qa=1', process.env.CAMPUS_URL || 'http://127.0.0.1:5173/').href)
  await p.waitForFunction(() => window.campusQA)
  await p.click('#soloEdition')
  await p.addStyleTag({ content: '#ui{display:none!important}' })
  const selected = process.argv.slice(2)
  for (const id of selected) if (!views.some((v) => v.id === id)) throw Error('未知室内落点 ' + id)
  for (const v of views) {
    if (selected.length && !selected.includes(v.id)) continue
    await p.evaluate((v) => window.campusQA.visit(...v), v.view)
    await p.waitForFunction(() => !window.campusQA.stats().pending)
    await p.waitForTimeout(330)
    const data = await p.evaluate(async () => {
      await new Promise((r) => requestAnimationFrame(r))
      const canvas = document.querySelector('#world')
      const output = document.createElement('canvas')
      output.width = 480
      output.height = 266
      output.getContext('2d').drawImage(canvas, 0, 0, 480, 266)
      return output.toDataURL('image/webp', 0.83).split(',')[1]
    })
    const bytes = Buffer.from(data, 'base64')
    if (bytes.length < 2500) throw Error('场景未渲染 ' + v.id)
    console.log(v.id, bytes.length)
    images.push([v.id, bytes])
  }
  if (failures.length) throw Error(failures.join('\n'))
  mkdirSync(dest, { recursive: true })
  for (const [id, bytes] of images) writeFileSync(dest + '/' + id + '.webp', bytes)
} finally {
  await browser.close()
}
