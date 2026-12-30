import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { StepFollower } from '../src/player/camera.ts'
import { Player } from '../src/player/physics.ts'

const bounds = [-50, 50, -50, 50]
const { boxes, ramps } = JSON.parse(
  readFileSync(new URL('../public/assets/models/gym.json', import.meta.url))
)

for (const hz of [30, 60, 120]) {
  test('庆龄堂东看台上下 14 级台阶，镜头单调跟随且停稳无回弹 ' + hz + ' Hz', () => {
    for (const direction of [1, -1]) {
      const up = direction > 0
      const player = new Player(boxes, ramps, bounds)
      player.teleport(up ? 19.25 : 27.1, 5.5, up ? 5.332 : 7.712)
      const camera = new StepFollower()
      let height = camera.update(player, 0)
      let steps = 0
      for (let i = 0; i < 3 * hz; ++i) {
        const floor = player.y
        player.step(1 / hz, i < 2.1 * hz ? direction * 3.6 : 0, 0, false)
        assert.ok(player.grounded)
        if (player.y !== floor) {
          assert.ok(Math.abs(player.y - floor - direction * 0.17) < 1e-6)
          steps++
        }
        const next = camera.update(player, 1 / hz)
        assert.ok((next - height) * direction >= -1e-8)
        assert.ok(Math.abs(next - height) < 2.15 / hz)
        height = next
      }
      assert.equal(steps, 14)
      assert.ok(Math.abs(height - player.y) < 1e-6)
    }
  })
}

test('台阶余量不跟随传送，平地起跳与自由落体同步', () => {
  const player = new Player(boxes, ramps, bounds)
  const camera = new StepFollower()
  player.teleport(27.1, 5.5, 7.712)
  camera.update(player, 0)
  player.step(0.23, -7.1, 0, false)
  assert.ok(camera.update(player, 1 / 60) > player.y)
  player.teleport(-35, 0)
  assert.equal(camera.update(player, 1 / 60), player.y)
  for (let i = 0; i < 60; i++) {
    player.step(1 / 60, 0, 0, i === 0)
    assert.equal(camera.update(player, 1 / 60), player.y)
  }
})

test('下台阶时给低门楣留出相机近裁剪面的空间', () => {
  const step = { x: -1, y: 0.12, z: 0, w: 2, h: 0.24, d: 2 }
  const roof = { x: 1.6, y: 1.9, z: 0, w: 2, h: 0.2, d: 2 }
  const player = new Player([step, roof], [], bounds)
  const camera = new StepFollower()
  player.teleport(0, 0, 0.24)
  camera.update(player, 0)
  for (let i = 0; i < 40; ++i) {
    player.step(1 / 60, 3.6, 0, false)
    const eye = camera.update(player, 1 / 60) + 1.61
    if (player.x > 0.33) assert.ok(eye <= 1.8 - 0.13)
  }
  assert.ok(player.x > 1.5)
})
