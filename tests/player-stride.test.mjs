import test from 'node:test'
import assert from 'node:assert/strict'
import { Stride } from '../src/player/stride.ts'

function clearance(foot) {
  return foot.y - 0.088 * Math.cos(foot.pitch) - Math.sin(foot.pitch) * (foot.pitch > 0 ? 0.15 : -0.084)
}

test('站姿与步行保持窄步距，交替支撑，无连续悬空', () => {
  const step = new Stride()
  step.update(0, true, 0, 0, 0)
  assert.equal(step.hip, 0.895, '与普通学生站姿的髋高一致')
  const width = () => step.feet[1].x - step.feet[0].x
  assert.ok(width() < 0.15 && width() > 0.11)
  for (const speed of [1.05, 2.8, 3.6]) {
    const raised = [false, false]
    for (let n = 0; n < 180; n++) {
      step.update(speed, true, 1 / 60, 0, 0)
      assert.ok(width() > 0.105 && width() < 0.15)
      assert.equal(step.run, 0)
      const lift = step.feet.map(clearance)
      assert.ok(Math.abs(Math.min(...lift)) < 1e-6)
      for (let i = 0; i < 2; i++) if (lift[i] > 0.04) raised[i] = true
    }
    assert.deepEqual(raised, [true, true])
  }
})

test('左右横跨先打开领步脚再并拢，镜像方向与玩家朝向一致，脚不交叉', () => {
  for (const yaw of [0, 0.95, -Math.PI / 2, Math.PI]) {
    for (const speed of [3.6, 7.1]) {
      const left = new Stride(),
        right = new Stride()
      const vx = speed * Math.cos(yaw),
        vz = -speed * Math.sin(yaw)
      let narrow = Infinity,
        wide = 0
      const raised = [false, false]
      for (let i = 0; i < 120; i++) {
        left.update(speed, true, 1 / 60, 0, 0, { vx: -vx, vz: -vz }, yaw)
        right.update(speed, true, 1 / 60, 0, 0, { vx, vz }, yaw)
        const width = right.feet[1].x - right.feet[0].x
        narrow = Math.min(narrow, width)
        wide = Math.max(wide, width)
        if (i === 4) assert.ok(clearance(right.feet[0]) > clearance(right.feet[1]))
        for (let j = 0; j < 2; j++) {
          const foot = right.feet[j]
          assert.ok(Math.abs(foot.x + left.feet[1 - j].x) < 1e-6)
          assert.ok(Math.abs(foot.z) < 1e-6)
          assert.ok(foot.x * foot.side > 0.05)
          if (clearance(foot) > 0.06) raised[j] = true
        }
      }
      assert.deepEqual(raised, [true, true])
      assert.ok(narrow < 0.16 && wide > 0.62 && wide < 0.87)
      right.update(0, true, 1 / 60, 0, 0, { vx: 0, vz: 0 }, yaw)
      assert.equal(right.side, 0)
      assert.ok(right.feet.every((foot) => Math.abs(foot.x) < 0.08 && foot.z === 0))
    }
  }
})

test('斜行混合前后与侧向，倒退反向迈步，坐下不受之前的横移影响', () => {
  const f = new Stride(),
    b = new Stride()
  let side = 0,
    reach = 0
  for (let i = 0; i < 100; i++) {
    f.update(3.6, true, 0.01, 0, 0, { vx: 1, vz: -1 })
    b.update(3.6, true, 0.01, 0, 0, { vx: 1, vz: 1 })
    for (let j = 0; j < 2; j++) {
      const foot = f.feet[j]
      assert.equal(foot.x, b.feet[j].x)
      assert.ok(Math.abs(foot.z + b.feet[j].z) < 1e-6)
      side = Math.max(side, Math.abs(foot.x))
      reach = Math.max(reach, Math.abs(foot.z))
    }
  }
  assert.ok(side > 0.24 && reach > 0.26 && reach < 0.33)
  b.update(3.6, true, 0.01, 0, 1, { vx: 1, vz: 0 })
  assert.equal(b.hip, 0.545)
  assert.ok(b.feet.every((foot) => foot.z === 0.461 && Math.abs(foot.x) < 0.1))
})

test('冲刺有支撑、腾空、交替抬腿与反向摆臂，低姿态和跳跃独立', () => {
  const step = new Stride()
  let flight = 0,
    contact = 0
  const extremes = [false, false]
  for (let n = 0; n < 300; n++) {
    step.update(7.1, true, 1 / 100, 0, 0)
    const lift = step.feet.map(clearance)
    assert.ok(Math.min(...lift) > -1e-6)
    if (step.airborne && Math.min(...lift) > 0.018) flight++
    if (Math.abs(Math.min(...lift)) < 1e-6) contact++
    for (let i = 0; i < 2; i++) {
      const foot = step.feet[i],
        other = step.feet[1 - i]
      if (foot.z - other.z > 0.67 && foot.arm - other.arm > 1.2) extremes[i] = true
    }
  }
  assert.ok(flight > 42 && contact > 135)
  assert.deepEqual(extremes, [true, true])
  step.update(7.1, false, 0.016, 0, 0)
  assert.ok(step.feet.every((foot) => clearance(foot) > 0.15))
  for (const [crouch, sit] of [
    [1, 0],
    [0, 1],
  ]) {
    step.update(0, true, 0.016, crouch, sit)
    assert.ok(step.hip > 0.5 && step.hip < 0.57)
    assert.ok(step.feet.every((foot) => Math.abs(clearance(foot)) < 1e-6))
  }
})
