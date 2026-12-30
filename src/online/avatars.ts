import * as T from 'three'
import { student } from '../player/avatar'
import { canvasMap } from '../engine/assets'
import { viewport } from '../controls/viewport'
import type { Peer } from './presence'

function nameplate(peer: Peer) {
  const text = Array.from(peer.name)
  const name = text.length > 13 ? text.slice(0, 12).join('') + '…' : peer.name
  const font = '600 40px "PingFang SC","Microsoft YaHei",sans-serif'
  const measure = document.createElement('canvas').getContext('2d')!
  measure.font = font
  const width = Math.ceil(measure.measureText(name).width) + 94
  const map = canvasMap(width, 88, (g) => {
    g.fillStyle = '#10364ded'
    g.lineWidth = 3
    g.strokeStyle = '#fffbebcb'
    g.beginPath()
    g.roundRect(3, 3, width - 6, 72, 36)
    g.fill()
    g.stroke()
    g.fillStyle = peer.guest ? '#a9e6e0' : '#ffda65'
    g.beginPath()
    g.arc(32, 39, 10, 0, Math.PI * 2)
    g.fill()
    g.font = font
    g.textBaseline = 'middle'
    g.fillStyle = '#fffdf7'
    g.fillText(name, 57, 41)
  })
  const label = new T.Sprite(
    new T.SpriteMaterial({ map, sizeAttenuation: false, depthWrite: false, fog: false })
  )
  label.center.set(0.5, 0)
  return label
}

function visitor(peer: Peer) {
  const { root, move, dispose } = student(peer.gender)
  const label = nameplate(peer)
  root.add(label)
  root.position.set(peer.x, peer.y, peer.z)
  root.rotation.y = peer.yaw
  const travel = { vx: 0, vz: 0 }
  return { root, move, dispose, label, peer, travel, speed: peer.speed, crouch: 0, sit: 0, remaining: 0 }
}

export function avatars(scene: T.Scene, camera: T.PerspectiveCamera) {
  const players = new Map<string, ReturnType<typeof visitor>>()
  function remove(id: string) {
    const state = players.get(id)!
    players.delete(id)
    state.dispose()
    state.label.material.map?.dispose()
    state.label.material.dispose()
    // Three.js shares the sprite quad. Release it once for the whole group.
    if (!players.size) state.label.geometry.dispose()
  }
  function clear() {
    for (const id of players.keys()) remove(id)
  }
  function sync(peers: Peer[]) {
    if (!peers.length) return clear()
    const live = new Set(peers.map((p) => p.id))
    for (const id of players.keys()) if (!live.has(id)) remove(id)
    for (const peer of peers) {
      const old = players.get(peer.id)
      if (
        !old ||
        old.peer.name !== peer.name ||
        old.peer.guest !== peer.guest ||
        old.peer.gender !== peer.gender
      ) {
        const state = visitor(peer)
        if (old) remove(peer.id)
        players.set(peer.id, state)
        scene.add(state.root)
      } else {
        // Network snapshots carry speed and heading. Infer travel direction
        // from successive positions, retaining it through a stop while braking.
        const dx = peer.x - old.peer.x,
          dz = peer.z - old.peer.z
        const distance2 = dx * dx + dz * dz
        if (distance2 > 1e-6 && distance2 < 16 && peer.pose !== 'sit') {
          old.travel.vx = dx
          old.travel.vz = dz
        }
        // Interpolate through the next 100 ms network tick with a small
        // allowance for jitter. Never extrapolate through a closed door.
        old.peer = peer
        old.remaining = 0.115
      }
    }
  }
  function update(dt: number) {
    if (!players.size) return
    const weight = 1 - Math.exp(-dt * 18)
    const height =
      (2 * Math.tan((camera.fov * Math.PI) / 360) * (viewport.height < 540 ? 26 : 30)) / viewport.height
    for (const state of players.values()) {
      const { root, peer: p, label } = state
      const a = root.position
      // A new guest may briefly share the camera's position before selecting
      // a clear aisle. Don't animate that correction through desks or the lens.
      const snap = !root.visible || (a.x - p.x) ** 2 + (a.y - p.y) ** 2 + (a.z - p.z) ** 2 > 16
      const t = snap || state.remaining <= dt ? 1 : dt / state.remaining
      state.remaining = Math.max(0, state.remaining - dt)
      a.x += (p.x - a.x) * t
      a.y += (p.y - a.y) * t
      a.z += (p.z - a.z) * t
      const turn = p.yaw - root.rotation.y
      root.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * t
      state.speed += (p.speed - state.speed) * weight
      state.crouch += (Number(p.pose === 'crouch') - state.crouch) * weight
      state.sit += (Number(p.pose === 'sit') - state.sit) * weight
      const d2 = (camera.position.x - a.x) ** 2 + (camera.position.z - a.z) ** 2
      root.visible = d2 > 0.48 ** 2 || Math.abs(camera.position.y - a.y) > 2.2
      if (!root.visible) continue
      state.move(state.speed, p.pose !== 'jump', dt, state.crouch, state.sit, undefined, state.travel)
      const distance = camera.position.distanceTo(a)
      label.visible = distance < 28
      if (label.visible) {
        label.position.y = (p.gender === 'female' ? 1.76 : 1.87) - 0.34 * state.crouch - 0.35 * state.sit
        const h = height * (1 - 0.2 * T.MathUtils.smoothstep(distance, 5, 18))
        label.scale.set((h * label.material.map!.image.width) / 88, h, 1)
        label.material.opacity = 1 - T.MathUtils.smoothstep(distance, 20, 28)
      }
    }
  }
  return {
    sync,
    update,
    clear,
    stats: () =>
      Array.from(players.values(), ({ root, peer }) => ({
        id: peer.id,
        name: peer.name,
        gender: peer.gender,
        x: root.position.x,
        y: root.position.y,
        z: root.position.z,
        yaw: root.rotation.y,
        pose: peer.pose,
        visible: root.visible,
      })),
  }
}
