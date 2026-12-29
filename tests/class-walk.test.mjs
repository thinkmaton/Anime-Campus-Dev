import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { walker } from '../src/memories/walk.ts'
import { roomPlan } from '../src/memories/roomPlan.ts'

const room = JSON.parse(readFileSync('data/class14.json'))
function travel(p, vx, vz, dt = 1 / 30, seconds = 4) {
  for (let n = 0; n < seconds / dt; n++) p.step(dt, vx, vz, false)
}

for (const meal of [false, true]) {
  const plan = roomPlan(room, meal)
  test((meal ? '聚餐' : '合唱') + '前后通行，人物或碰撞体不挡出生点', () => {
    for (const dt of [0.012, 0.066, 0.18]) {
      const p = walker(plan)
      travel(p, 0, -3.45, dt)
      assert.ok(p.z < -4.95 && p.z > -room.length / 2)
      travel(p, 0, 3.45, dt)
      assert.ok(p.z > 3.7 && p.z < 4.15)
      assert.equal(p.y, 0)
    }
    assert.equal(new Set(plan.people.map((a) => a.id)).size, plan.people.length)
  })
  test((meal ? '聚餐' : '合唱') + '课桌阻挡冲刺，跳跃后可继续沿桌边走', () => {
    const p = walker(plan)
    const x = meal ? 1.92 : 0.69
    p.teleport(x, 3.65)
    p.step(0.1, 0, -4, true)
    assert.ok(p.y > 0)
    travel(p, 0, -5, 0.16)
    assert.ok(p.z > (meal ? 3.4 : 2.85) && p.z < 3.45)
    assert.equal(p.y, 0)
    travel(p, 0, 0, 0.05, 0.3)
    travel(p, -2, 0, 0.01, x / 2)
    assert.ok(p.x < 0.22)
  })
}
test('合唱教室允许通过五条过道，挡住桌椅和领唱同学', () => {
  const p = walker(roomPlan(room, false))
  for (const x of [-4.16, -2.13, 0, 2.13, 4.16]) {
    p.teleport(x, 3.12)
    travel(p, 0, -2)
    assert.ok(p.z < -4.55, 'blocked at ' + x + ' z=' + p.z)
  }
  p.teleport(-2.92, 4.46)
  travel(p, 2.6, 0)
  assert.ok(p.x < -2.3 && p.x > -2.45)
})
test('可以靠近两张餐桌的寿司和蛋糕，不能穿过桌子和用餐者', () => {
  const p = walker(roomPlan(room, true))
  for (const s of [-1, 1]) {
    p.teleport(0, 2.54)
    travel(p, s * 2, 0)
    assert.ok(Math.abs(p.x) > 1.083 && Math.abs(p.x) < 1.12)
    p.teleport(0, 1.67)
    travel(p, s * 2, 0)
    assert.ok(Math.abs(p.x) < 0.8)
    p.teleport(3.44 * s, 3.68)
    travel(p, 0, -3, 1 / 40, 2.4)
    assert.ok(p.z < -3, 'outer aisle ' + p.z)
  }
})
