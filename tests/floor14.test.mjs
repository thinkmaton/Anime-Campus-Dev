import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Player } from '../src/player/physics.ts'
import { roomPlan } from '../src/memories/roomPlan.ts'
import { solids } from '../src/memories/walk.ts'
import { place } from '../src/memories/placement.ts'

const json = (file) => JSON.parse(readFileSync(file, 'utf8'))
const room = json('data/class14.json')
const campus = json('data/buildings.json')
const host = campus.find((b) => b.id === room.campus.building)
const site = place(room.campus, campus)
const [ox, oy, oz] = host.position
const meta = json('public/assets/models/' + host.id + '.json')
const level = oy + host.floorHeight + 0.045
const gallery = oz - host.width / 2 + host.academy.rearDepth + 1.29
const entrances = room.campus.doorZ.map((z) => site.world(-room.width / 2, z))
const stairs = meta.ramps[0]
function player(meal, radius = 0.2) {
  const colliders = meta.boxes.map((b) => ({ ...b, x: b.x + ox, y: b.y + oy, z: b.z + oz }))
  const ramps = meta.ramps.map((r) => ({ ...r, x: r.x + ox, z: r.z + oz, from: r.from + oy, to: r.to + oy }))
  colliders.push(...solids(roomPlan(room, meal)).map(site.obstacle))
  return new Player(colliders, ramps, [-400, 400, -400, 400], radius)
}
function approach(p, axis, t) {
  for (let i = 0; i < 620; i++) {
    const d = t - p[axis]
    const speed = Math.min(3.45, Math.max(-3.45, d * 6))
    p.step(1 / 60, axis === 'x' ? speed : 0, axis === 'z' ? speed : 0, false)
    if (Math.abs(d) < 0.003) break
  }
  for (let i = 0; i < 16; i++) p.step(1 / 60, 0, 0, false)
  assert.ok(
    Math.abs(p[axis] - t) < 0.01,
    '未走到 ' + axis + '=' + t + ' 实际位置 ' + [p.x, p.y, p.z].join(', ')
  )
}
test('14 班与北翼二楼共用实体楼板，双门班牌和楼梯引导存在', () => {
  assert.equal(host.id, 'senior2')
  assert.deepEqual(json('public/assets/models/class14.json').campus, room.campus)
  assert.ok(Math.abs(site.y - level - 0.008) < 1e-6)
  assert.equal(entrances.length, 2)
  for (const door of entrances) {
    assert.ok(
      meta.signs.some((s) => Math.abs(ox + s.x - door.x) < 0.01 && s.text === '高二（14）班' && s.y > level)
    )
    assert.ok(Math.abs(door.z + 0.18 - gallery + 1.29) < 0.001)
  }
  assert.ok(meta.signs.some((s) => s.text.includes('14') && s.y < level && s.x === stairs.x))
})
for (const meal of [false, true])
  test((meal ? '聚餐' : '唱歌') + '从高二学堂门外走上二楼，后门入前门出，再原路下楼', () => {
    // Includes the wider campus collider as well as the indoor profile.
    for (const radius of [0.2, 0.28]) {
      const p = player(meal, radius)
      const sx = ox + stairs.x,
        turn = sx - stairs.w,
        landing = oz + stairs.z - stairs.d / 2 - 0.91
      const z0 = oz + host.width / 2 + 1.8
      p.teleport(ox, z0)
      approach(p, 'z', gallery)
      approach(p, 'x', sx)
      approach(p, 'z', landing)
      assert.ok(p.grounded && Math.abs(p.y - level) < 0.001)
      approach(p, 'x', turn)
      approach(p, 'z', gallery)
      approach(p, 'x', entrances[0].x)
      approach(p, 'z', entrances[0].z - 0.54)
      // Turn into the rear cross aisle between the last row and the board.
      const back = site.world(0, -3.9)
      approach(p, 'x', back.x)
      approach(p, 'z', back.z)
      approach(p, 'x', site.world(0, 3.77).x)
      assert.ok(p.grounded && Math.abs(p.y - level) < 0.001)
      // Pass between the last guest at the table tip and the open front leaf.
      approach(p, 'z', site.world(-2.45, 0).z)
      approach(p, 'x', site.world(0, 4.0).x)
      approach(p, 'z', entrances[1].z - 0.54)
      approach(p, 'x', entrances[1].x)
      approach(p, 'z', gallery)
      approach(p, 'x', turn)
      approach(p, 'z', landing)
      approach(p, 'x', sx)
      approach(p, 'z', gallery)
      assert.ok(p.grounded && Math.abs(p.y - oy - 0.045) < 0.001)
      approach(p, 'x', ox)
      approach(p, 'z', z0)
      assert.ok(p.grounded && p.y === 0)
    }
  })
test('14 班上下楼层互相隔开，不能穿过内廊窗台或跳下外窗', () => {
  const p = player(false)
  for (const x of [ox - 1.8, ox + 1.8]) {
    p.teleport(x, gallery, level)
    for (let i = 0; i < 75; i++) p.step(0.034, 0, -5, i === 5)
    assert.ok(p.z > entrances[0].z && p.grounded && Math.abs(p.y - level) < 0.001)
  }
  p.teleport(site.x - 3.96, site.z, level)
  for (let i = 0; i < 80; i++) p.step(0.034, 0, -5, i === 18)
  assert.ok(p.z > site.z - room.width / 2 && p.grounded && Math.abs(p.y - level) < 0.001)
  p.teleport(site.x, site.z, 0.045)
  assert.ok(p.grounded && Math.abs(p.y - 0.045) < 0.001)
})
