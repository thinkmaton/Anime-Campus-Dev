import assert from 'node:assert/strict'
import { createHash, randomBytes } from 'node:crypto'

// Each suite gets an isolated in-memory service and its own short-lived code.
// Exercise the actual permission screen on every load, including reloads.
export function betaFixture() {
  const code = randomBytes(24).toString('base64url')
  const hash = createHash('sha256').update(code).digest('hex')
  async function verify(page, phone = false) {
    const click = (selector) => (phone ? page.tap(selector) : page.click(selector))
    await page.waitForSelector('#betaEdition:enabled')
    await click('#betaEdition')
    await page.waitForSelector('#betaCode:enabled')
    assert.equal((await page.inputValue('#betaCode')).length, 0)
    await page.fill('#betaCode', code)
    const [response] = await Promise.all([
      page.waitForResponse((r) => r.request().method() === 'POST' && new URL(r.url()).pathname === '/beta'),
      click('#verifyBeta'),
    ])
    assert.equal(response.status(), 200)
    await page.waitForSelector('#modes')
    assert.equal((await page.inputValue('#betaCode')).length, 0)
  }

  async function enterGuest(page, phone = false) {
    await verify(page, phone)
    if (phone) await page.tap('#guest')
    else await page.click('#guest')
    await page.waitForFunction(() => window.campusQA.stats().edition === 'beta')
  }
  return { hash, verify, enterGuest }
}
