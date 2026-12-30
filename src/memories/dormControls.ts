import { Vector3, type PerspectiveCamera } from 'three'
import { blocked, type Player } from '../player/physics'
import type { Door } from '../world/buildings'
import { $ } from '../ui/view'
import { dormSite, type activities } from './campus'
import type { DormAction } from './dorm'
import dorm from '../../data/dorm.json'
import './dormControls.css'

export function dormControls(
  container: HTMLElement,
  camera: PerspectiveCamera,
  player: Player,
  events: ReturnType<typeof activities>,
  door: Door,
  stereo: () => void,
  notify: (s: string) => void
) {
  const room = events.dormRoom()!
  const entrance: DormAction = {
    id: 'entrance',
    x: 0,
    y: 1.21,
    z: 3.34,
    reach: 2.1,
    label: () => (door.open ? '关寝室门' : '开寝室门'),
    use(p) {
      if (p.z > 1.95 && p.x > -0.92 && p.x < 0.9) return '请退后一步再开关门'
      door.toggle()
    },
  }
  const sound: DormAction = {
    id: 'stereo',
    ...dorm.speaker,
    z: dorm.speaker.z + 0.19,
    reach: 1.9,
    label: () => '打开音响',
    use: stereo,
  }
  const points = [...(room.interactions ?? []), entrance, sound]
  const visible = new Set<DormAction>()
  let chosen: DormAction | undefined
  const aim = new Vector3()
  const eye = new Vector3()
  function activate(action = chosen) {
    if (!action || !visible.has(action)) return
    const feedback = action.use(dormSite.local(player))
    if (feedback) notify(feedback)
    update()
  }
  const pins = points.map((action) => {
    const pin = document.createElement('button')
    pin.type = 'button'
    pin.hidden = true
    if (action === sound) pin.id = 'stereoTarget'
    else pin.className = 'fixturePin'
    pin.dataset.fixture = action.id
    pin.onclick = () => activate(action)
    container.append(pin)
    return pin
  })
  const actionButton = document.createElement('button')
  actionButton.className = 'glass'
  actionButton.id = 'useFixture'
  container.append(actionButton)
  actionButton.onclick = () => activate()
  const hint = $('stereoHint') as HTMLButtonElement
  hint.onclick = () => activate(sound)
  function update() {
    camera.updateMatrixWorld()
    dormSite.local(camera.position, eye)
    let best = Infinity
    chosen = undefined
    visible.clear()
    entrance.x = door.open ? -0.59 : 0.46
    entrance.z = door.open ? 2.36 : 3.34
    for (let i = 0; i < points.length; i++) {
      const a = points[i],
        pin = pins[i]
      const d = Math.hypot(eye.x - a.x, eye.z - a.z)
      pin.hidden = true
      if (d > a.reach) continue
      if (a === sound) {
        if (eye.z <= dorm.speaker.z) continue
      } else if (blocked(room.walk.boxes, eye, a, 0.105)) continue
      const p = dormSite.world(a.x, a.z, a.y)
      aim.set(p.x, p.y, p.z).project(camera)
      const onScreen = aim.z >= 0 && aim.z <= 1 && Math.abs(aim.x) < 0.99 && Math.abs(aim.y) < 0.99
      // A nearby radio remains accessible via E even when looking over the desk.
      if (!onScreen && a !== sound) continue
      visible.add(a)
      const direction = camera.rotation.y - dormSite.angle
      // At the edge of the desk the radio drops below the view. Prefer it
      // while facing straight ahead, but allow aiming up at the curtain.
      const overDesk =
        a === sound &&
        camera.rotation.x < 0.06 &&
        Math.sin(direction) * (eye.x - a.x) + Math.cos(direction) * (eye.z - a.z) > d * 0.93
      const score = overDesk ? 0.26 : onScreen ? Math.hypot(aim.x * camera.aspect, aim.y) + 0.08 * d : 3
      if (score < best) {
        chosen = a
        best = score
      }
      if (!onScreen) continue
      const label = a.label()
      pin.setAttribute('aria-label', a === sound ? '音响' : label)
      pin.title = label
      pin.style.left = (aim.x + 1) * 50 + '%'
      pin.style.top = (1 - aim.y) * 50 + '%'
      if (a === sound) {
        const scale = 50 / (Math.tan((camera.fov * Math.PI) / 360) * Math.hypot(d, eye.y - a.y))
        pin.style.width = Math.min(43, scale / camera.aspect) + '%'
        pin.style.height = Math.min(30, scale * 0.48) + '%'
      }
      pin.hidden = false
    }
    for (let i = 0; i < points.length; i++) pins[i].classList.toggle('focused', chosen === points[i])
    actionButton.hidden = !chosen || chosen === sound
    if (chosen && chosen !== sound) {
      const label = chosen.label() + ' · E'
      if (actionButton.textContent !== label) actionButton.textContent = label
    }
    hint.hidden = eye.z < -3.4 || (!!chosen && chosen !== sound)
    hint.disabled = chosen !== sound
    const label = chosen === sound ? '♫　打开音响 · E' : '走近窗边的音响'
    if (hint.textContent !== label) hint.textContent = label
  }
  return {
    update,
    activate,
    stats: () => ({
      target: chosen?.id,
      available: [...visible].map((a) => a.id),
      labels: Object.fromEntries(points.map((a) => [a.id, a.label()])),
    }),
  }
}
