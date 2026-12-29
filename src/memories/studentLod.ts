import * as T from 'three'
import levels from '../../data/students/indices.json'

// The same template can appear in the classroom and on the square. Only the
// two compact index streams are baked; vertex data and shared joints remain live.
// Bits 0–2 select the tint, bits 3–5 identify the painted region.
// Bit 6 marks normalized vertex buffers. Only special outfits need a
// second component for the sleeve / trouser stripe angle.
export function encodePaint(source: T.BufferGeometry, vertices?: number[]) {
  const { paintZone, tintSlot } = source.attributes
  const count = vertices?.length ?? paintZone.count
  const size = vertices ? 1 : 2
  const data = new Uint8Array(count * size)
  for (let i = 0; i < count; i++) {
    const k = vertices ? vertices[i] : i
    data[size * i] = (vertices ? 64 : 0) | (paintZone.getX(k) << 3) | tintSlot.getX(k)
    if (!vertices) data[2 * i + 1] = paintZone.getY(k)
  }
  return new T.BufferAttribute(data, size)
}

function unpack(text: string) {
  const data = atob(text),
    values: number[] = []
  let delta = 0,
    shift = 0,
    vertex = 0
  for (let i = 0; i < data.length; i++) {
    const b = data.charCodeAt(i)
    delta |= (b & 127) << shift
    if (b & 128) {
      shift += 7
      continue
    }
    vertex += (delta >>> 1) ^ -(delta & 1)
    values.push(vertex)
    shift = delta = 0
  }
  return new Uint16Array(values)
}

/** Pack once per visible style, keeping head-space positions within ~0.03 mm.
 * Attribute buffers are shared by all levels. Low presets upload the union
 * of vertices used by their own index buffers, not the full studio rig. */
export function studentLevels(key: string, source: T.BufferGeometry, low: boolean) {
  const entry = levels[key as keyof typeof levels]
  if (!entry || source.attributes.position.count !== entry[0] || source.index!.count !== entry[1]) {
    throw new Error('学生部件索引与模型不一致，请运行 npm run generate:crowd。' + key)
  }
  const mid = unpack(entry[2] as string),
    far = unpack(entry[3] as string)
  const indices = low ? [mid, far] : [source.index!.array as Uint16Array, mid, far]
  const vertices: number[] = []
  const table = new Int32Array(source.attributes.position.count).fill(-1)
  for (const index of indices)
    for (let j = 0; j < index.length; j++) {
      const original = index[j]
      if (table[original] === -1) {
        table[original] = vertices.length
        vertices.push(original)
      }
      index[j] = table[original]
    }
  const shared = new T.BufferGeometry()
  const { position, normal, color, uv } = source.attributes
  function pack(a: T.BufferAttribute | T.InterleavedBufferAttribute, f: (x: number, i: number) => number) {
    const out = []
    for (const k of vertices) for (let i = 0; i < a.itemSize; i++) out.push(f(a.getComponent(k, i), i))
    return out
  }
  shared.setAttribute(
    'position',
    new T.Int16BufferAttribute(
      pack(position, (x) => Math.round(32767 * x)),
      3,
      true
    )
  )
  shared.setAttribute(
    'normal',
    new T.Int8BufferAttribute(
      pack(normal, (x) => Math.round(127 * x)),
      3,
      true
    )
  )
  shared.setAttribute(
    'color',
    new T.Uint8BufferAttribute(
      pack(color, (x) => Math.min(255, Math.round(Math.sqrt(x) * 204))),
      3,
      true
    )
  )
  shared.setAttribute(
    'uv',
    new T.Uint16BufferAttribute(
      pack(uv, (x, i) => Math.round((x + i) * 32767.5)),
      2,
      true
    )
  )
  shared.setAttribute('paintZone', encodePaint(source, vertices))
  for (const name of ['blendJoint', 'jointSlot']) {
    const a = source.attributes[name]
    shared.setAttribute(
      name,
      new T.Uint8BufferAttribute(
        pack(a, (x) => x),
        a.itemSize
      )
    )
  }
  return indices.map((index) => {
    const g = new T.BufferGeometry()
    for (const [name, attr] of Object.entries(shared.attributes)) g.setAttribute(name, attr)
    g.setIndex(new T.BufferAttribute(index, 1))
    g.userData.packed = true
    return g
  })
}
