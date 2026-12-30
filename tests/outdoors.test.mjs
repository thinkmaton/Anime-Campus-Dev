import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { footprint } from '../src/world/outdoorsGeometry.ts'
import { aquatics, gymEntrance } from '../src/world/outdoorsAquatics.ts'
import { grandstand } from '../src/world/outdoorsSports.ts'
import { climbingWall } from '../src/world/climbingWall.ts'
import { Player } from '../src/player/physics.ts'

const data = (name) => JSON.parse(readFileSync(new URL('../data/' + name + '.json', import.meta.url)))
const campus = data('campus_layout')
const props = data('props')
const flora = data('vegetation')
const halls = data('buildings').map(({ id, name, kind, position, rotation, length, width }) => ({
  id,
  name,
  kind,
  ...footprint({ x: position[0], z: position[2], rotation: (rotation * Math.PI) / 180 }, length, 1, width),
}))
const fixtures = [
  ['lamps', 0.36, 0.36],
  ['benches', 2.1, 0.69],
  ['boards', 3.3, 0.6],
  ['beds', 3.6, 1.4],
].flatMap(([key, w, d]) =>
  props[key].map(([x, z, rotation = 0], i) => ({ name: key + i, ...footprint({ x, z, rotation }, w, 1, d) }))
)
const trees = [...flora.trees, ...flora.conifers].map(([x, z, s], i) => ({
  name: 'tree' + i,
  x,
  z,
  w: 0.57 * s,
  d: 0.57 * s,
  scale: s,
}))
const sports = props.courts.map((p, i) => ({
  name: '篮球场' + i,
  ...footprint({ rotation: 0, ...p }, 19, 1, 32),
}))
sports.push({ name: '田径场', ...props.track })
sports.push({ name: '攀岩墙', ...props.climbingWall })
if (props.stands)
  sports.push({
    name: '看台',
    x: props.track.x - props.track.w / 2 - 5.5,
    z: props.track.z,
    w: 7,
    d: 55,
  })

function separate(a, b) {
  const gap = Math.max(Math.abs(a.x - b.x) - (a.w + b.w) / 2, Math.abs(a.z - b.z) - (a.d + b.d) / 2)
  assert.ok(gap > -0.001, a.name + ' 与 ' + b.name + ' 重叠 ' + (-gap).toFixed(3) + ' m')
}

test('建筑、运动场、水面、固定树干及道具不交叠', () => {
  const obstacles = [
    ...halls,
    ...campus.lakes,
    ...fixtures,
    ...trees,
    ...props.pools.map((p, i) => ({ ...p, name: '泳池' + i })),
  ]
  const solids = [...sports, ...obstacles]
  solids.forEach((a, i) => {
    for (let j = i + 1; j < solids.length; j++) separate(a, solids[j])
  })
  for (const p of campus.places) {
    for (const s of obstacles) {
      if (p.id === 'class14' && s.id === data('class14').campus.building) {
        const floor = data('buildings').find((b) => b.id === s.id).floorHeight
        assert.ok(Math.abs(p.y - floor - 0.045) < 0.001)
        assert.ok(Math.abs(p.x - s.x) < s.w / 2 && Math.abs(p.z - s.z) < s.d / 2)
      } else separate({ ...p, w: 0.56, d: 0.56 }, s)
    }
  }
})

test('道路避开楼体及球场，桥面和校门允许通行', () => {
  const blocks = [
    ...halls.filter((b) => b.kind !== 'gate'),
    ...sports,
    ...props.pools.map((p, i) => ({ ...p, name: '泳池' + i })),
  ]
  data('roads').forEach((road, i) => {
    for (const s of blocks) separate({ ...road, name: '道路' + i }, s)
  })
})

test('路灯与固定树冠保留距离', () => {
  for (const [x, z] of props.lamps) {
    for (const tree of trees) {
      assert.ok(
        Math.hypot(tree.x - x, tree.z - z) >= 4.5 * tree.scale,
        '灯杆 (' + x + ', ' + z + ') 过于靠近 ' + tree.name
      )
    }
  }
})

function walk(player, vx, vz, seconds) {
  for (let i = 0; i < Math.round(seconds * 60); i++) player.step(1 / 60, vx, vz, false)
}

test('第 30 站正对小球馆西墙，各段岩面可接近且不可穿透，西侧道路畅通', () => {
  const site = props.climbingWall
  const gym = halls.find((h) => h.id === 'smallgym')
  const { group, boxes, update } = climbingWall(site)
  const front = gym.x - gym.w / 2
  assert.equal(site.z, gym.z)
  assert.equal(site.x + site.w / 2, front)
  const start = campus.places[29]
  assert.equal(start.id, 'climbingWall')
  assert.ok(start.x < site.x - site.w / 2 && -Math.sin(start.yaw) > 0.99)
  assert.equal(start.z, site.z)
  update(0, 0, false)
  assert.ok(!group.visible && !group.children.length)
  const player = new Player(boxes, [], campus.bounds)
  for (const offset of [-7, 0, 5.5, 9.8]) {
    player.teleport(start.x, start.z + offset)
    walk(player, 7.1, 0, 3)
    assert.equal(player.y, 0.08)
    assert.ok(front - player.x > 1.3 && front - player.x < 2, '靠近分区 ' + offset)
    player.step(0.1, 7.1, 0, true)
    walk(player, 7.1, 0, 1)
    assert.ok(front - player.x > 1.3)
    walk(player, -7.1, 0, 1.6)
    assert.equal(player.y, 0)
  }
  player.teleport(start.x, start.z - 13)
  walk(player, 0, 7.1, 4)
  assert.ok(player.z > start.z + 13)
})

test('泳池双池阻水，泳池间通道和逸仙湖西岸保持畅通', () => {
  const { boxes } = aquatics(props.pools, props.poolWalk)
  const player = new Player(boxes, [], campus.bounds)
  const [main, practice] = props.pools
  assert.equal(main.lanes, 10)
  for (const pool of props.pools) {
    player.teleport(pool.x, pool.z + pool.d / 2 + 2)
    walk(player, 0, -6, 1)
    assert(player.z > pool.z + pool.d / 2)
    assert(player.z < pool.z + pool.d / 2 + 0.5)
  }
  const x = (main.x + main.w / 2 + practice.x - practice.w / 2) / 2
  player.teleport(x, practice.z + practice.d / 2 + 1)
  walk(player, 0, -4, 6)
  assert(player.z < practice.z - practice.d / 2 - 1)
  player.teleport(props.poolWalk.x, -30)
  walk(player, 0, -5, 12)
  assert(player.z < -88)
})

test('庆龄堂东阶三条通道可上行至入口，门和花坛阻挡有效', () => {
  const gym = data('buildings').find((b) => b.id === 'gym')
  const { boxes } = gymEntrance(props.gymPlaza, gym)
  const hall = JSON.parse(readFileSync('public/assets/models/gym.json'))
  boxes.push(...hall.boxes.map(b=>({...b,x:b.x+gym.position[0],z:b.z+gym.position[2]})))
  const player = new Player(boxes, [], campus.bounds)
  const face = gym.position[0] + gym.length / 2
  for (const dz of [-5, 0, 5]) {
    player.teleport(face + 6.3, gym.position[2] + dz)
    walk(player, -4, 0, 2)
    if(dz===0) assert(player.x<face-1)
    else assert(player.x > face + 0.65 && player.x < face + 1.1)
    assert(Math.abs(player.y - 2.232) < 0.01)
    walk(player, 4, 0, dz===0 ? 2.1 : 1.55)
    assert(player.y < 0.05)
  }
  player.teleport(-168, props.gymPlaza.z)
  walk(player, -4, 0, 2)
  assert(player.x > -172)
})

test('真实看台的红、蓝、橙区均可逐级走上，顶层有护栏', () => {
  const stand = grandstand(props.track)
  const player = new Player(stand.boxes, [], campus.bounds)
  for (const offset of [-23, -14, 0, 14, 23]) {
    player.teleport(stand.base.x + 4, stand.base.z + offset)
    walk(player, -4, 0, 3)
    assert(player.x > stand.base.x - 3.5)
    assert(Math.abs(player.y - 3.36) < 0.01)
  }
})
