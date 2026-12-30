import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Player } from '../src/player/physics.ts'

const bounds = [-40, 40, -40, 40]
const idle = { x: 0, z: 0, yaw: 0 }
const walk = { x: 0, z: -3.6, yaw: 0 }
const sprint = { ...walk, z: -7.1 }

function player(x, z, boxes = [], height = 0) {
  const p = new Player(boxes, [], bounds)
  p.teleport(x, z, height)
  return p
}

function snapshot(p, yaw) {
  return {
    x: p.x,
    y: p.y,
    z: p.z,
    yaw,
    speed: Math.hypot(p.vx, p.vz),
    drive: p.drive,
    pose: p.grounded ? 'stand' : 'jump',
  }
}

// Each client receives an immutable copy of its neighbour every 100 ms.
// Record the signed gap on *every* render frame so a brief pass-through
// cannot be hidden by a later separation or by the next network sample.
function run(a, b, inputA, inputB, ticks, hz = 60) {
  const distance = Math.hypot(a.x - b.x, a.z - b.z)
  const dx = (a.x - b.x) / distance
  const dz = (a.z - b.z) / distance
  let closest = distance
  for (let i = 0; i < ticks; i++) {
    a.setPeers([snapshot(b, inputB.yaw)])
    b.setPeers([snapshot(a, inputA.yaw)])
    for (let j = 0; j < hz / 10; j++) {
      a.step(1 / hz, inputA.x, inputA.z, false, inputA.yaw)
      b.step(1 / hz, inputB.x, inputB.z, false, inputB.yaw)
      closest = Math.min(closest, (a.x - b.x) * dx + (a.z - b.z) * dz)
    }
  }
  return closest
}

function checkGap(a, b, closest) {
  // Allow three centimetres of reconciliation error smaller than the two radii.
  assert.ok(closest >= a.radius + b.radius - 0.03, '最近中心间距 ' + closest.toFixed(3) + ' m')
}

for (const [label, movement, separation] of [
  ['步行', walk, 1.48],
  ['冲刺', sprint, 2.32],
]) {
  test(label + '持续正面对顶，双方不穿透、不偏移且停稳后不抖动', () => {
    const a = player(0, separation / 2)
    const b = player(0, -separation / 2)
    const opposite = { x: 0, z: -movement.z, yaw: Math.PI }
    checkGap(a, b, run(a, b, movement, opposite, 20))
    assert.ok(a.z - b.z < 0.75)
    assert.ok(Math.abs(a.z + b.z) < 0.02 && a.x === 0 && b.x === 0)
    const stopped = [a.z, b.z]
    checkGap(a, b, run(a, b, movement, opposite, 15))
    assert.ok(Math.abs(a.z - stopped[0]) < 0.01 && Math.abs(b.z - stopped[1]) < 0.01)
    assert.ok(a.drive > 0 && b.drive > 0)
  })
}

test('低帧率横移冲刺也能挡住对方，侧向输入不产生前推力', () => {
  const a = player(-1.7, 0)
  const b = player(1.7, 0)
  const closest = run(a, b, { ...idle, x: 7.1 }, { ...idle, x: -7.1 }, 15, 20)
  checkGap(a, b, closest)
  assert.ok(b.x - a.x < 0.75)
  assert.equal(a.drive, 0)
  assert.equal(b.drive, 0)
})

for (const [period, delay, separation] of [
  [6, 4, 3.6],
  [10, 9, 5.71],
]) {
  test(`两端轮询错开 50 毫秒，响应延迟 ${Math.round((delay * 1000) / 60)} 毫秒时仍能挡住正面冲刺`, () => {
    const a = player(0, separation / 2)
    const b = player(0, -separation / 2)
    let lastA = snapshot(a, 0)
    let lastB = snapshot(b, Math.PI)
    a.setPeers([lastB])
    b.setPeers([lastA])
    const replies = new Map()
    // Polls start three frames apart. A slow request holds the next poll until
    // the frame after its response. Each reply includes the last published peer.
    for (let frame = 0; frame < 120; frame++) {
      if (frame % period === 0) {
        lastA = snapshot(a, 0)
        replies.set(frame + delay, { receiver: a, peer: lastB, sent: lastA })
      }
      if (frame % period === 3) {
        lastB = snapshot(b, Math.PI)
        replies.set(frame + delay, { receiver: b, peer: lastA, sent: lastB })
      }
      const response = replies.get(frame)
      if (response) response.receiver.setPeers([response.peer], response.sent.x, response.sent.z)
      a.step(1 / 60, 0, -7.1, false, 0)
      b.step(1 / 60, 0, 7.1, false, Math.PI)
      checkGap(a, b, a.z - b.z)
    }
    assert.ok(a.z - b.z < 0.75)
  })
}

test('向前走能推动站立玩家，松开后停止，后退时不会把对方带走', () => {
  const a = player(0, 1)
  const b = player(0, 0)
  checkGap(a, b, run(a, b, walk, idle, 20))
  assert.ok(a.z < 0 && b.z < -0.7)
  assert.equal(b.drive, 0)
  run(a, b, idle, idle, 7)
  const stopped = [a.z, b.z]
  run(a, b, idle, idle, 10)
  assert.ok(Math.abs(a.z - stopped[0]) < 0.01 && Math.abs(b.z - stopped[1]) < 0.01)
  run(a, b, { ...idle, z: 3.6 }, idle, 10)
  assert.equal(a.drive, 0)
  assert.ok(a.z > stopped[0] + 2 && Math.abs(b.z - stopped[1]) < 0.01)
})

test('推到墙边时不挤进墙体，隔着薄门时不会推动另一侧玩家', () => {
  const wall = [{ x: 0, y: 1, z: 0, w: 4, h: 2, d: 0.04 }]
  const a = player(0, 3, wall)
  const b = player(0, 1, wall)
  checkGap(a, b, run(a, b, sprint, idle, 25))
  assert.ok(Math.abs(b.z - (0.02 + b.radius)) < 0.01)
  a.teleport(0, 0.3)
  b.teleport(0, -0.3)
  run(a, b, sprint, idle, 15)
  assert.ok(Math.abs(a.z - 0.3) < 0.001 && Math.abs(b.z + 0.3) < 0.001)
})

test('被推动时能逐级踏上台阶，隔层的玩家不阻挡也不受力', () => {
  const stairs = Array.from({ length: 6 }, (_, i) => ({
    x: 0,
    z: -0.75 - i * 0.55,
    y: (i + 1) * 0.075,
    w: 3,
    d: 0.55,
    h: (i + 1) * 0.15,
  }))
  const a = player(0, 1, stairs)
  const b = player(0, 0, stairs)
  checkGap(a, b, run(a, b, walk, idle, 20))
  assert.ok(b.y >= 0.3 && a.y >= 0.15 && a.grounded && b.grounded)

  const slab = [{ x: 0, y: 4.1, z: 0, w: 10, h: 0.2, d: 10 }]
  const lower = player(0, 1, slab)
  const upper = player(0, 0, slab, 4.2)
  run(lower, upper, walk, idle, 10)
  assert.ok(lower.z < -2 && upper.z === 0)
  assert.ok(Math.abs(upper.y - 4.2) < 0.001)
})

test('远处玩家不影响原来的行走轨迹，失联或传送会解除接触', () => {
  const a = player(0, 0)
  const remote = player(12, 0)
  const solo = player(0, 0)
  run(a, remote, walk, idle, 10)
  for (let i = 0; i < 60; i++) solo.step(1 / 60, 0, -3.6, false)
  assert.equal(a.z, solo.z)
  a.teleport(0, 0)
  const ahead = snapshot(player(0, -0.62), 0)
  a.setPeers([ahead])
  for (let i = 0; i < 24; i++) a.step(1 / 60, 0, -3.6, false)
  assert.ok(a.z > -0.1)
  for (let i = 0; i < 60; i++) a.step(1 / 60, 0, -3.6, false)
  assert.ok(a.z < -2)
  a.setPeers([ahead])
  a.teleport(0, 0)
  assert.equal(a.drive, 0)
  for (let i = 0; i < 18; i++) a.step(1 / 60, 0, -3.6, false)
  assert.ok(a.z < -0.7)
})
