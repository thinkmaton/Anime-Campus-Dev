import * as T from 'three'
import { canvasMap, rng } from '../engine/assets'
import type { Player } from '../player/physics'
import props from '../../data/props.json'
import { $ } from '../ui/view'

// Match the existing sports mesh: the support is 15 m from centre, and
// the board and rim project 2.20 and 2.59 m back over the playing surface.
const radius = 0.12,
  floor = 0.046 + radius,
  rimY = 3.1,
  gravity = 9.81
type Court = (typeof props.courts)[number]

function leatherMap() {
  return canvasMap(512, 256, (c) => {
    c.fillStyle = '#e97929'
    c.fillRect(0, 0, 512, 256)
    const random = rng(326)
    for (let i = 0; i < 12000; i++) {
      c.fillStyle = i % 2 ? '#66221040' : '#ffe09738'
      c.fillRect(random() * 512, random() * 256, 2, 2)
    }
    c.strokeStyle = '#44282b'
    c.lineWidth = 6
    for (let i = 0; i <= 4; i++) {
      c.beginPath()
      c.moveTo(i * 128, 0)
      c.lineTo(i * 128, 256)
      c.stroke()
    }
    for (const side of [1, -1]) {
      c.beginPath()
      for (let i = 0; i <= 512; i++) c.lineTo(i, 128 + side * (42 - 32 * Math.cos((i * Math.PI) / 128)))
      c.stroke()
    }
  })
}

function offset(c: Court, x: number, z: number) {
  return new T.Vector3(
    c.x + x * Math.cos(c.rotation) + z * Math.sin(c.rotation),
    floor,
    c.z + z * Math.cos(c.rotation) - x * Math.sin(c.rotation)
  )
}
function makeCourt(court: Court, sphere: T.Mesh, patch: T.Mesh) {
  const home = offset(court, 1.5, 8.4)
  const rims = [-1, 1].map((side) => {
    const center = offset(court, 0, side * (15 - 2.59))
    center.y = rimY
    return {
      center,
      normal: new T.Vector3(side * Math.sin(court.rotation), 0, side * Math.cos(court.rotation)),
    }
  })
  const mesh = sphere.clone(),
    shadow = patch.clone()
  mesh.position.copy(home)
  return { court, home, rims, mesh, shadow, v: new T.Vector3(), age: 0, moving: false, scored: false }
}
type Ball = ReturnType<typeof makeCourt>

function reset(ball: Ball) {
  ball.mesh.position.copy(ball.home)
  ball.v.set(0, 0, 0)
  ball.moving = false
  ball.age = 0
}
function outside(c: Court, x: number, z: number) {
  const dx = x - c.x,
    dz = z - c.z
  return (
    Math.abs(dx * Math.cos(c.rotation) - dz * Math.sin(c.rotation)) > 9.5 ||
    Math.abs(dz * Math.cos(c.rotation) + dx * Math.sin(c.rotation)) > 16
  )
}

export function basketball(
  scene: T.Scene,
  cam: T.PerspectiveCamera,
  player: Player,
  notify: (text: string) => void
) {
  const sphere = new T.Mesh(
    new T.SphereGeometry(radius, 28, 20),
    new T.MeshStandardMaterial({ map: leatherMap(), roughness: 0.87 })
  )
  sphere.receiveShadow = true
  const patch = new T.Mesh(
    new T.CircleGeometry(0.15, 18).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0x1c3843, opacity: 0.36, transparent: true, depthWrite: false })
  )
  const balls = props.courts.map((c) => makeCourt(c, sphere, patch))
  for (const b of balls) scene.add(b.mesh, b.shadow)
  const marker = document.createElement('button')
  marker.id = 'basketball'
  marker.className = 'glass'
  marker.hidden = true
  marker.onclick = () => {
    if (!holding && nearby) use()
  }
  $('hud').append(marker)
  let holding: Ball | undefined,
    nearby: Ball | undefined,
    aim: T.Vector3 | undefined,
    score = 0,
    time = 0
  let yaw = 0,
    pitch = 0
  const work = new T.Vector3()
  const hands = { bounce: -1, release: 0 }
  let releasedAt = -1
  let windup: { start: number; from: T.Vector3; yaw: number; pitch: number; rim?: T.Vector3 } | undefined
  function advance(ball: Ball, dt: number) {
    const { v, mesh } = ball,
      p = mesh.position
    ball.age += dt
    if (outside(ball.court, p.x, p.z) || ball.age > 18) {
      reset(ball)
      return
    }
    if (!ball.moving) return
    const h = dt / Math.max(1, Math.ceil(dt * 240))
    for (let left = dt; left > 1e-8; left -= h) {
      const y = p.y
      p.addScaledVector(v, h)
      p.y -= 0.5 * gravity * h * h
      v.y -= gravity * h
      for (const { center, normal } of ball.rims) {
        if (p.distanceToSquared(center) > 2) continue
        work.subVectors(p, center)
        const depth = work.dot(normal)
        if (
          Math.abs(depth - 0.39) < radius + 0.025 &&
          Math.abs(work.x * normal.z - work.z * normal.x) < 0.96 &&
          p.y > 2.93 &&
          p.y < 4.11 &&
          (depth - 0.39) * v.dot(normal) < 0
        ) {
          v.addScaledVector(normal, -1.72 * v.dot(normal))
        }
        const r = Math.hypot(work.x, work.z)
        if (r > 0 && Math.abs(r - 0.23) < radius + 0.019 && Math.abs(work.y) < radius + 0.019) {
          work.x *= 1 - 0.23 / r
          work.z *= 1 - 0.23 / r
          const distance = work.length()
          if (distance < radius + 0.019 && distance > 0) {
            work.divideScalar(distance)
            p.addScaledVector(work, radius + 0.019 - distance)
            if (v.dot(work) < 0) v.addScaledVector(work, -1.59 * v.dot(work))
          }
        }
        if (!ball.scored && y >= rimY && p.y < rimY && r < 0.15) {
          ball.scored = true
          score++
          notify('好球！本次已投进 ' + score + ' 球')
          v.x *= 0.28
          v.z *= 0.28
        }
      }
      if (p.y < floor) {
        p.y = floor
        v.y = -v.y * 0.68
        if (v.y < 0.45) v.y = 0
        const friction = v.y === 0 ? Math.exp(-h * 2.2) : 0.77
        v.x *= friction
        v.z *= friction
        if (v.length() < 0.1) {
          ball.moving = false
          break
        }
      }
    }
    mesh.rotateX((v.z * dt) / radius)
    mesh.rotateZ((-v.x * dt) / radius)
  }
  function use() {
    if (windup) return
    if (!holding) {
      if (!nearby) return
      holding = nearby
      nearby = undefined
      holding.moving = false
      holding.age = 0
      marker.hidden = true
      return
    }
    windup = { start: time, from: holding.mesh.position.clone(), yaw, pitch, rim: aim }
  }
  function shoot(ball: Ball, shot: NonNullable<typeof windup>) {
    const p = ball.mesh.position
    const dx = -Math.sin(shot.yaw),
      dz = -Math.cos(shot.yaw)
    // Gather the ball and raise both hands before releasing the shot.
    const t = T.MathUtils.smoothstep(time - shot.start, 0, 0.22)
    hands.release = t
    work.set(player.x + dx * 0.48, player.y + 1.82, player.z + dz * 0.48)
    p.lerpVectors(shot.from, work, t)
    if (t < 1) return
    const aim = shot.rim
    if (aim) {
      const peak = Math.max(p.y + 0.9, 4.08 + Math.hypot(aim.x - p.x, aim.z - p.z) * 0.17)
      const rise = Math.sqrt((2 * (peak - p.y)) / gravity)
      const flight = rise + Math.sqrt((2 * (peak - rimY)) / gravity)
      ball.v.set((aim.x - p.x) / flight, gravity * rise, (aim.z - p.z) / flight)
    } else {
      const angle = T.MathUtils.clamp(0.55 + shot.pitch * 0.73, 0.08, 1.32)
      ball.v.set(dx * Math.cos(angle), Math.sin(angle), dz * Math.cos(angle)).multiplyScalar(8.8)
    }
    releasedAt = time
    ball.scored = false
    ball.age = 0
    ball.moving = true
    holding = undefined
    windup = undefined
  }
  function update(dt: number, angle: number, tilt: number, playing: boolean, third: boolean) {
    yaw = angle
    pitch = tilt
    time += dt
    hands.release = Math.max(0, 1 - (time - releasedAt) / 0.44)
    hands.bounce = -1
    nearby = undefined
    aim = undefined
    marker.hidden = true
    if (holding && (outside(holding.court, player.x, player.z) || !playing)) {
      reset(holding)
      holding = undefined
      windup = undefined
    }
    const dx = -Math.sin(yaw),
      dz = -Math.cos(yaw)
    let closest = Infinity
    for (const ball of balls) {
      const p = ball.mesh.position
      if (ball === holding && windup) {
        shoot(ball, windup)
      } else if (ball === holding) {
        const f = (time * 1.55) % 1
        hands.bounce = 4 * f * (1 - f)
        const ahead = third ? 0.32 : 0.73,
          side = third ? 0.33 : 0.35
        p.set(
          player.x + dx * ahead - dz * side,
          player.y + floor + hands.bounce * 1.03,
          player.z + dz * ahead + dx * side
        )
        ball.mesh.rotateX(dt * 3.4)
        for (const { center } of ball.rims) {
          const x = center.x - player.x,
            z = center.z - player.z,
            d = Math.hypot(x, z)
          if (
            d > 1.1 &&
            d < 15 &&
            (x * dx + z * dz) / d > 0.978 &&
            Math.abs(tilt - Math.atan2(rimY - player.y - 1.61, d)) < 0.52
          )
            aim = center
        }
      } else if (ball.moving || ball.age > 0) advance(ball, dt)
      const distance = Math.hypot(p.x - player.x, p.z - player.z)
      ball.shadow.position.set(p.x, 0.052, p.z)
      ball.mesh.visible = ball.shadow.visible = distance < 35
      if (
        playing &&
        !holding &&
        distance < closest &&
        distance < 16 &&
        player.y < 1 &&
        p.y < 1.95 &&
        (!ball.moving || ball.age > 0.7)
      ) {
        closest = distance
        nearby = ball
      }
    }
    if (!nearby) return
    const p = nearby.mesh.position
    cam.updateMatrixWorld()
    work.copy(p)
    work.y += 0.28
    work.project(cam)
    if (work.z > 0 && work.z < 1 && Math.abs(work.x) < 0.93 && Math.abs(work.y) < 0.94) {
      marker.hidden = false
      marker.disabled = closest > 2.2
      const label = closest > 2.2 ? '篮球 · ' + Math.round(closest) + ' m' : '捡球'
      if (marker.textContent !== label) marker.textContent = label
      marker.style.left = (work.x + 1) * 50 + '%'
      marker.style.top = (1 - work.y) * 50 + '%'
    }
    if (closest > 2.2) nearby = undefined
  }
  return {
    update,
    hands,
    use,
    get action() {
      if (windup) return ''
      return holding ? (aim ? '投篮 · 已瞄准' : '抛球 · 朝向篮筐可投篮') : nearby ? '捡起篮球' : ''
    },
    stats: () => ({
      holding: !!holding,
      aim: !!aim,
      score,
      balls: balls.map((b) => b.mesh.position.toArray()),
    }),
  }
}
