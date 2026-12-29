import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Player } from '../src/player/physics.ts'

const read = (path) => JSON.parse(readFileSync(new URL('../' + path, import.meta.url)))
const b = read('data/buildings.json').find((record) => record.id === 'laboratory')
const { boxes, ramps, signs } = read('public/assets/models/laboratory.json')
const { towerX, opening, wingDepth, tree } = b.courtyard
const portal = towerX - wingDepth * 0.39 - opening / 2
const half = b.length / 2
const front = b.width / 2

function traverse(x, z, vx, vz, seconds) {
  const p = new Player(boxes, ramps, [-100, 100, -100, 100])
  p.teleport(x, z)
  for (let i = 0; i < seconds * 30; i++) p.step(1 / 30, vx, vz, false)
  return p
}

test('新科学馆钟塔偏置，塔下和连廊下均能从道路双向步行到庭院', () => {
  const plaque = signs.find((sign) => sign.text === b.name)
  assert.ok(plaque && plaque.x === towerX && towerX > half * 0.4)
  for (const x of [towerX, portal]) {
    const entering = traverse(x, front + 4, 0, -6.5, (front + 4) / 6.5)
    assert.ok(Math.abs(entering.z) < 0.6 && entering.grounded, '入口堵塞 ' + x)
    const leaving = traverse(x, 0, 0, 6.5, (front + 4) / 6.5)
    assert.ok(leaving.z > front + 3, '出口堵塞 ' + x)
  }
})

test('新科学馆四翼的实墙、钟塔门柱和花池均阻挡玩家', () => {
  for (const x of [-half + 1, 0, portal - opening / 2 - 1, towerX - 2.7, towerX + 2.7]) {
    assert.ok(traverse(x, front + 5, 0, -9, 3).z > front, '正立面 ' + x)
  }
  // The east wing is recessed by the depth of the tower.
  assert.ok(traverse(half - 2, front + 5, 0, -9, 3).z > front - wingDepth * 0.78)
  for (let x = -half + 0.5; x < half; x += 0.5) {
    assert.ok(traverse(x, -front - 5, 0, 9, 3).z < -front, '北翼 ' + x)
  }
  for (const sign of [-1, 1]) {
    const limit = sign === -1 ? front : front - wingDepth * 0.78
    for (let z = -front + 0.5; z < limit; z += 0.5)
      assert.ok(traverse(sign * (half + 5), z, -sign * 9, 0, 3).x * sign > half, '侧翼 ' + z)
  }
  const treeX = tree[0] - b.position[0],
    treeZ = tree[1] - b.position[2]
  const rim = traverse(treeX + 5, treeZ, -6, 0, 2)
  assert.ok(rim.x > treeX + 2.8 && rim.x < treeX + 3.3)
  assert.ok(traverse(0, 0, 0, -6, 4).z > -front + wingDepth)
})
