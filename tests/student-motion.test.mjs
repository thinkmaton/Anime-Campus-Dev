import test from 'node:test'
import assert from 'node:assert/strict'
import { manner, Motion } from '../src/memories/motion.ts'
import { deskPose } from '../src/memories/deskPose.ts'
import { Vector3 } from 'three'

test('动作按绝对时间重建，离开视锥后重新出现不重启动作', () => {
  const a = new Motion(),
    b = new Motion(),
    play = manner(11)
  play(3.2, 0.88, a)
  play(19.5, 0, a)
  play(31.3, 0.56, a)
  manner(11)(31.3, 0.56, b)
  assert.deepEqual(a, b)
  manner(9)(31.3, 0.56, b)
  assert.notEqual(a.look, b.look)
  assert.notEqual(a.breath, b.breath)
})

test('眼睑、换气和进餐的节奏在有效范围内，学生之间有不同的停顿', () => {
  const value = new Motion()
  const at = new Set()
  for (let i = 0; i < 48; i++) {
    const play = manner(i)
    let first = -1,
      breathed = false
    for (let f = 0; f < 480; f++) {
      play(f / 60, 0.76, value)
      if (first < 0 && value.eyelid < 0.1) first = f
      if (value.inhale > 0.9) breathed = true
      assert.ok(value.eyelid > 0 && value.eyelid <= 1 && value.rhythm >= 0 && value.rhythm < 1)
    }
    assert.ok(first >= 0 && breathed)
    at.add(first)
  }
  assert.ok(at.size > 30)
})

test('桌面支撑保留上臂和小臂长度，同桌一侧给袖子留出余量', () => {
  const shoulder = new Vector3(),
    elbow = new Vector3(),
    palm = new Vector3(),
    axis = new Vector3()
  const value = new Motion()
  for (let id = 0; id < 48; id++) {
    const yaw = ((id % 8) - 3.5) * 0.038
    const play = manner(id)
    const bookSide = id % 2 ? 1 : -1
    for (const d of [-1, 1]) {
      for (let t = 0; t < 31; t += 0.15) {
        play(t, 0.7, value)
        shoulder.set(d * 0.18 - 0.025 * value.roll, 0.96 + 0.013 * value.raise, 0.034 + 0.063 * value.down)
        deskPose({ id, yaw, bookSide }, 1, d, true, value, shoulder, elbow, palm, axis)
        assert.ok(Math.abs(shoulder.distanceTo(elbow) - 0.27) < 0.00001)
        assert.ok(Math.abs(palm.distanceTo(elbow) - 0.261) < 0.00001)
        if (d !== bookSide) assert.ok(d * (elbow.x * Math.cos(yaw) + elbow.z * Math.sin(yaw)) <= 0.296001)
      }
    }
  }
})
