import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Player } from '../src/player/physics.ts'

const read = (path) => JSON.parse(readFileSync(new URL('../' + path, import.meta.url)))
const data = read('data/buildings.json').find((b) => b.id === 'canteen')
const live = read('public/assets/models/canteen.json')
const { boxes, ramps, seats } = live
const walk = (p, x, z, time) => {
  const ticks = Math.round(time * 60)
  for (let i = 0; i < ticks; i++) p.step(1 / 60, x, z, false)
  for (let i = 0; i < 30; i++) p.step(1 / 60, 0, 0, false)
}
const makePlayer = () => new Player(boxes, ramps, [-45, 45, -40, 40])
const width = data.width,
  front = width / 2
test('第一餐厅宽阶、中门、主通道和取餐柜前双向通行', () => {
  assert.equal(data.floors, 2)
  assert(data.open && ramps.length > 0)
  const p = makePlayer()
  p.teleport(0, front + 3)
  walk(p, 0, -5, 1)
  assert.ok(p.grounded && Math.abs(p.y - 0.48) < 0.001)
  walk(p, 0, -5, 5)
  const counter = -front + 5.77
  assert.ok(p.z > counter && p.z < counter + 0.39)
  walk(p, 0, 5, 5)
  assert.ok(p.y === 0 && p.z > front + 1.4)
})
test('饭堂餐桌及两侧墙体阻止穿行，前排互动座位可从过道接近', () => {
  assert.ok(seats.length >= 2)
  for (const side of [-1, 1]) {
    const p = makePlayer()
    const seat = seats.find((s) => s.x * side > 0)
    assert.ok(seat.y > 0.77 && seat.y < 1.1)
    p.teleport(0, seat.z, 0.48)
    walk(p, side * 4, 0, 2)
    assert.ok(side * p.x > 0.8 && side * p.x < Math.abs(seat.x))
    assert.ok(Math.hypot(p.x - seat.x, p.z - seat.z) < 2)
    p.teleport(0, -front + 6.97, 0.48)
    walk(p, side * 7, 0, 6)
    assert.ok(side * p.x < data.length / 2 && side * p.x > data.length / 2 - 0.8)
  }
})
