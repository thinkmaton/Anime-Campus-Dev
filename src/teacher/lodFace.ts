import { BufferAttribute, BufferGeometry } from 'three'
import { MeshoptSimplifier } from 'meshoptimizer'

// Keep the original shader inputs, especially the smooth normals used by
// the view-dependent nose stroke. Only referenced vertices enter the GLB.
function compact(source: BufferGeometry, ids: Uint32Array) {
  const g = new BufferGeometry()
  const [remap, count] = MeshoptSimplifier.compactMesh(ids)
  for (const [key, attr] of Object.entries(source.attributes)) {
    const size = attr.itemSize,
      a = new Float32Array(count * size)
    for (let i = 0; i < remap.length; i++) {
      const mapped = remap[i]
      if (mapped >= count) continue
      for (let j = 0; j < size; j++) a[size * mapped + j] = attr.getComponent(i, j)
    }
    g.setAttribute(key, new BufferAttribute(a, size))
  }
  g.name = source.name
  g.setIndex(new BufferAttribute(Uint16Array.from(ids), 1))
  return g
}

// Local millimetres. Hold the lip ridges, tip of the nose and bridge in
// profile. The mole and smile remain painted in the original planar UVs.
function skin(g: BufferGeometry, level: number) {
  const { position: p, uv, normal, color } = g.attributes
  const targets = [3680, 1070, 313, 98]
  const keep = [
    [14, 26, 31, 35, 37, 39, 42, 45, 48, 50, 54, 64, 66, 69, 72, 74, 77, 82, 91, 106],
    [26, 35, 42, 49, 66, 72, 78, 91],
    [35, 49, 66, 72, 91],
    [35, 49, 66, 72],
  ][level]
  const attrs = new Float32Array(p.count * 8)
  const locks = new Uint8Array(p.count)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    if (z > 80 && Math.abs(x) < 0.01 && keep.some((h) => Math.abs(y - h) < 0.81)) locks[i] = 1
    attrs.set(
      [
        uv.getX(i),
        uv.getY(i),
        normal.getX(i),
        normal.getY(i),
        normal.getZ(i),
        color.getX(i),
        color.getY(i),
        color.getZ(i),
      ],
      i * 8
    )
  }
  const [index] = MeshoptSimplifier.simplifyWithAttributes(
    Uint32Array.from(g.index!.array),
    p.array as Float32Array,
    3,
    attrs,
    8,
    [0.08, 0.08, 0.006, 0.006, 0.006, 0.04, 0.04, 0.04],
    locks,
    targets[level] * 3,
    1
  )
  return compact(g, index)
}

// Facial details are tiny disconnected patches. Select entire rows to
// preserve both eyelid contours and the thin tail of each brow.
function steps(total: number, n: number) {
  return Array.from({ length: n + 1 }, (_, i) => Math.round((total * i) / n))
}
export function faceLevel(name: string, geometry: BufferGeometry, level: number): BufferGeometry | null {
  if (name === 'Face') return skin(geometry, level)
  if (name === 'Studs' && level >= 2) return null
  const index: number[] = []
  let offset = 0
  function patch(w: number, h: number, columns: number[], rows: number[], flip = false) {
    for (let j = 1; j < rows.length; j++) {
      const up = (w + 1) * (rows[j] - rows[j - 1])
      const base = offset + rows[j - 1] * (w + 1)
      for (let i = 1; i < columns.length; i++) {
        const a = base + columns[i - 1],
          b = base + columns[i]
        if (flip) index.push(a, b + up, b, a, a + up, b + up)
        else index.push(a, b, b + up, a, b + up, a + up)
      }
    }
    offset += (w + 1) * (h + 1)
  }
  if (name === 'Eye_-1' || name === 'Eye_1') {
    patch(32, 19, steps(32, [14, 8, 5, 3][level]), steps(19, [8, 4, 2, 1][level]), name === 'Eye_-1')
  } else if (name === 'Ear_and_brow') {
    for (const s of [-1, 1]) {
      const around = level === 3 ? [] : steps(32, [16, 10, 6][level])
      patch(32, 18, around, [[0, 8, 11, 14, 16, 18], [0, 13, 18], [0, 18], []][level], s > 0)
      patch(32, 9, around, level === 0 ? [0, 6, 9] : [0, 9], s < 0)
      patch(6, 16, level === 0 ? [0, 2, 3, 5, 6] : [], steps(16, 5)) // inner ear fold
      patch(32, 5, steps(32, [16, 9, 5, 3][level]), [0, 5], s < 0)
    }
  } else if (name === 'Studs') {
    for (let i = 0; i < 2; i++) {
      // Retain the facing half of the pearl. At a distance only the
      // silhouette of the gold setting has any visible thickness.
      patch(16, 8, steps(16, level === 0 ? 8 : 5), level === 0 ? [0, 2, 4, 6, 8] : [0, 4, 8], true)
      patch(16, 8, level === 0 ? [0, 2, 4, 6, 8] : [0, 4, 8], [0, 2, 4, 6, 8], true)
      patch(16, 8, level === 0 ? [0, 2, 4, 6, 8] : [], [0, 4, 8], true)
    }
  } else throw Error('Unexpected portrait mesh: ' + name)
  if (offset !== geometry.attributes.position.count) throw Error('T01 topology changed: ' + name)
  return compact(geometry, Uint32Array.from(index))
}
