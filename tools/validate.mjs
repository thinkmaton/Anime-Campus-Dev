import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { MeshoptDecoder } from 'meshoptimizer'
import { createHash } from 'node:crypto'

const read = (path) => JSON.parse(readFileSync(path))
const src = read('references/sources.json'),
  buildings = read('data/buildings.json'),
  config = read('data/campus_layout.json')
const metadata = read('docs/models.json'),
  dir = 'public/assets/models/'
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder })
await MeshoptDecoder.ready
const ids = new Set(src.map((x) => x.id))
assert.equal(ids.size, src.length)
const hashes = new Set()
for (const item of src) {
  assert.ok(item.url && item.description && item.license && item.confidence)
  if (item.file && !item.allowedInGame) {
    hashes.add(item.sha256)
    const file = 'references/' + item.file
    if (existsSync(file))
      assert.equal(createHash('sha256').update(readFileSync(file)).digest('hex'), item.sha256, file)
  }
}
assert.equal(new Set(buildings.map((b) => b.id)).size, buildings.length)
assert(config.places.some((p) => p.id === config.spawn))
assert.equal(config.units, 'm')
const wall = read('data/props.json').climbingWall
const smallGym = buildings.find((b) => b.id === 'smallgym')
const approach = config.places.find((p) => p.id === 'climbingWall')
assert.ok(wall && smallGym && approach, '攀岩墙需要场地、依附的小球馆和地图落点')
assert.equal(wall.x + wall.w / 2, smallGym.position[0] - smallGym.length / 2)
assert.ok(Math.abs(wall.z - smallGym.position[2]) + wall.d / 2 <= smallGym.width / 2)
assert.ok(approach.x < wall.x - wall.w / 2 && Math.abs(approach.z - wall.z) < wall.d / 2)
assert.ok(-Math.sin(approach.yaw) > 0.95, '攀岩墙落点应面向小球馆西墙')
const destinations = read('data/visits.json')
const ship = read('data/ship.json')
assert.ok(ship.references.every((k) => ids.has(k)))
assert.equal(new Set(destinations.map((d) => d.id)).size, destinations.length)
for (const d of destinations) {
  assert.ok(existsSync('public/assets/views/' + d.id + '.webp'), d.id)
  for (const coords of [d.view, d.arrival].filter(Boolean)) {
    assert.equal(coords.length, 5)
    assert.ok(coords.every(Number.isFinite))
    const [x, z] = coords
    assert.ok(x > config.bounds[0] && x < config.bounds[1] && z > config.bounds[2] && z < config.bounds[3])
  }
}
let total = 0,
  models = 0,
  before = 0
for (const b of [...buildings, { id: 'flora' }, { id: 'class14' }]) {
  const id = b.id
  assert.match(id, /^[a-z0-9]+$/)
  const data = read(dir + id + '.json')
  if (id === 'class14') {
    const room = read('data/class14.json')
    for (const k of ['length', 'width', 'height']) assert.equal(room[k], data[k])
  } else if (id !== 'flora') {
    assert.ok(b.name && b.references.every((ref) => ids.has(ref)) && b.confidence.dimensions, id)
    assert.ok(
      b.windows.bays > 0 &&
        b.length > 0 &&
        b.width > 0 &&
        b.position.every(Number.isFinite) &&
        b.rotation % 90 === 0,
      id
    )
    assert.ok(Math.abs(b.floorHeight * b.floors + b.roof.height - b.height) < 0.001, id)
    assert.ok(
      data.boxes.length &&
        data.boxes.every((o) => Object.values(o).every(Number.isFinite) && Math.min(o.w, o.d, o.h) > 0),
      id
    )
    if (b.open && b.kind === 'westcourt') assert.ok(data.boxes.length >= 10 && data.signs.length, id)
    else if (b.open && (b.kind === 'canteen' || b.kind === 'gym'))
      assert.ok(data.seats.length > 0 && data.boxes.length > 10, id)
    else if (b.open && b.kind === 'library')
      assert.ok(data.seats.length && data.doors.length && data.boxes.length > 10, id)
    else if (b.open && b.kind === 'reading') assert.ok(data.signs.length > 0 && data.boxes.length > 4, id)
    else if (b.open) assert.ok(data.ramps.length && data.doors.length, id)
    if (id === 'canteen3') {
      const { x, doorX, width, steps, rise, run } = b.entrance
      assert.ok(config.places.some((p) => p.id === id && p.name === b.name))
      assert.ok(doorX + width / 2 < x && doorX - width / 2 > -b.length / 2)
      assert.ok(
        data.signs.some((s) => s.text === '入口' && s.x < doorX),
        '第三餐厅入口牌应在开门左侧'
      )
      assert.ok(data.signs.some((s) => s.vertical && s.text === b.name && Number.isFinite(s.yaw)))
      assert.ok(
        data.ramps.some(
          (r) => r.x === x && r.axis === 'z' && r.from === steps * rise && r.to === 0 && r.d === steps * run
        ),
        '第三餐厅台阶应衔接首层地面'
      )
    }
  }
  let last = Infinity
  for (let k = 0; k < (id === 'flora' || id === 'class14' ? 1 : 4); k++) {
    const file = id + '-' + k + '.glb',
      stats = metadata[file]
    const doc = await io.read(dir + file),
      root = doc.getRoot()
    const names = root.listNodes().map((n) => n.getName())
    assert.ok(!names.some((n) => n.startsWith('COL_')), file)
    if (id === 'class14') assert.ok(names.includes('PROP_Desk14'))
    if (b.open && !k)
      assert.ok(
        data.doors.every((d) => names.includes(d.name)),
        file
      )
    let tris = 0
    for (const mesh of root.listMeshes())
      for (const p of mesh.listPrimitives()) {
        const pos = p.getAttribute('POSITION')
        assert.ok(pos && p.getAttribute('NORMAL') && p.getAttribute('COLOR_0') && p.getMaterial(), file)
        assert.ok(pos.getArray().every(Number.isFinite), file)
        const indices = p.getIndices()
        if (indices)
          assert.ok(
            indices.getArray().every((i) => i < pos.getCount()),
            file
          )
        tris += (indices?.getCount() ?? pos.getCount()) / 3
      }
    assert.ok(tris > 0 && tris <= last, file)
    last = tris
    assert.equal(stats.triangles, tris, file)
    assert.equal(stats.bytes, statSync(dir + file).size, file)
    assert.ok(!stats.overBudget, '预算超限 ' + file)
    total += stats.bytes
    before += stats.before
    models++
  }
}
assert.equal(readdirSync(dir).filter((f) => f.endsWith('.glb')).length, models)
assert.equal(Object.keys(metadata).length, models)
for (const f of readdirSync('public', { recursive: true })) {
  if (!statSync('public/' + f).isFile()) continue
  if (f.replaceAll('\\', '/') === 'assets/audio/class14-song.m4a') {
    assert.equal(
      createHash('sha256')
        .update(readFileSync('public/' + f))
        .digest('hex'),
      'a456a58544fb74108d7e983cb5a61abc3753900ee82950145e4c3def306d5e8d'
    )
  } else assert.match(f, /\.(?:webp|ttf|txt|glb|svg|json|mp3|ogg)$/)
  assert.ok(
    !hashes.has(
      createHash('sha256')
        .update(readFileSync('public/' + f))
        .digest('hex')
    ),
    f
  )
}
console.log({
  buildings: buildings.length,
  models,
  references: src.length,
  before,
  total,
  saved: ((1 - total / before) * 100).toFixed(1) + '%',
})
for (const id of ['song', 'meal', 'square', 'meeting', 'dorm']) {
  const preview = 'public/assets/views/class14-' + id + '.webp'
  const data = readFileSync(preview)
  assert.equal(data.toString('ascii', 8, 12), 'WEBP')
  assert.ok(data.length > 3500 && data.length < 140000)
}

// Validate the classroom configuration independently from the rendered actor.
const dorm = read('data/dorm.json')
assert.ok(dorm.references.every((k) => ids.has(k)))
const residence = buildings.find((b) => b.id === dorm.campus.building)
assert.ok(residence?.open && residence.residence && residence.kind === 'dorm')
const residenceFloor = (residence.residence.roomFloor - 1) * residence.floorHeight + 0.045
const residenceMeta = read(dir + residence.id + '.json')
const roomDoor = residenceMeta.doors.find((d) => d.name === 'INT_door_dorm')
assert.equal(roomDoor?.y, residenceFloor)
assert.equal(residenceMeta.ramps.length, 2 * (residence.floors - 1))
assert.deepEqual(dorm.campus.offset, [0, residenceFloor, 0])
assert.equal(dorm.campus.rotation, 0)
const bedVisit = destinations.find((s) => s.id === 'class14-dorm')
assert.deepEqual(bedVisit?.view, [
  residence.position[0] + dorm.spawn.x,
  residence.position[2] + dorm.spawn.z,
  dorm.spawn.yaw,
  dorm.spawn.pitch,
  residence.position[1] + residenceFloor,
])
assert.ok(config.places.some((p) => p.id === residence.id))
assert.deepEqual(dorm.bed, { width: 0.9, length: 2 })
assert.ok([...Object.values(dorm.spawn), ...Object.values(dorm.speaker)].every(Number.isFinite))
const meeting = read('data/meeting.json')
assert.equal(meeting.speaker, '蔡老师')
assert.ok(meeting.phrases.length && meeting.phrases.every((line) => typeof line === 'string' && line.trim()))
assert.ok(Object.values(meeting.lectern).every(Number.isFinite))
assert.ok(Object.values(meeting.spawn).every(Number.isFinite))
assert.ok(meeting.gap >= 0.4)
for (const name of ['encourage', 'choices'])
  assert.ok(statSync('public/assets/audio/' + name + '.mp3').size > 1000)

// This actor is generated from the artwork, separately from campus buildings.
const actor = (await io.read('public/assets/actors/meeting.glb')).getRoot()
assert.equal(actor.listTextures().length, 4)
assert.ok(actor.listTextures().every((texture) => texture.getImage()?.length && !texture.getURI()))
const teacher = actor.listNodes().find((n) => n.getName() === 'T01_Library')
assert.deepEqual(
  teacher.listChildren().map((n) => n.getExtras().level),
  [0, 1, 2, 3]
)
for (const level of teacher.listChildren()) {
  let triangles = 0
  const roles = new Set()
  level.traverse((n) => {
    if (!n.getMesh()) return
    const name = n.getExtras().role
    roles.add(name)
    for (const part of n.getMesh().listPrimitives()) {
      const p = part.getAttribute('POSITION')
      assert.ok(part.getMaterial() && p.getCount() > 0 && p.getArray().every(Number.isFinite))
      assert.ok(
        part
          .getIndices()
          .getArray()
          .every((i) => i < p.getCount())
      )
      if (['Face', 'Curls', 'jacket'].includes(name))
        assert.equal(part.getAttribute('NORMAL').getCount(), p.getCount())
      triangles += part.getIndices().getCount() / 3
    }
  })
  for (const name of ['Face', 'Eyes', 'Curls', 'Frame', 'jacket']) assert.ok(roles.has(name))
  assert.ok(!roles.has('red') && !roles.has('blouse'))
  assert.ok(triangles > 0 && triangles <= [25000, 8000, 2500, 800][level.getExtras().level])
}

const studio = (await io.read('public/assets/actors/teacher-library.glb')).getRoot()
const poses = studio.listNodes().find((n) => n.getName() === 'T01_Library')
assert.deepEqual(
  poses.listChildren().map((n) => n.getExtras().level),
  [0, 1, 2, 3]
)
assert.equal(studio.listTextures().length, 4)
assert.ok(studio.listTextures().every((t) => t.getImage()?.length && !t.getURI()))
for (const tier of poses.listChildren()) {
  const roles = new Set()
  tier.traverse((node) => roles.add(node.getExtras().role))
  for (const role of ['blouse', 'jacket', 'red', 'Face', 'Eyes']) assert.ok(roles.has(role), role)
}
