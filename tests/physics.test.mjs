import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Player } from '../src/player/physics.ts'

const bounds = [-50, 50, -50, 50]
const campus = JSON.parse(readFileSync(new URL('../data/buildings.json', import.meta.url)))
const model = (name) =>
  JSON.parse(readFileSync(new URL('../public/assets/models/' + name + '.json', import.meta.url)))
function run(p, x, z, seconds, hz = 60) {
  for (let i = 0; i < Math.round(seconds * hz); ++i) p.step(1 / hz, x, z, false)
}
function walkTo(p, axis, target) {
  const dir = Math.sign(target - p[axis])
  const speed = dir * 2.7
  for (let i = 0; i < 600 && dir * (target - p[axis]) > 0.13; i++) {
    p.step(1 / 60, axis === 'x' ? speed : 0, axis === 'z' ? speed : 0, false)
  }
  run(p, 0, 0, 0.4)
  assert(
    Math.abs(target - p[axis]) < 0.09,
    '无法抵达 ' + axis + '=' + target + '，停在 ' + [p.x, p.y, p.z].map((v) => v.toFixed(3))
  )
}

test('重力、顶头、长按不连跳和重置', () => {
  const p = new Player([{ x: 0, y: 2.3, z: 0, w: 5, d: 5, h: 0.2 }], [], bounds)
  p.teleport(0, 0)
  let peak = 0
  for (let i = 0; i < 180; ++i) {
    p.step(1 / 120, 0, 0, true)
    peak = Math.max(p.y, peak)
  }
  assert(Math.abs(peak - 0.43) < 1e-5)
  assert.equal(p.y, 0)
  p.teleport(-500, 500, 5)
  assert(p.x > -50 && p.z < 50 && !p.grounded)
  run(p, -8, 8, 2)
  assert(p.grounded && p.x > -50 && p.z < 50)
  p.teleport(0, 0)
  assert.deepEqual([p.vx, p.vy, p.vz], [0, 0, 0])
})

test('低帧率奔跑不会穿过树干或薄墙，可以沿墙滑动', () => {
  const wall = { x: 0, y: 2, z: 0, w: 0.026, h: 4, d: 12 }
  const tree = { x: -2, y: 2, z: 4, w: 0.28, d: 0.28, h: 4 }
  const p = new Player([wall, tree], [], bounds)
  p.teleport(-2, 0)
  run(p, 0, 9, 1, 4)
  assert(p.z > 3 && p.z < 3.6)
  p.teleport(-3, -4)
  run(p, 9, 2, 2, 4)
  assert(p.x < -0.28 && p.x > -0.31 && p.z > -0.5)
})

test('看台逐级上下，顶层护栏不能跳过', () => {
  const boxes = Array.from({ length: 14 }, (_, i) => ({
    x: i * 0.5,
    y: (i + 1) * 0.12,
    z: 0,
    w: 0.5,
    d: 4,
    h: (i + 1) * 0.24,
  }))
  boxes.push({ x: 6.7, y: 3.87, z: 0, w: 0.09, d: 4, h: 1.02 })
  const p = new Player(boxes, [], bounds)
  p.teleport(-1, 0)
  run(p, 5, 0, 2)
  assert(Math.abs(p.y - 3.36) < 1e-6)
  p.step(1 / 60, 5, 0, true)
  run(p, 5, 0, 1)
  assert(p.x < 6.42 && p.grounded)
  run(p, -5, 0, 2)
  assert.equal(p.y, 0)
})

test('旧校门三条主要通道可过，红砖柱阻挡', () => {
  const { boxes, ramps } = model('gate')
  const p = new Player(boxes, ramps, bounds)
  for (const x of [-10.4, 0, 10.4]) {
    p.teleport(x, 8)
    run(p, 0, -6, 3)
    assert(p.z < -8)
  }
  p.teleport(3, 8)
  run(p, 0, -6, 3)
  assert(p.z > 2)
})

for (const id of ['senior2', 'senior3', 'humanities', 'haodong']) {
  const b = campus.find((item) => item.id === id)
  const { name, academy } = b
  test(name + ' 从正门到教室，关门阻挡，开门通行，课桌和侧墙挡路', () => {
    assert.ok(b.open, name + ' 应当开放')
    const {
      boxes,
      ramps,
      doors: [d],
    } = model(id)
    const cx = d.x + d.w / 2
    const leaf = { x: cx, y: d.y + d.h / 2, z: d.z, w: d.w, h: d.h, d: 0.1 }
    const p = new Player([...boxes, leaf], ramps, bounds)
    const start = b.width / 2 + 3
    if (academy) assert.ok(Math.abs(d.z - (academy.rearDepth - b.width / 2)) < 0.01)
    p.teleport(cx, start)
    run(p, 0, -4, (start - d.z) / 4 + 1)
    assert(p.z > d.z && p.z < d.z + 0.5, name + ' 正门与教室之间需畅通')
    Object.assign(leaf, { x: d.x, z: d.z - d.w / 2, w: 0.1, d: d.w })
    // The chalkboard is on the back wall. Walk through the centre aisle first,
    // then push into a real desk instead of relying on the far end of the room.
    walkTo(p, 'z', d.z - 6.8)
    assert(p.grounded && Math.abs(p.y - d.y) < 0.01)
    run(p, 5, 0, 1)
    assert(p.x > cx + 0.1 && p.x < cx + 1)
    walkTo(p, 'x', cx)
    walkTo(p, 'z', d.z + 1)
    walkTo(p, 'x', cx - 3.9)
    run(p, 0, -4, 1)
    assert(p.z > d.z && p.z < d.z + 0.6)
  })
  test(name + ' 走上二楼、转过平台、碰到护栏再原路返回', () => {
    const { boxes, ramps } = model(id)
    const p = new Player(boxes, ramps, bounds)
    const r = ramps.find((r) => r.axis === 'z' && r.from - r.to > b.floorHeight - 0.1)
    assert(r, name + ' 缺少楼梯坡道')
    const landing = r.z - r.d / 2 - 0.99
    const entry = r.z + r.d / 2 + 1
    // 皓东堂在右侧楼梯上楼后向中心转，新学堂从教室左边楼梯继续向西转一跨。
    const corridorX = academy ? r.x - r.w : r.x * 0.5
    p.teleport(r.x, entry)
    walkTo(p, 'z', landing)
    assert(Math.abs(p.y - r.from) < 0.001 && p.grounded)
    walkTo(p, 'x', corridorX)
    run(p, 0, 5, 4)
    const guard = boxes.find(
      (v) =>
        Math.abs(v.x - corridorX) < v.w / 2 &&
        v.z > entry &&
        v.h < 1.3 &&
        Math.abs(v.y - v.h / 2 - r.from) < 0.1 &&
        v.d < 0.32
    )
    assert(guard, name + ' 缺少内廊栏杆')
    assert(Math.abs(p.z - (guard.z - guard.d / 2 - 0.28)) < 0.02 && Math.abs(p.y - r.from) < 0.01)
    p.step(1 / 60, 0, 4, true)
    run(p, 0, 4, 0.9)
    assert(p.z < guard.z && p.grounded && Math.abs(p.y - r.from) < 0.01)
    walkTo(p, 'z', landing)
    walkTo(p, 'x', r.x)
    walkTo(p, 'z', entry)
    assert(Math.abs(p.y - r.to) < 0.001 && p.grounded)
  })
}

test('高三理科楼西面开放通往天井，香山书房西门可以进出', () => {
  for (const id of ['senior3', 'reading']) {
    const b = campus.find((x) => x.id === id)
    const { boxes, ramps } = model(id)
    const p = new Player(boxes, ramps, bounds)
    const z = b.academy ? b.width / 2 - b.academy.frontDepth - 3 : 0
    const outside = -b.length / 2 - 1.5
    const inside = b.academy ? -b.length / 2 + b.academy.sideWidth + 4 : 0
    p.teleport(outside, z)
    walkTo(p, 'x', inside)
    walkTo(p, 'x', outside)
    assert(p.grounded)
  }
})

test('高三理科楼二楼可由走廊进入花园平台，边缘有护栏', () => {
  const b = campus.find((x) => x.id === 'senior3')
  const { boxes, ramps } = model(b.id)
  const p = new Player(boxes, ramps, bounds)
  const [x, height, z] = b.academy.platform
  const rear = -b.width / 2 + b.academy.rearDepth
  const r = ramps[0]
  p.teleport(r.x - r.w, rear + 1.16, r.from)
  walkTo(p, 'x', x)
  walkTo(p, 'z', z)
  assert(p.grounded && Math.abs(p.y - height) < 0.01)
  run(p, -5, 0, 2)
  assert(p.x > x - 6 && p.x < x - 5 && Math.abs(p.y - height) < 0.01)
})

test('高二学堂西翼报告厅从天井侧门进入，墙体和尽端均阻挡', () => {
  const b = campus.find((x) => x.id === 'senior2')
  const { boxes, ramps } = model(b.id)
  const p = new Player(boxes, ramps, bounds)
  const [x, , z] = b.academy.auditorium
  p.teleport(x + 8, z + 3)
  walkTo(p, 'x', x)
  run(p, -5, 0, 2)
  assert(p.x > x - 6 && p.x < x - 5)
  p.teleport(x + 8, z)
  run(p, -5, 0, 2)
  assert(p.x > x + 6 && p.x < x + 7)
})

test('逸仙堂两侧折返石阶可升至门廊', () => {
  const { boxes, ramps } = model('yixian')
  for (const sign of [-1, 1]) {
    const p = new Player(boxes, ramps, bounds)
    const [lower, upper] = ramps.filter((s) => s.x * sign > 0)
    p.teleport(0, lower.z)
    walkTo(p, 'x', sign * 9.2)
    walkTo(p, 'z', upper.z)
    walkTo(p, 'x', 0)
    assert(Math.abs(p.y - Math.max(upper.from, upper.to)) < 0.001)
  }
})

test('扫描各楼四面，封闭立面和装饰门不能穿透', () => {
  for (const b of campus.filter((b) => b.kind !== 'gate' && !b.courtyard)) {
    const { boxes, ramps } = model(b.id)
    const p = new Player(boxes, ramps, [-100, 100, -100, 100])
    for (const [nx, nz] of [
      [1, 0],
      [-1, 0],
      [0, -1],
      [0, 1],
    ]) {
      // 皓东堂的正面为开放外廊，教学楼的门、课桌、楼梯另有专项通行测试。
      if (b.id === 'haodong' && nz === 1) continue
      const round = b.kind === 'planetarium'
      const span = round ? 0.876 * b.width : nx ? b.width : b.length
      for (let t = -span / 2 + 0.5; t < span / 2; t += 0.37) {
        // Skip only intentional apertures. The rest of each wall is sampled as usual.
        if (b.academy && nz === 1 && Math.abs(t) < b.academy.gateway / 2) continue
        if (
          b.academy?.subject === 'science' &&
          nx === -1 &&
          t > -b.width / 2 + b.academy.rearDepth &&
          t < b.width / 2 - b.academy.frontDepth
        )
          continue
        if (b.id==='gym' && nx===1 && Math.abs(t)<.94) continue
        if (b.west && nx===b.west.facing && Math.abs(Math.abs(t)-b.west.axis)<2.25)continue
        if (b.kind === 'reading' && nx === -1 && Math.abs(t) < 1.92) continue
        if (b.residence && nz === 1) {
          const entrance = (b.residence.stairBay * b.length) / b.windows.bays
          if (Math.abs(t - entrance) < b.residence.entranceWidth / 2) continue
        }
        if (b.kind === 'library' && nz === 1 && Math.abs(t) < 0.87) continue
        if (b.id === 'canteen' && nz === 1 && Math.abs(t) < 1.86) continue
        if (b.id === 'canteen3' && nz === 1 && Math.abs(t - b.entrance.doorX) < b.entrance.width / 2) continue
        // Curved elevations have varying depths. Test each chord, including side walls,
        // against the designed curve rather than a square bounding box.
        const front = (u) =>
          b.width / 2 +
          (b.kind === 'arts'
            ? -1.7 - 3.55 * (u / (b.length / 2)) ** 2
            : -3.6 + 1.84 * Math.cos((Math.PI * u) / (b.length / 2)))
        const curved = b.kind === 'arts' || b.kind === 'waterside'
        if (curved && nx && t > front(b.length * 0.5)) continue
        p.teleport(nx ? nx * (b.length / 2 + 5) : t, nz ? nz * (b.width / 2 + 7) : t)
        for (let j = 0; j < 10; j++) p.step(0.23, -9 * nx, -9 * nz, false)
        const offset = round
          ? Math.hypot(p.x, p.z) - span / 2
          : nx
            ? p.x * nx - b.length / 2
            : p.z * nz - (curved && nz === 1 ? front(t) : b.width / 2)
        // A covered gallery can extend 3.16 m into the footprint.
        assert(
          offset >= (!b.academy && !round && !curved && b.kind !== 'reading' && nz === 1 ? -3.2 : 0),
          [b.name, nx, nz, t, '外墙穿透'].join(' ')
        )
      }
    }
  }
})

test('图书馆南门可开合，从台阶走至书架间再原路出馆', () => {
  const { boxes, ramps, doors: [door], seats } = model('library')
  const cx = door.x + door.w / 2
  const leaf = { x: cx, y: door.y + door.h / 2, z: door.z, w: door.w, h: door.h, d: 0.1 }
  const p = new Player([...boxes, leaf], ramps, bounds)
  p.teleport(cx, door.z + 5)
  run(p, 0, -4, 2)
  assert.ok(p.z > door.z && p.z < door.z + 0.5)
  Object.assign(leaf, { x: door.x, z: door.z - door.w / 2, w: 0.1, d: door.w })
  walkTo(p, 'z', -5.5)
  assert.ok(p.grounded && Math.abs(p.y - door.y) < 0.001)
  run(p, 4, 0, 1)
  assert.ok(p.x > 0.9 && p.x < 1.3, '第一排书架应挡住横向行走')
  walkTo(p, 'x', cx)
  walkTo(p, 'z', 7.1)
  walkTo(p, 'x', 3)
  assert.ok(seats.some((s) => Math.hypot(s.x - p.x, s.z - p.z) < 1.86 && Math.abs(s.y - p.y) < 0.75))
  walkTo(p, 'x', cx)
  walkTo(p, 'z', door.z + 4)
  assert.ok(p.grounded && p.y === 0)
})

test('从宿舍入口连走五层折返梯，三楼寝室门可开合，外廊护栏防坠', () => {
  const b = campus.find((v) => v.kind === 'dorm')
  const {
    boxes,
    ramps,
    doors: [door],
  } = model(b.id)
  const step = b.floorHeight,
    cfg = b.residence
  const sx = (cfg.stairBay * b.length) / b.windows.bays
  const entry = sx - 1,
    exit = sx + 1
  const floor = (n) => (n - 1) * step + 0.045
  const leaf = { x: door.x + door.w / 2, y: door.y + door.h / 2, z: door.z, w: door.w, h: door.h, d: 0.1 }
  const p = new Player([...boxes, leaf], ramps, bounds)
  p.teleport(entry, b.width / 2 + 5)
  function level(n) {
    assert.ok(p.grounded && Math.abs(p.y - floor(n)) < 0.002, '未抵达 ' + n + ' 楼，实际高度 ' + p.y)
  }
  walkTo(p, 'z', 4.95)
  level(1)
  for (let n = 2; n <= b.floors; n++) {
    walkTo(p, 'x', entry)
    walkTo(p, 'z', -2)
    walkTo(p, 'x', exit)
    walkTo(p, 'z', 4.93)
    level(n)
    if (n !== cfg.roomFloor) continue
    assert.equal(door.y, floor(n))
    walkTo(p, 'x', 0)
    run(p, 0, -3, 1)
    assert.ok(p.z > door.z && p.z < door.z + 0.5)
    Object.assign(leaf, { x: door.x, z: door.z - door.w / 2, w: 0.1, d: door.w })
    walkTo(p, 'z', 0.1)
    walkTo(p, 'z', 4.95)
    run(p, 0, 5, 0.8, 3)
    level(n)
    assert.ok(p.z < 6.3 && p.z > 5.8)
    walkTo(p, 'z', 4.95)
  }
  for (let n = b.floors - 1; n >= 1; n--) {
    walkTo(p, 'x', exit)
    walkTo(p, 'z', -2)
    walkTo(p, 'x', entry)
    walkTo(p, 'z', 4.95)
    level(n)
  }
  walkTo(p, 'z', b.width / 2 + 2)
  assert.equal(p.y, 0)
})

for (const id of ['senior3', 'humanities'])
  test(id + ' 门厅两侧和高层回廊双向通行', () => {
    const b = campus.find((v) => v.id === id)
    const { boxes, ramps } = model(id)
    const p = new Player(boxes, ramps, bounds)
    const front = b.width / 2 - b.academy.frontDepth
    const rear = b.academy.rearDepth - b.width / 2
    p.teleport(2, b.width / 2 + 2)
    run(p, 0, -3, 3)
    assert.ok(p.z > front + 1.1 && p.z < front + 1.8 && Math.abs(p.y - 0.45) < 0.01)
    walkTo(p, 'z', front + 2.5)
    walkTo(p, 'x', 4.1)
    walkTo(p, 'z', front - 1.4)
    walkTo(p, 'x', 0)
    walkTo(p, 'z', b.width / 2 + 2)
    const r = ramps[0],
      hall = rear + 1.16
    p.teleport(r.x, r.z + r.d / 2 + 1)
    walkTo(p, 'z', r.z - r.d / 2 - 1)
    walkTo(p, 'x', r.x - r.w)
    walkTo(p, 'z', hall)
    for (let i = 2; i < b.floors; i++) {
      walkTo(p, 'x', -15.54)
      walkTo(p, 'z', rear - 7.52)
      walkTo(p, 'x', -18.02)
      walkTo(p, 'z', hall)
      assert.ok(Math.abs(p.y - (b.floorHeight * i + 0.045)) < 0.01)
      walkTo(p, 'x', 0)
    }
    for (let i = b.floors - 2; i >= 1; i--) {
      walkTo(p, 'x', -18.02)
      walkTo(p, 'z', rear - 7.52)
      walkTo(p, 'x', -15.54)
      walkTo(p, 'z', hall)
      assert.ok(Math.abs(p.y - (b.floorHeight * i + 0.045)) < 0.01)
    }
  })
