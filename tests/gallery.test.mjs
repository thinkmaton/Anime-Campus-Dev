import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'meshoptimizer'
import { partitionClassroom } from '../src/world/gallery.ts'

test('进入 14 班隐藏一楼家具，保留二楼外廊，离开后恢复全部三角形', async () => {
  const data = readFileSync('public/assets/models/senior2-0.glb')
  const { scene } = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), '')
  const mesh = scene.getObjectByName('LOD0_Interior_senior2')
  const { geometry } = mesh
  const original = geometry.index.array.slice()
  const cutoff = JSON.parse(readFileSync('data/class14.json')).campus.offset[1] - 0.22
  const showGallery = partitionClassroom(mesh, cutoff)
  showGallery(true)
  const n = geometry.drawRange.count
  assert.ok(n > 0 && n < original.length && n % 3 === 0)
  // Test positions in metres, including the exporter's quantization transform.
  const indices = geometry.index.array
  const point = new Vector3()
  const above = (i) =>
    point.fromBufferAttribute(geometry.attributes.position, indices[i]).applyMatrix4(mesh.matrix).y >= cutoff
  for (let i = 0; i < indices.length; i += 3) assert.equal(above(i) || above(i + 1) || above(i + 2), i < n)
  showGallery(false)
  assert.equal(geometry.drawRange.count, original.length)
  assert.deepEqual(indices.slice().sort(), original.sort())
})
