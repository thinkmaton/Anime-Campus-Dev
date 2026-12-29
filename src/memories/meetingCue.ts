import { viewport } from '../controls/viewport'
import { Vector3, type PerspectiveCamera } from 'three'
import { classSite } from './campus'
import meeting from '../../data/meeting.json'
import { prefs } from '../ui/view'
import { meetingVoice, type DialogueBus } from './meetingVoice'
import './meeting.css'

// Anchor the balloon just above the teacher. If the visitor turns away,
// dock the same line below the picture instead of pointing at a pupil.
export function meetingCue(
  box: HTMLElement,
  camera: PerspectiveCamera,
  bus: DialogueBus,
  toggleMute: () => void
) {
  const speech = meetingVoice(bus)
  const card = document.createElement('div')
  card.id = 'meetingCue'
  card.hidden = true
  card.innerHTML =
    '<div class="speaker"><i aria-hidden="true"><b></b><b></b><b></b></i><strong></strong></div><div class="phrase" role="status"></div>'
  card.querySelector('strong')!.textContent = meeting.speaker
  const replay = document.createElement('button')
  replay.id = 'replayVoice'
  replay.title = '重播本句'
  replay.setAttribute('aria-label', replay.title)
  replay.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" aria-hidden="true"><path d="M4 10a8 8 0 1 1 1.5 7M4 4v6h6"/><path fill="currentColor" stroke="none" d="M10 8l6 4-6 4Z"/></svg>'
  replay.onclick = () => {
    if (prefs.muted) {
      toggleMute()
      if (!speech.duration) return
    }
    speech.replay()
  }
  card.querySelector('.speaker')!.appendChild(replay)
  const text = card.querySelector('.phrase')!
  const retry = document.createElement('button')
  retry.id = 'retryVoice'
  retry.className = 'glass'
  retry.hidden = true
  retry.onclick = () => speech.retry()
  box.append(card, retry)
  const { x, z, yaw } = meeting.lectern
  const p = classSite.world(x + Math.sin(yaw) * 0.092, z + Math.cos(yaw) * 0.092, 1.426)
  const mouth = new Vector3(p.x, p.y, p.z),
    anchor = new Vector3()
  let line = -1,
    lastWidth = 0,
    lastHeight = 0,
    width = 0,
    height = 0
  function tick() {
    camera.updateMatrixWorld()
    anchor.copy(mouth).applyMatrix4(camera.matrixWorldInverse)
    speech.tick(anchor)
    if (retry.hidden === speech.needsRetry) retry.hidden = !speech.needsRetry
    if (!retry.hidden) {
      const label = speech.missingVoice ? '请启用中文语音后点此重试' : '轻触播放班会语音'
      if (retry.textContent !== label) retry.textContent = label
    }
    if (replay.hidden !== speech.unsupported) replay.hidden = speech.unsupported
    card.hidden = false
    if (line !== speech.index || lastWidth !== viewport.width || lastHeight !== viewport.height) {
      line = speech.index
      text.textContent = meeting.phrases[line]
      lastWidth = viewport.width
      lastHeight = viewport.height
      width = card.offsetWidth
      height = card.offsetHeight
    }
    card.classList.toggle('talking', speech.amplitude > 0.04)
    anchor.y += 0.258
    anchor.applyMatrix4(camera.projectionMatrix)
    const center = viewport.width * 0.5 * (anchor.x + 1)
    const left = Math.min(
      viewport.width - width - 12,
      Math.max(12, center - (viewport.width > 750 ? width * 0.17 : width * 0.5))
    )
    const top = viewport.height * 0.5 * (1 - anchor.y) - height - 13
    const dock =
      anchor.z > 1 ||
      anchor.z < 0 ||
      center < 35 ||
      center > viewport.width - 35 ||
      top < Math.min(102, viewport.height * 0.2) ||
      top > viewport.height * 0.62
    card.classList.toggle('docked', dock)
    if (dock) {
      card.style.transform = 'translateX(-50%)'
      return
    }
    card.style.transform = 'translate3d(' + Math.round(left) + 'px,' + Math.round(top) + 'px,0)'
    card.style.setProperty('--tail', Math.round(center - left) + 'px')
  }
  return { speech, tick }
}
