import { hasService, pagesPaused, verifyCode } from '../online/access'
import { leaveBeta } from '../online/client'
import type { online } from '../online/panel'
import { $, icon } from './view'
import './editions.css'

type Edition = 'solo' | 'beta'
const chevron =
  '<svg class="editionArrow" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
const compass = `<svg aria-hidden="true" viewBox="0 0 64 64" fill="none">
  <circle cx="30" cy="34" r="25" fill="#ffcd55"/><circle cx="30" cy="34" r="20" fill="#fff7d8" stroke="#955d24" stroke-width="1.8"/>
  <path d="M30 15v5m0 28v5M11 34h5m28 0h5" stroke="#af6b30" stroke-width="2"/>
  <path d="m43 20-8 19-18 9 8-19Z" fill="#1c5673"/><path d="m43 20-8 19-10-10Z" fill="#ec7651"/>
  <circle cx="30" cy="34" r="3.2" fill="white"/>
  <path d="m52 0 2 7 7 2-7 2-2 7-2-7-7-2 7-2z" fill="#e89420"/>
</svg>`
const friends = `<svg aria-hidden="true" viewBox="0 0 64 64" fill="none">
  <path d="M29 46c0-8 7-14 15-14s16 6 16 14v4H29z" fill="#efad50"/>
  <circle cx="44" cy="22" r="9.3" fill="#ffca73"/>
  <path d="M3 50c0-10 8-17 19-17 10 0 18 7 18 17v5H3z" fill="#248f93" stroke="#d8f6f3" stroke-width="3"/>
  <circle cx="22" cy="21" r="11" fill="#36a7a0"/>
  <path d="M8 7 4 3m30 5 4-5M53 31l7-2" stroke="#26797c" stroke-width="3" stroke-linecap="round"/>
</svg>`

export function editions(network: ReturnType<typeof online>, notify: (s: string) => void) {
  const picker = $('editionPicker')
  picker.innerHTML = `
    <div class="editionTitle" id="editionTitle">正在准备校园…</div>
    <div class="editionChoices">
      <button id="soloEdition" aria-label="单机版" aria-describedby="soloGuide" disabled>
        ${compass}<span><b>单机版</b><small id="soloGuide">免登录，无联机功能</small></span>${chevron}
      </button>
      <button id="betaEdition" aria-label="内测版" aria-describedby="betaGuide" disabled>
        ${friends}<span><b>内测版</b><small id="betaGuide">${pagesPaused ? '联机暂未开放' : '多人同游，需内测码'}</small></span>${chevron}
      </button>
    </div>`
  const overlay = document.createElement('div')
  overlay.id = 'betaPrompt'
  overlay.hidden = true
  const content = pagesPaused
    ? `<p>联机功能正在准备中，暂未开放，敬请期待。</p>
       <button id="insteadSolo" class="sun" type="button">进入单机版 ${chevron}</button>`
    : `<div class="betaSteps"><b>1　验证内测码</b>${chevron}<span>2　选择登录方式</span></div>
    <p>验证后可用游客或校友身份加入。一起逛校园、重温回忆，校友还可以向宿舍音响投稿。</p>
    <label for="betaCode">内测码</label>
    <input id="betaCode" type="password" maxlength="512" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="请输入内测码，区分大小写" aria-describedby="betaStatus" required>
    <output id="betaStatus" role="status"></output>
    <button id="verifyBeta" class="sun">验证并继续 ${chevron}</button>
    <button id="insteadSolo" type="button">没有内测码？进入单机版</button>`
  overlay.innerHTML = `<form id="betaForm" role="dialog" aria-modal="true" aria-labelledby="betaTitle">
    <header><h2 id="betaTitle">${pagesPaused ? '内测版' : '进入内测版'}</h2><button id="backEditions" type="button" aria-label="返回版本选择">${icon('close')}</button></header>
    ${content}
  </form>`
  $('stage').append(overlay)
  const form = $('betaForm') as HTMLFormElement
  const login = pagesPaused
    ? undefined
    : {
        code: $('betaCode') as HTMLInputElement,
        verify: $('verifyBeta') as HTMLButtonElement,
        status: $('betaStatus'),
      }
  let selected: Edition | undefined
  let attempt: AbortController | undefined
  function hidePrompt() {
    attempt?.abort()
    attempt = undefined
    overlay.hidden = true
    $('ui').inert = false
    if (!login) return
    const { code, verify, status } = login
    form.reset()
    status.textContent = ''
    verify.disabled = code.disabled = false
    code.removeAttribute('aria-invalid')
  }
  function show(next?: Edition) {
    selected = next
    picker.hidden = !!next
    for (const id of ['homeActions', 'changeEdition', 'help', 'account', 'settings']) $(id).hidden = !next
    $('changeEdition').textContent = (next === 'beta' ? '内测版' : '单机版') + ' · 切换版本'
    $('changeEdition').title =
      next === 'beta' ? '切换版本会退出当前登录，重新进入内测版需再次验证' : '返回版本选择'
    if (next !== 'beta') $('account').textContent = '角色设置'
    $('intro').classList.toggle('choosing', !next)
    if (!next) $('soloEdition').focus({ preventScroll: true })
  }
  function solo() {
    hidePrompt()
    show('solo')
  }
  function cancel() {
    hidePrompt()
    $('betaEdition').focus({ preventScroll: true })
  }
  $('soloEdition').onclick = solo
  $('insteadSolo').onclick = solo
  $('changeEdition').onclick = () => {
    leaveBeta()
    show()
  }
  $('betaEdition').onclick = () => {
    overlay.hidden = false
    $('ui').inert = true
    if (!login) return $('insteadSolo').focus()
    const { code, verify, status } = login
    if (!hasService) {
      code.disabled = verify.disabled = true
      status.textContent = '当前游戏地址未连接内测服务，请使用内测地址或选择单机版。'
      $('insteadSolo').focus()
    } else code.focus()
  }
  $('backEditions').onclick = cancel
  overlay.onclick = (e) => {
    if (e.target === overlay) cancel()
  }
  overlay.onkeydown = (e) => {
    e.stopPropagation()
    if (e.code === 'Escape') cancel()
  }
  form.onsubmit = async (event) => {
    event.preventDefault()
    if (!login || !hasService || attempt || overlay.hidden) return
    const { code, verify, status } = login
    const ticket = new AbortController()
    attempt = ticket
    code.disabled = verify.disabled = true
    status.textContent = '正在验证…'
    code.removeAttribute('aria-invalid')
    try {
      await verifyCode(code.value, ticket.signal)
      if (attempt !== ticket) return
      hidePrompt()
      network.chooseIdentity((entered) => {
        if (entered) show('beta')
        else {
          leaveBeta()
          show()
        }
      })
    } catch (error) {
      if (ticket !== attempt) return
      attempt = undefined
      code.disabled = verify.disabled = false
      code.setAttribute('aria-invalid', 'true')
      status.textContent = error instanceof Error ? error.message : '验证失败，请重试'
      code.focus()
      code.select()
    }
  }
  window.addEventListener('campus-beta-expired', () => {
    network.stop()
    show(selected ? 'solo' : undefined)
    notify('内测验证已失效。可继续单机游玩，返回标题页切换版本后可重新验证。')
  })
  return {
    ready() {
      $('editionTitle').textContent = '选择游玩方式'
      for (const id of ['soloEdition', 'betaEdition']) ($(id) as HTMLButtonElement).disabled = false
    },
    get selected() {
      return selected
    },
  }
}
