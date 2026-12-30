import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Player } from '../src/player/physics.ts'
import { solids } from '../src/memories/walk.ts'
import { hedge, mottoWall, squarePlan, tiers } from '../src/memories/squarePlan.ts'
import { place } from '../src/memories/placement.ts'

const read = (file) => JSON.parse(readFileSync(file))
const campus = read('data/buildings.json')
const config = read('data/zhesheng.json')
const site = place(config, campus)
const canteen = campus.find((b) => b.id === config.building)
const senior = campus.find((b) => b.id === 'senior3')
const boxes = solids(squarePlan([])).map(site.obstacle)
const ramps = []
for (const building of [canteen, senior]) {
  const [x, y, z] = building.position
  assert.equal(building.rotation, 0)
  const floor = read('public/assets/models/' + building.id + '.json')
  for (const b of floor.boxes) boxes.push({ ...b, x: b.x + x, y: b.y + y, z: b.z + z })
  for (const r of floor.ramps) ramps.push({ ...r, x: r.x + x, z: r.z + z, from: r.from + y, to: r.to + y })
}
// Positions below are world-axis offsets from the centre of the square.
function visitor(east, south) {
  const p = new Player(boxes, ramps, read('data/campus_layout.json').bounds, 0.2)
  p.teleport(site.x + east, site.z + south)
  return p
}
function reach(p, east, south) {
  const x = site.x + east,
    z = site.z + south
  const steps = Math.ceil(Math.hypot(x - p.x, z - p.z) / (0.079 * 5.5))
  walk(p, (x - p.x) / (steps * 0.079), (z - p.z) / (steps * 0.079), steps)
  assert.ok(Math.hypot(x - p.x, z - p.z) < 0.08, '未抵达 ' + [x, z] + '，当前位置 ' + [p.x, p.z])
}
function walk(player, x, z, frames = 24, jump = false) {
  for (let i = 0; i < frames; i++) player.step(0.079, x, z, jump && i === 0)
  for (let i = 0; i < 8; i++) player.step(0.06, 0, 0, false)
  assert.ok(player.grounded)
}
test('哲生广场与主校园第一餐厅同轴，通过真实门廊和台阶往返', () => {
  assert.equal(site.x, canteen.position[0])
  assert.ok(site.z > canteen.position[2] + canteen.width / 2)
  const p = visitor(0, -9.5)
  walk(p, 0, -6.1, 34)
  assert.ok(p.z < canteen.position[2] + 8 && Math.abs(p.y - 0.48) < 0.001)
  walk(p, 0, 6.1, 39)
  assert.ok(p.z > site.z - 9.5 && p.y === 0)
})
test('石柱、花坛、树池和长椅阻挡玩家，东侧可绕过人群进入第一餐厅前广场', () => {
  for (const [east, start, stop] of [
    [15, -11, -14.71],
    [10, -9.5, -13.49],
    [14.6, 10, 11.84],
    [18.15, 10, 11.84],
  ]) {
    const p = visitor(east, start)
    walk(p, 0, 7 * Math.sign(start))
    assert.ok(Math.abs(p.z - site.z - stop) < 0.01, '障碍边缘位置不符，东偏 ' + east)
  }
  const p = visitor(24.5, 10)
  reach(p, 8, 10)
  reach(p, 8, -10)
  reach(p, 0, -10)
})
test('天下为公墙位于广场与高三理科楼之间，绿篱和墙体前后均不可穿越', () => {
  const center = site.world(mottoWall.x, mottoWall.z)
  assert.equal(center.x, canteen.position[0])
  assert.ok(center.z > site.z && center.z + mottoWall.depth / 2 < senior.position[2] - senior.width / 2)
  const p = visitor(0, 10)
  walk(p, 0, 7)
  assert.ok(Math.abs(p.z - (site.z - hedge.x - hedge.w / 2 - p.radius)) < 0.01)
  // Start atop the planter so the hedge cannot hide a missing wall collider.
  p.teleport(center.x, site.z - hedge.x, site.y + hedge.h)
  walk(p, 0, 7, 16, true)
  assert.ok(Math.abs(p.z - (center.z - mottoWall.depth / 2 - p.radius)) < 0.01)
  const behind = visitor(0, 16.6)
  walk(behind, 0, -7)
  assert.ok(Math.abs(behind.z - (center.z + mottoWall.depth / 2 + behind.radius)) < 0.01)
})
test('校训墙两侧与高三理科楼前的通道相通，旧舞台侧墙已移除', () => {
  const p = visitor(11, 10)
  reach(p, 11, 16.6)
  reach(p, -18, 16.6)
  reach(p, -11, 16.6)
  reach(p, -11, 10)
  reach(p, 11, 10)
})
test('从广场外走上舞台、从侧面走下，大屏背后仍为校园', () => {
  const p = visitor(-13, 4)
  walk(p, -6, 0)
  assert.ok(p.x < site.x - 17 && p.x > site.x - 18)
  assert.ok(Math.abs(p.y - tiers.at(-1).y - 0.11 - site.y) < 0.001)
  walk(p, -6, 0, 16, true)
  assert.ok(p.x > site.x - 18)
  walk(p, 0, -6, 17)
  assert.equal(p.y, 0)
})
test('迎着第一餐厅斜坡奔跑起跳后能落回平台，墙面不能穿过', () => {
  for (const frame of [6, 8, 10]) {
    const p = visitor(-3, -14.5)
    for (let i = 0; i < 32; i++) p.step(0.06, 0, -7, i === frame)
    assert.ok(p.grounded && Math.abs(p.y - 0.48) < 0.001 && p.z > canteen.position[2] + 9)
  }
})
