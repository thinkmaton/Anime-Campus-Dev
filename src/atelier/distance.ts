import * as T from 'three'
import { MeshoptSimplifier } from 'meshoptimizer'

// Mid and distant budgets. Preserve the small eye patches, thinning the
// hidden surfaces of each part independently so the face cannot consume
// the entire simplification budget. Keep only the silhouette of accessories far away.
const targets: Record<string, [number, number]> = {
  Face: [550, 190],
  'Eye_-1': [65, 24],
  Eye_1: [65, 24],
  Brow_ear_and_highlights: [95, 24],
  Hair: [710, 285],
  Seabreeze_ribbon: [100, 16],
  Jasmine_barrette: [70, 12],
  Uniform_Navy_track_pants: [345, 132],
  Uniform_Trainer_R: [122, 38],
  Uniform_Trainer_L: [122, 38],
  Polo_and_Journal: [995, 418],
}
function tier(source: T.BufferGeometry, limit: number, name: string) {
  const pos = source.getAttribute('position')
  const uv = source.getAttribute('uv')
  const color = source.getAttribute('color')
  const attributes = new Float32Array(pos.count * 5)
  const lock = new Uint8Array(pos.count)
  for (let i = 0; i < pos.count; i++) {
    attributes.set([uv.getX(i), uv.getY(i), color.getX(i), color.getY(i), color.getZ(i)], 5 * i)
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i)
    // Retain a few landmarks at the fringe and the hand's contact with the book.
    if (name === 'Hair') {
      if (y > 92 && y <= 121 && z > 88) lock[i] = 1
      if (Math.abs(uv.getX(i) - 0.97) < 0.0001 && y < 181 && z < 61 && i % 2 === 0) lock[i] = 1
    }
    if (name === 'Polo_and_Journal') {
      if (x > 0.055 && x < 0.102 && z > 0.137 && y > 1.025 && y < 1.095 && i % 4 === 0) lock[i] = 1
      if (x > 0 && x < 0.06 && z > 0.144 && y > 1.086 && y < 1.143 && i % 3 === 0) lock[i] = 1
    }
  }
  const [indices] = MeshoptSimplifier.simplifyWithAttributes(
    Uint32Array.from(source.index!.array),
    pos.array as Float32Array,
    3,
    attributes,
    5,
    [0.04, 0.04, 0.023, 0.023, 0.023],
    lock,
    limit * 3,
    1,
    ['Prune']
  )
  const reduced = new T.BufferGeometry()
  for (const [name, attr] of Object.entries(source.attributes)) reduced.setAttribute(name, attr)
  reduced.setIndex(new T.Uint16BufferAttribute(indices, 1))
  return reduced
}

type Seat = { x: number; z: number; yaw: number }
type Level = {
  triangles: number
  draws: T.InstancedMesh[]
  slots: number[]
}
/** Static preview crowd. Build the reduced index buffers once per unique
 * geometry. Only assign instance matrices when the observer crosses a band. */
export async function previewCrowd(model: T.Group, seats: Seat[]) {
  await MeshoptSimplifier.ready
  const root = new T.Group()
  model.updateMatrixWorld(true)
  const capacity = [2, 10, seats.length]
  const levels: Level[] = capacity.map(() => ({ triangles: 0, draws: [], slots: [] }))
  const parts: T.Mesh[] = []
  model.traverse((o) => {
    if (o instanceof T.Mesh) parts.push(o)
  })
  const local = parts.map((part) => part.matrixWorld.clone())
  const shared = new Map<T.BufferGeometry, T.BufferGeometry[]>()
  const positions = seats.map((s) => new T.Matrix4().makeRotationY(s.yaw).setPosition(s.x, 0, s.z))
  const tmp = new T.Matrix4()
  const order = seats.map((_, i) => ({ i, d: 0 }))
  const assigned = new Int8Array(seats.length).fill(-1)
  let reducedIndexBytes = 0
  for (const [j, part] of parts.entries()) {
    let meshes = shared.get(part.geometry)
    if (!meshes) {
      meshes = [part.geometry]
      for (const budget of targets[part.name]) {
        const reduced = tier(part.geometry, budget, part.name)
        reducedIndexBytes += reduced.index!.array.byteLength
        meshes.push(reduced)
      }
      shared.set(part.geometry, meshes)
    }
    for (const [k, geometry] of meshes.entries()) {
      const level = levels[k]
      const draw = new T.InstancedMesh(geometry, part.material, Math.min(capacity[k], seats.length))
      draw.userData.part = j
      draw.name = 'LOD' + (k + 1) + '_' + part.name
      // The comparison submits every seat, including those behind another student.
      draw.frustumCulled = false
      level.triangles += geometry.index!.count / 3
      level.draws.push(draw)
      root.add(draw)
    }
  }
  function update(x: number, z: number) {
    for (const row of order) {
      const s = seats[row.i]
      row.d = (s.x - x) ** 2 + (s.z - z) ** 2
    }
    order.sort((a, b) => a.d - b.d || a.i - b.i)
    let changed = false,
      near = 0,
      mid = 0
    for (const { i, d } of order) {
      let next = 2
      if (d < 1.6 ** 2 && near < capacity[0]) {
        next = 0
        near++
      } else if (d < 3.4 ** 2 && mid < capacity[1]) {
        next = 1
        mid++
      }
      if (assigned[i] !== next) {
        changed = true
        assigned[i] = next
      }
    }
    if (!changed) return
    for (const level of levels) level.slots.length = 0
    assigned.forEach((k, i) => levels[k].slots.push(i))
    for (const { draws, slots } of levels)
      for (const draw of draws) {
        draw.count = slots.length
        draw.visible = slots.length > 0
        slots.forEach((i, k) =>
          draw.setMatrixAt(k, tmp.multiplyMatrices(positions[i], local[draw.userData.part]))
        )
        draw.instanceMatrix.needsUpdate = true
      }
  }
  return {
    root,
    levels,
    update,
    reducedIndexBytes,
    dispose() {
      root.removeFromParent()
      for (const level of levels) for (const draw of level.draws) draw.dispose()
      for (const meshes of shared.values()) for (const geometry of meshes.slice(1)) geometry.dispose()
    },
  }
}
