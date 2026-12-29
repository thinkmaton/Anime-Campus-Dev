import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Player } from '../src/player/physics.ts'
import { solids } from '../src/memories/walk.ts'
import { squarePlan, tiers } from '../src/memories/squarePlan.ts'
import { place } from '../src/memories/placement.ts'

const read = (file) => JSON.parse(readFileSync(file))
const campus = read('data/buildings.json')
const config = read('data/zhesheng.json')
const site = place(config, campus)
const canteen = campus.find((b) => b.id === config.building)
const floor = read('public/assets/models/canteen.json')
const absolute = (b) => ({ ...b, x: b.x + canteen.position[0], z: b.z + canteen.position[2] })
const boxes = [...solids(squarePlan([])).map(site.obstacle), ...floor.boxes.map(absolute)]
function visitor(x, z) {
  const p = new Player(boxes, floor.ramps.map(absolute), read('data/campus_layout.json').bounds, 0.2)
  p.teleport(x, z)
  return p
}
function walk(player, x, z, frames = 24, jump = false) {
  for (let i = 0; i < frames; i++) player.step(0.079, x, z, jump && i === 0)
  for (let i = 0; i < 8; i++) player.step(0.06, 0, 0, false)
  assert.ok(player.grounded)
}
test('哲生广场与主校园第一餐厅同轴，通过真实门廊和台阶往返', () => {
  assert.equal(site.x, canteen.position[0])
  assert.ok(site.z > canteen.position[2] + canteen.width / 2)
  const p = visitor(-117, -181)
  walk(p, 0, -6.1, 34)
  assert.ok(p.z < -195 && Math.abs(p.y - 0.48) < 0.001)
  walk(p, 0, 6.1, 39)
  assert.ok(p.z > -181 && p.y === 0)
})
test('石柱、花坛、树池和长椅阻挡玩家；南北主路留有通行口', () => {
  const p = visitor(-102, -182.5)
  walk(p, 0, -7)
  assert.ok(p.z > -187 && p.z < -185)
  p.teleport(-107, -181)
  walk(p, 0, -7)
  assert.ok(p.z > -186)
  p.teleport(-106, -164.5)
  walk(p, 0, 6)
  assert.ok(p.z < -157.5)
  p.teleport(-117, -169.5)
  walk(p, 0, 7, 44)
  assert.ok(p.z > -148)
})
test('从广场外走上舞台、从侧面走下，大屏背后仍为校园', () => {
  const p = visitor(-130, -167.5)
  walk(p, -6, 0)
  assert.ok(p.x < -134 && p.x > -135)
  assert.ok(Math.abs(p.y - tiers.at(-1).y - 0.11 - site.y) < 0.001)
  walk(p, -6, 0, 16, true)
  assert.ok(p.x > -135)
  walk(p, 0, -6, 17)
  assert.equal(p.y, 0)
})
test('迎着第一餐厅斜坡奔跑起跳后能落回平台，墙面不能穿过', () => {
  for (const frame of [6, 8, 10]) {
    const p = visitor(-120, -186)
    for (let i = 0; i < 32; i++) p.step(0.06, 0, -7, i === frame)
    assert.ok(p.grounded && Math.abs(p.y - 0.48) < 0.001 && p.z > -194)
  }
})
