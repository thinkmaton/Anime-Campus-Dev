import { Vector3, type PerspectiveCamera } from 'three'
import { viewport } from '../controls/viewport'
import { account, playerGender } from '../online/client'
import { betaToken } from '../online/access'
import { $ } from './view'
import './playerIdentity.css'

function localNumber() {
  const number = String(Math.floor(1000 + Math.random() * 9000))
  try {
    const saved = localStorage.getItem('campus-player-number')
    if (saved && /^\d{4}$/.test(saved)) return saved
    localStorage.setItem('campus-player-number', number)
  } catch {
    // Keep this tab's number when browser storage is unavailable.
  }
  return number
}

// Never send the original, file name, or image metadata to the account service.
async function thumbnail(file: File) {
  const image = await createImageBitmap(file)
  try {
    const side = Math.min(image.width, image.height)
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 128
    const g = canvas.getContext('2d')!
    g.imageSmoothingQuality = 'high'
    g.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, 128, 128)
    return canvas.toDataURL('image/png')
  } finally {
    image.close()
  }
}

export function playerIdentity(camera: PerspectiveCamera, notify: (message: string) => void) {
  const card = $('playerCard')
  const id = $('playerId')
  const label = $('selfName')
  const photo = $('playerPortrait') as HTMLImageElement
  const picker = $('avatarFile') as HTMLInputElement
  const head = new Vector3()
  const number = localNumber()
  let owner = ''
  let guestMode: boolean | undefined
  let profile: typeof account
  let fallback = ''
  let revision = 0

  function show(data: string) {
    photo.hidden = !data
    if (data) photo.src = data
    else photo.removeAttribute('src')
  }
  function save(data: string) {
    show(data)
    try {
      if (data) localStorage.setItem(owner, data)
      else localStorage.removeItem(owner)
      notify(data ? '头像已更换，仅保存在当前浏览器' : '已恢复默认头像')
    } catch {
      notify('浏览器无法保存，此次更改仅在本次游玩生效')
    }
  }
  $('ui').addEventListener('click', (e) => {
    const target = e.target as Element
    if (target.closest('[data-avatar]')) picker.click()
    if (target.closest('#clearAvatar')) {
      revision++
      save('')
    }
  })
  picker.onchange = async () => {
    const file = picker.files?.[0]
    picker.value = ''
    if (!file) return
    const current = ++revision
    if (!picker.accept.split(',').includes(file.type) || !file.size || file.size > 5 * 1024 * 1024)
      return notify('请选择 5 MB 以内的 PNG、JPEG 或 WebP 图片')
    const data = await thumbnail(file).catch(() => '')
    if (current !== revision) return
    if (data) save(data)
    else notify('无法打开这张图片，请重新选择')
  }

  function update(self: string, position?: Vector3, seated = false) {
    // Account bylines append private class details in full-width parentheses.
    // Presence already supplies just the public handle or assigned guest number.
    const guest = !!betaToken && !account
    if (account !== profile || guest !== guestMode) {
      profile = account
      guestMode = guest
      const handle = profile?.display.split('（', 1)[0]
      fallback = handle || (guest ? '游客 ' : '玩家 ') + number
      owner = 'campus-avatar:' + (handle ? 'account:' + handle : guest ? 'guest' : 'solo')
      revision++
      let data = ''
      try {
        data = localStorage.getItem(owner) ?? ''
      } catch {}
      show(data.startsWith('data:image/png;base64,') ? data : '')
    }
    const name = self || fallback
    if (id.textContent !== name) {
      id.textContent = name
      card.setAttribute('aria-label', name + '，更换头像')
      label.textContent = '我（' + name + '）'
    }
    if (card.hidden !== !!position) card.hidden = !!position
    if (!position) {
      if (!label.hidden) label.hidden = true
      return
    }
    head.copy(position)
    head.y += (playerGender() === 'female' ? 1.48 : 1.59) - (seated ? 0.27 : 0)
    camera.updateMatrixWorld()
    // Keep the clearance above the hair even when looking straight down.
    head.applyMatrix4(camera.matrixWorldInverse)
    head.y += 0.2
    head.applyMatrix4(camera.projectionMatrix)
    if (label.hidden) label.hidden = false
    const x = ((1 + head.x) * viewport.width) / 2
    const y = Math.max(38, ((1 - head.y) * viewport.height) / 2)
    label.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`
  }
  return { update }
}
