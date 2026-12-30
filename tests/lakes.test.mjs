import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { planLakes } from '../src/world/lakesPlan.ts'
import { Player } from '../src/player/physics.ts'

const data = (name) => JSON.parse(readFileSync(new URL('../data/' + name + '.json', import.meta.url)))
const layout = data('campus_layout'),
  cfg = data('waterfront'),
  roads = data('roads')
const { main, cross, square, arch, boxes, yixian, pavilion } = planLakes(layout.lakes, roads, cfg)
const user = () => new Player(boxes, [], layout.bounds)

function walk(p, axis, target, hz = 30) {
  const sign = Math.sign(target - p[axis])
  for (let i = 0; i < hz * 30 && sign * (target - p[axis]) > 0.12; i++)
    p.step(1 / hz, axis === 'x' ? sign * 5 : 0, axis === 'z' ? sign * 5 : 0, false)
  assert.ok(Math.abs(p[axis] - target) < 0.23, axis + ' stopped at ' + p[axis] + ' on path to ' + target)
}

test('兰溪湖十字桥和中央平台按图相连，四端与对岸相通', () => {
  assert.equal(main.x, square.x)
  assert.equal(cross.z, square.z)
  assert.ok(square.w > main.w && square.d > cross.d)
  const p = user()
  for (const side of [-1, 1])
    for (const end of [-1, 1]) {
      p.teleport(main.x, main.z + side * (main.d / 2 + 1))
      walk(p, 'z', square.z)
      walk(p, 'x', square.x + end * (square.w / 2 - 1))
      walk(p, 'z', square.z + side * (square.d / 2 - 1))
      assert.ok(Math.abs(p.y - cfg.deckY) < 0.001)
      walk(p, 'z', square.z)
      walk(p, 'x', cross.x + end * (cross.w / 2 + 1))
      walk(p, 'x', cross.x - end * (cross.w / 2 + 1))
      walk(p, 'x', main.x)
      walk(p, 'z', main.z - side * (main.d / 2 + 1))
    }
})
test('状元桥护栏及逸仙湖岸防止奔跑、跳跃和低帧率越界', () => {
  for (const side of [-1, 1]) {
    const p = user()
    p.teleport(main.x, main.z - 11)
    for (let i = 0; i < 20; i++) p.step(0.19, side * 7.1, 0, i % 4 === 0)
    assert.ok(Math.abs(p.x - main.x) < main.w / 2 - 0.3)
    p.teleport(arch.x - arch.w / 2 - 1, arch.z + 7)
    for (let i = 0; i < 10; i++) p.step(0.2, 7, 0, i % 4 === 0)
    assert.ok(p.x < arch.x - arch.w / 2)
  }
})
test('白拱桥可双向上下，桥拱顶与两岸有高差', () => {
  for (const side of [-1, 1]) {
    const p = user()
    p.teleport(arch.x + side * (arch.w / 2 + 1), arch.z)
    walk(p, 'x', arch.x)
    assert.ok(Math.abs(p.y - cfg.deckY - cfg.yixian.rise) < 0.05)
    walk(p, 'x', arch.x - side * (arch.w / 2 + 1))
    assert.equal(p.y, 0)
  }
})

test('沿逸仙湖西岸从拱桥走到水榭，往返平台和连桥均有支撑', () => {
  const { link, court } = pavilion
  const bank = yixian.x - yixian.w / 2 - 2
  const p = user()
  p.teleport(bank, arch.z)
  walk(p, 'z', link.z)
  walk(p, 'x', court.x)
  assert.ok(p.grounded && Math.abs(p.y - court.top) < 0.001)
  walk(p, 'z', court.z + 1)
  walk(p, 'z', court.z)
  walk(p, 'x', link.x)
  assert.ok(p.grounded && Math.abs(p.y - link.top) < 0.001)
  walk(p, 'x', bank)
  assert.equal(p.y, 0)
})

test('水榭的石栏、圆柱及连桥两侧的水面不能穿过', () => {
  const { link, court, columns } = pavilion
  const p = user()
  for (const side of [-1, 1]) {
    p.teleport(link.x, link.z)
    for (let i = 0; i < 10; i++) p.step(0.18, 0, side * 7.1, i % 4 === 0)
    assert.ok(Math.abs(p.z - link.z) < link.d / 2 - p.radius)
    p.teleport(link.x - link.w / 2 - 1, link.z + side * 2.3)
    for (let i = 0; i < 8; i++) p.step(0.15, 7.1, 0, i % 4 === 0)
    assert.ok(p.x < link.x - link.w / 2)
  }
  for (const column of columns) {
    p.teleport(column.x, court.z)
    for (let i = 0; i < 30; i++) p.step(1 / 30, 0, 5 * Math.sign(column.z - court.z), false)
    assert.ok(Math.abs(Math.abs(p.z - column.z) - column.d / 2 - p.radius) < 0.01)
  }
})
