import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Player } from '../src/player/physics.ts'
import { planLakes } from '../src/world/lakesPlan.ts'
import { layoutShip } from '../src/world/shipPlan.ts'

const data = (file) => JSON.parse(readFileSync(new URL('../data/' + file + '.json', import.meta.url)))
const layout = data('campus_layout'),
  c = data('ship')
const lakePlan = planLakes(layout.lakes, data('roads'), data('waterfront'))
const water = lakePlan.boxes
const ship = layoutShip(c, water)
const player = () => new Player([...water, ...ship.boxes], [], layout.bounds)

function walk(p, axis, to) {
  const sign = Math.sign(to - p[axis])
  for (let i = 0; i < 150 && sign * (to - p[axis]) > 0.15; i++)
    p.step(1 / 30, axis === 'x' ? sign * 3.3 : 0, axis === 'z' ? sign * 3.3 : 0, false)
  for (let i = 0; i < 12; i++) p.step(1 / 30, 0, 0, false)
  assert.ok(Math.abs(p[axis] - to) < 0.25, axis + ' stopped at ' + p[axis] + ', expected ' + to)
}
test('纪中号的岸边台阶可以登船、沿甲板通行再原路上岸', () => {
  const p = player()
  p.teleport(c.entryX, c.shoreZ + 1.8)
  walk(p, 'z', c.landingZ)
  assert.ok(Math.abs(p.y - c.deckY) < 0.001)
  walk(p, 'x', c.x - 1.25)
  walk(p, 'z', c.z - c.d * 0.37)
  assert.ok(ship.contains(p.x, p.z) && p.grounded)
  walk(p, 'z', c.landingZ)
  walk(p, 'x', c.entryX)
  walk(p, 'z', c.shoreZ + 1.8)
  assert.equal(p.y, 0)
})
test('纪中号桅杆、甲板护索及两侧岸线阻止穿越', () => {
  const p = player()
  for (const side of [-1, 1]) {
    p.teleport(c.x + side, c.z, c.deckY)
    for (let i = 0; i < 18; i++) p.step(0.14, side * 7, 0, i % 6 === 1)
    assert.ok(Math.abs(p.x - c.x) < c.w / 2 - 0.17)
    p.teleport(c.x + side, c.z, c.deckY)
    for (let i = 0; i < 18; i++) p.step(0.14, -side * 7, 0, false)
    assert.ok(Math.abs(p.x - c.x) < c.w / 2 - 0.17)
    p.teleport(c.x + side * 7.2, c.shoreZ + 1.85)
    for (let i = 0; i < 16; i++) p.step(0.17, 0, -7, true)
    assert.ok(p.z > c.shoreZ)
  }
  p.teleport(c.x, c.z, c.deckY)
  for (let i = 0; i < 12; i++) p.step(0.12, 0, -7, false)
  assert.ok(p.z > ship.masts[1].z + 0.24)
})
