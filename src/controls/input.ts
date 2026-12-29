import { viewport } from './viewport'
import { $ } from '../ui/view'

export function controls(canvas: HTMLCanvasElement, enabled: () => boolean, onPress: (code: string) => void) {
  const held = new Set<string>()
  let jumpBuffered = false
  let dx = 0,
    dz = 0,
    run = false,
    angle = 0,
    tilt = 0,
    drag = -1,
    lastX = 0,
    lastY = 0
  const pressed = (name: string) => (held.has(name) ? 1 : 0)
  const move = (x: number, y: number, k: number) => {
    angle -= x * k
    tilt = Math.max(-1.43, Math.min(1.43, tilt - y * k))
  }
  const pad = $('pad'),
    knob = pad.firstElementChild as HTMLElement
  const stick = (event: PointerEvent) => {
    const b = pad.getBoundingClientRect()
    const x = event.clientX - b.x - b.width / 2,
      z = event.clientY - b.y - b.height / 2
    const scale = Math.max(35, Math.hypot(x, z))
    const { turn } = viewport
    dx = (turn ? turn * z : x) / scale
    dz = (turn ? -turn * x : z) / scale
    knob.style.transform = 'translate(' + dx * 34 + 'px,' + dz * 34 + 'px)'
  }
  pad.onpointerdown = (e) => {
    pad.setPointerCapture(e.pointerId)
    stick(e)
  }
  pad.onpointermove = (e) => {
    if (pad.hasPointerCapture(e.pointerId)) stick(e)
  }
  pad.onlostpointercapture = () => {
    dx = dz = 0
    knob.style.transform = ''
  }
  $('run').onclick = () => {
    $('run').classList.toggle('on', (run = !run))
  }
  $('jump').onpointerdown = (e) => {
    jumpBuffered = true
    held.add('Space')
    $('jump').setPointerCapture(e.pointerId)
  }
  $('jump').onlostpointercapture = () => held.delete('Space')
  function lock() {
    if (matchMedia('(pointer:coarse)').matches || !canvas.requestPointerLock) return
    try {
      canvas.requestPointerLock()?.catch(() => {})
    } catch {}
  }
  canvas.onpointerdown = (e) => {
    if (!enabled()) return
    drag = e.pointerId
    lastX = e.clientX
    lastY = e.clientY
    canvas.setPointerCapture(drag)
    if (e.pointerType === 'mouse') lock()
  }
  canvas.onpointermove = (e) => {
    if (e.pointerId !== drag || document.pointerLockElement || !enabled()) return
    const x = e.clientX - lastX,
      y = e.clientY - lastY
    const { turn } = viewport
    move(turn ? turn * y : x, turn ? -turn * x : y, e.pointerType === 'mouse' ? 0.0038 : 0.005)
    lastX = e.clientX
    lastY = e.clientY
  }
  canvas.onlostpointercapture = () => (drag = -1)
  document.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement === canvas && enabled()) move(e.movementX, e.movementY, 0.00225)
  })
  document.addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLInputElement && e.code !== 'Escape') return
    if (enabled() && e.code.startsWith('Arrow')) e.preventDefault()
    if (e.metaKey || e.ctrlKey || e.altKey) return
    if (enabled() && ['Space', 'KeyM', 'KeyF', 'KeyE'].includes(e.code)) e.preventDefault()
    if (e.code === 'Space' && !e.repeat && enabled()) jumpBuffered = true
    held.add(e.code)
    if (!e.repeat) onPress(e.code)
  })
  document.addEventListener('keyup', (e) => held.delete(e.code))
  function clear() {
    held.clear()
    jumpBuffered = false
    dx = dz = 0
    drag = -1
    knob.style.transform = ''
  }
  window.addEventListener('blur', clear)
  return {
    clear,
    turn(dt: number) {
      angle += (pressed('ArrowLeft') - pressed('ArrowRight')) * dt * 1.74
      tilt = Math.max(-1.43, Math.min(1.43, tilt + (pressed('ArrowUp') - pressed('ArrowDown')) * dt * 1.22))
    },
    get running() {
      return run
    },
    setRun(next: boolean) {
      $('run').classList.toggle('on', (run = next))
    },
    lock,
    look(yaw: number, pitch: number) {
      angle = yaw
      tilt = pitch
    },
    get yaw() {
      return angle
    },
    get pitch() {
      return tilt
    },
    get jump() {
      const request = jumpBuffered || held.has('Space')
      jumpBuffered = false
      return request
    },
    motion(v: { x: number; z: number }, pace = 3.6, sprint = 7.1) {
      const x = pressed('KeyD') - pressed('KeyA') + dx,
        z = pressed('KeyS') - pressed('KeyW') + dz
      const speed =
        (run || held.has('ShiftLeft') || held.has('ShiftRight') ? sprint : pace) /
        Math.max(1, Math.hypot(x, z))
      v.x = (x * Math.cos(angle) + z * Math.sin(angle)) * speed
      v.z = (-x * Math.sin(angle) + z * Math.cos(angle)) * speed
    },
  }
}
