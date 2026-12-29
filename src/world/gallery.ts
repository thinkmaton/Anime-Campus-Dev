import * as T from 'three'

// The academy GLB packs downstairs desks and upstairs gallery fittings in
// one draw. Keep the latter at the front of the index buffer so the opaque
// slab under Class 14 can hide the furniture without hiding the corridor.
export function partitionClassroom(mesh: T.Mesh, cutoff: number) {
  const g = mesh.geometry,
    index = g.index
  if (!index) return
  mesh.updateMatrix()
  const point = new T.Vector3()
  const pos = g.attributes.position
  const above = Array.from(
    { length: pos.count },
    (_, i) => point.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrix).y >= cutoff
  )
  const upper: number[] = [],
    lower: number[] = []
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i),
      b = index.getX(i + 1),
      c = index.getX(i + 2)
    const side = above[a] || above[b] || above[c] ? upper : lower
    side.push(a, b, c)
  }
  index.array.set(upper)
  index.array.set(lower, upper.length)
  index.needsUpdate = true
  return (inClass: boolean) => g.setDrawRange(0, inClass ? upper.length : index.count)
}
