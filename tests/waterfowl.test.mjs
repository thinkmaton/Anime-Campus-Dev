import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { waterfowl } from '../src/world/waterfowl.ts'
import cfg from '../data/waterfront.json' with { type: 'json' }
import roads from '../data/roads.json' with { type: 'json' }

const main = roads.find((r) => r.id === cfg.lanxi.main)
const north = main.z - main.d / 2,
  x = main.x
const guest = { x, y: 0, z: north - 1.4 }

test('两只水鸟啄食后可再次投喂，谷粒随啄食减少，离开时清理', () => {
  const scene = new T.Scene(),
    flock = waterfowl(scene, roads, cfg)
  const frame = () => flock.update(1 / 30, guest, true)
  frame()
  assert.equal(flock.action, '投喂水鸟')
  assert.deepEqual(
    flock.stats().birds.map((b) => b.color),
    ['black', 'white']
  )
  for (let i = 0; i < 2; i++) {
    let seen = 0
    flock.feed()
    frame()
    let previous = flock.stats().grains
    assert(previous > 0)
    assert.equal(flock.action, '')
    for (let step = 0; step < 300 && flock.stats().feeding; step++) {
      frame()
      const { grains, birds } = flock.stats()
      assert(grains <= previous)
      if (grains < previous) {
        flock.feed()
        seen++
      }
      previous = grains
      if (grains) assert.ok(birds.some((b) => b.state === 'approach' || b.state === 'eat'))
    }
    assert.ok(seen >= 4)
    assert.equal(flock.stats().grains, 0)
    assert.equal(flock.action, '投喂水鸟')
    assert.deepEqual(
      flock.stats().birds.map((b) => b.pecks),
      [4 * (i + 1), 4 * (i + 1)]
    )
  }
  flock.feed()
  frame()
  flock.update(1 / 60, guest, false)
  assert.equal(flock.stats().visible, false)
  assert.equal(flock.stats().grains, 0)
  assert.equal(flock.action, '')
})

test('状元桥水鸟漫游在栏杆以内并避开本人与附近玩家', () => {
  const flock = waterfowl(new T.Scene(), roads, cfg)
  const moved = new Set()
  for (let i = 0; i < 900; i++) {
    const p = { x: x + Math.sin(i / 45) * 1.8, y: cfg.deckY, z: north + Math.cos(i / 90) * 3 + 1.8 }
    const other = { x: x - 0.98, y: cfg.deckY, z: north + 2 }
    flock.update(1 / 30, p, true, [other])
    for (const b of flock.stats().birds) {
      if (b.state === 'walk') moved.add(b.color)
      assert.equal(b.y, cfg.deckY)
      assert.ok(Math.abs(b.x - x) < main.w / 2 - 0.8)
      assert.ok(Math.abs(b.x - x) > 0.72)
      assert.ok(b.z > north + 0.7 && b.z < north + 4.3)
      for (const person of [p, other]) assert.ok(Math.hypot(b.x - person.x, b.z - person.z) > 0.75)
    }
  }
  assert.equal(moved.size, 2)
})
