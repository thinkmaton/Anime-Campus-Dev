import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Group, PerspectiveCamera } from 'three'
import { runnerImport } from 'vite'
import { crowdVisibility } from '../src/memories/crowdVisibility.ts'

const student = (id, z = 0, x = 0) => ({ id, x, z, yaw: 0, action: 'sing' })
function view(people, low, group = new Group()) {
  const camera = new PerspectiveCamera(60, 1, 0.05, 40)
  const visibility = crowdVisibility(group, people, low)
  function at(z) {
    camera.position.set(0, 1.5, z)
    camera.updateMatrixWorld()
    visibility.refresh(camera)
    return Array.from(visibility.levels)
  }
  return { camera, visibility, at }
}

test('合唱按玩家距离分档，低画质缩小近景和中景范围', () => {
  const people = [student(0), student(1, -1), student(2, -3), student(3, -7)]
  const desktop = view(people, false)
  assert.deepEqual(desktop.at(1), [1, 1, 2, 3])
  assert.equal(desktop.visibility.refresh(desktop.camera), false)
  assert.equal(desktop.visibility.refresh(), true)
  assert.deepEqual([...desktop.visibility.levels], [1, 1, 1, 1])
  assert.deepEqual(view(people, true).at(1), [1, 2, 3, 3])
})

test('视锥之外的同学不占名额，前排按距离优先，等距按名单稳定排序', () => {
  const row = Array.from({ length: 24 }, (_, i) => student(i, -0.01 * (23 - i)))
  const visible = [student(32, 2), student(33, 0, 5), ...row]
  const desktop = view(visible, false).at(1)
  assert.deepEqual(desktop.slice(0, 2), [0, 0])
  assert.deepEqual(desktop.slice(2), [3, 3, ...Array(16).fill(2), ...Array(6).fill(1)])
  const tied = Array.from({ length: 6 }, (_, i) => student(i))
  assert.deepEqual(view(tied, true).at(1), [1, 1, 2, 2, 3, 3])
  assert.deepEqual(view(tied, true).at(2), [2, 2, 2, 2, 3, 3])
})

test('原远景进入近景的第一帧也遵守低画质四人上限', () => {
  // Stepping forward brings the centre pair inside 1.28 m. Four peripheral
  // pupils have an older medium-detail score bonus, but must yield two slots.
  const arc = [
    student(0, -0.54, 1.17),
    student(1, -0.54, -1.17),
    student(2, -1, 0.81),
    student(3, -1, -0.81),
    student(4, -1.24, 0.29),
    student(5, -1.24, -0.29),
  ]
  const { at, visibility, camera } = view(arc, true)
  assert.deepEqual(at(0.35), [2, 2, 2, 2, 3, 3])
  assert.deepEqual(at(0), [3, 3, 2, 2, 1, 1])
  assert.equal(visibility.refresh(camera), false)
})

test('相机在两道分档边界附近往返时保留前一档', () => {
  const sweep = (low, distances) => {
    const { at } = view([student(0)], low)
    return distances.map((z) => at(z)[0])
  }
  const expected = [3, 3, 2, 2, 1, 1, 2, 2, 3]
  assert.deepEqual(sweep(false, [8, 6.2, 5.8, 2.9, 2.7, 3.1, 3.3, 6.4, 6.7]), expected)
  assert.deepEqual(sweep(true, [4, 2.8, 2.6, 1.35, 1.2, 1.45, 1.55, 2.95, 3.1]), expected)
})

test('低画质领唱保留近景，教师单独按距离切换，特殊角色同样受视锥裁剪', () => {
  const people = [{ ...student(48), action: 'lead' }, student(50), student(0), student(1), student(2)]
  const low = view(people, true)
  assert.deepEqual(low.at(1), [1, 1, 1, 1, 2])
  assert.deepEqual(low.at(2.8).slice(0, 2), [1, 1])
  assert.deepEqual(low.at(3.1).slice(0, 2), [1, 3])
  assert.deepEqual(low.at(2.8).slice(0, 2), [1, 3])
  assert.deepEqual(low.at(2.4).slice(0, 2), [1, 1])
  assert.deepEqual(low.at(-2), [0, 0, 0, 0, 0])
  assert.deepEqual(view(people, false).at(9), [1, 1, 3, 3, 3])
})

test('旋转和平移后的班级仍按校园世界坐标裁剪和计算距离', () => {
  const group = new Group()
  group.position.set(5, 4, 7)
  group.rotation.y = Math.PI / 2
  const { camera, visibility } = view(
    [student(0), student(1, -3), student(2, 5), student(3, 0, 6)],
    false,
    group
  )
  camera.position.set(7, 5.5, 7)
  camera.lookAt(5, 5.5, 7)
  camera.updateMatrixWorld()
  visibility.refresh(camera)
  assert.deepEqual([...visibility.levels], [1, 2, 0, 0])
})

test('三场活动中普通男生统一留寸头，女生、教师和领队保留原发型', async () => {
  const { style } = (await runnerImport('./src/memories/actorStyle.ts')).module
  // Freeze the anonymous costume IDs independently of the current haircut.
  // The lead (48) uses his own head and hair geometry.
  const classmates = {
    buzz: [2, 3, 4, 9, 10, 12, 13, 17, 18, 19, 22, 23, 24, 29, 30, 32, 34, 37, 39, 40, 41, 46, 47, 49],
    pony: [0, 1, 8, 15, 26, 31, 36, 42],
    bun: [5, 16, 20, 28, 43],
    bob: [6, 11, 21, 27, 35, 44],
    long: [7, 14, 25, 33, 38, 45],
  }
  for (const [cut, ids] of Object.entries(classmates)) {
    for (const id of ids) {
      for (const action of ['sing', 'meal', 'stretch']) {
        const look = style({ ...student(id), action })
        assert.equal(look.cut, cut, action + ' #' + id)
        assert.equal(look.long, cut !== 'buzz', action + ' #' + id)
      }
    }
  }
  // Old scene-specific overrides must not bring a retired fringe back.
  assert.equal(style({ ...student(4), hair: 'sweep' }).cut, 'buzz')
  const adults = ['bob', 'bob', 'crop', 'crop', 'sweep', 'long']
  for (const [i, cut] of adults.entries()) {
    const id = 50 + i
    assert.equal(style({ ...student(id), action: id === 53 ? 'stretch' : 'meal' }).cut, cut, '#' + id)
  }
})

// Check signed deltas before Uint16 conversion can wrap a corrupt index.
function unpack(code, count, name) {
  const bytes = Buffer.from(code, 'base64')
  assert.equal(bytes.toString('base64'), code, name)
  let delta = 0,
    factor = 1,
    vertex = 0
  const ids = []
  for (const b of bytes) {
    delta += (b & 127) * factor
    if (b & 128) {
      factor *= 128
      assert.ok(factor <= 16384, name + ' 索引差值超长')
      continue
    }
    vertex += delta % 2 ? -(delta + 1) / 2 : delta / 2
    assert.ok(vertex >= 0 && vertex < count, name + ' 顶点越界')
    ids.push(vertex)
    delta = 0
    factor = 1
  }
  assert.equal(factor, 1, name + ' 差值截断')
  assert.equal(ids.length % 3, 0, name + ' 三角形不完整')
  for (let i = 0; i < ids.length; i += 3) {
    const a = ids[i],
      b = ids[i + 1],
      c = ids[i + 2]
    assert.ok(a !== b && b !== c && a !== c, name + ' 三角形顶点重复')
  }
  return ids.length
}

test('学生头型、寸头与四款女生发型、长短袖和其余部件的中远景索引有效', () => {
  const parts = JSON.parse(readFileSync('data/students/indices.json', 'utf8'))
  const required = [
    'head-male',
    'head-female',
    'hands',
    'hands-dining',
    'pants-male-stripes',
    'pants-female-plain',
  ]
  const hair = ['hair-bob', 'hair-bun', 'hair-buzz', 'hair-long', 'hair-pony']
  assert.deepEqual(
    Object.keys(parts)
      .filter((name) => name.startsWith('hair-'))
      .sort(),
    hair
  )
  required.push(...hair)
  for (const top of ['polo', 'jacket', 'blue'])
    for (const length of ['short', 'long']) required.push('shirt-' + top + '-' + length)
  for (const key of required) assert.ok(Object.hasOwn(parts, key), key)
  for (const [key, entry] of Object.entries(parts)) {
    assert.equal(entry.length, 4, key)
    const [vertices, high, medium, far] = entry
    assert.ok(Number.isInteger(vertices) && vertices >= 3 && vertices <= 65536, key)
    assert.ok(Number.isInteger(high) && high > 0 && high % 3 === 0, key)
    const m = unpack(medium, vertices, key + ' 中景')
    const f = unpack(far, vertices, key + ' 远景')
    // Glasses can stay at full detail. Small accessories may disappear.
    assert.ok(high >= m && m >= f, key)
    if (required.includes(key)) assert.ok(high > m && m > f && f > 0, key)
  }
})
