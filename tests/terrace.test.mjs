import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { terrace, grade, groundHeight, terraceCollision } from '../src/world/elevation.ts'
import { Player } from '../src/player/physics.ts'

const read = (name) => JSON.parse(readFileSync(new URL('../data/' + name + '.json', import.meta.url)))
const { bounds, places } = read('campus_layout')
const { boxes, ramps, stairs } = terraceCollision()
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.02, '高度 ' + a + ' 与 ' + b + ' 不匹配')
test('高台六处出入口可双向通行，低帧率奔跑不掉进台阶', () => {
  for (const step of stairs) {
    const { dx, dz, run, startX: x, startZ: z } = step
    const p = new Player(boxes, ramps, bounds)
    p.teleport(x + dx * (run + 1), z + dz * (run + 1))
    for (const dir of [-1, 1]) {
      for (let i = 0; i < 14; i++) p.step(0.09, dx * dir * 6.7, dz * dir * 6.7, false)
      for (let i = 0; i < 4; i++) p.step(0.09, 0, 0, false)
      near(p.y, dir === 1 ? 0 : terrace.height)
      assert(p.grounded)
    }
  }
})
test('高台上的楼体、传送点与地形对齐，纪念物和挡土墙有碰撞', () => {
  for (const b of read('buildings')) near(b.position[1], grade(b.position[0], b.position[2]))
  const p = new Player(boxes, ramps, bounds)
  const spot = places.find((s) => s.id === 'yixian')
  p.teleport(spot.x, spot.z, groundHeight(spot.x, spot.z, ramps))
  near(p.y, terrace.height)
  for (let i = 0; i < 30; i++) p.step(0.05, 0, 7, false)
  assert.ok(p.z < terrace.monumentZ - 1.37)
  p.teleport(20, terrace.maxZ + 3)
  for (let i = 0; i < 30; i++) p.step(0.05, 0, -7, false)
  assert.ok(p.z > terrace.maxZ)
})
test('空中导览的落点均有有效的地图目的地，坐标和高度为有限数值', () => {
  for (const v of read('lookouts')) {
    assert.ok(
      places.some((p) => p.id === v.place),
      v.place
    )
    assert.ok(v.from.concat(v.target).every(Number.isFinite) && v.from[1] > v.target[1])
  }
})
