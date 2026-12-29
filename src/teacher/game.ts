// This module consumes the baked GLB. It can be loaded without the studio,
// original surfaces, simplifier, or any private reference images.
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
type Look = 'blouse' | 'jacket' | 'red'

const looks: Look[] = ['blouse', 'jacket', 'red']
const limits = [2.8, 7, 17]

// Hysteresis keeps small head movements from toggling an entire outfit.
export function detailAt(metres: number, previous = -1) {
  let level = 0
  while (level < limits.length && metres > limits[level] * (previous <= level && previous >= 0 ? 1.08 : 1))
    level++
  return level
}

export async function gameLibrary(data: ArrayBuffer) {
  const file = await new GLTFLoader().parseAsync(data, '')
  const model = file.scene
  const tiers = model.getObjectByName('T01_Library')!.children.map((group) => {
    const meshes = new Map<string, T.Mesh>()
    group.traverse((o) => {
      if (!(o instanceof T.Mesh)) return
      const role = o.userData.role
      o.name = role
      if (role === 'Lens' || role === 'Eyes') {
        o.renderOrder = role === 'Lens' ? 2 : 1
        o.material.depthWrite = false
        o.material.forceSinglePass = true
        if (role === 'Eyes') o.material.alphaTest = 0.06
      }
      if (role === 'Curls') o.material.name = 'Midnight plum'
      if (o.material.map) o.material.map.anisotropy = 4
      meshes.set(role, o)
    })
    const head = meshes.get('Face')!.parent!
    const weights = meshes.get('Curls')!.morphTargetInfluences
    const poses = looks.map((id) =>
      meshes.has(id) ? new T.Matrix4().fromArray(meshes.get(id)!.userData.pivot) : null
    )
    return { group, meshes, head, weights, poses }
  })
  if (tiers.length !== 4 || tiers.some(({ group }, i) => group.userData.level !== i))
    throw Error('Invalid T01 LOD library')
  let current = -1,
    active: Look | undefined,
    triangles = 0
  function change(look: Look, level: number) {
    if (look === active && level === current) return false
    const k = looks.indexOf(look)
    if (k < 0 || !tiers[level]?.poses[k]) throw Error('Unknown T01 variant')
    current = level
    active = look
    for (const [i, { group }] of tiers.entries()) group.visible = i === level
    const { poses, meshes, head, weights, group } = tiers[level]
    poses[k]!.decompose(head.position, head.quaternion, head.scale)
    for (const id of looks) {
      const outfit = meshes.get(id)
      if (outfit) outfit.visible = id === look
    }
    if (weights) {
      weights[0] = +(k === 1)
      weights[1] = +(k === 2)
    }
    triangles = 0
    group.traverseVisible((o) => {
      if (o instanceof T.Mesh) triangles += o.geometry.index!.count / 3
    })
    return true
  }
  // Share the one instance of the studio's optional face shader across
  // levels, including when a viewer replaces the first unlit material.
  function shareFace() {
    const mat = tiers[0].meshes.get('Face')!.material
    for (const tier of tiers) tier.meshes.get('Face')!.material = mat
  }
  function dispose() {
    const items = new Set<T.BufferGeometry | T.Material | T.Texture>()
    model.traverse((m) => {
      if (!(m instanceof T.Mesh)) return
      items.add(m.geometry)
      items.add(m.material)
      if (m.material.map) items.add(m.material.map)
    })
    model.removeFromParent()
    items.forEach((r) => r.dispose())
  }
  function update(look: Look, metres: number) {
    return change(look, detailAt(metres, current))
  }
  change(tiers[0].poses[0] ? 'blouse' : 'jacket', 0)
  return {
    model,
    change,
    update,
    dispose,
    shareFace,
    get level() {
      return current
    },
    get triangles() {
      return triangles
    },
  }
}
export type Library = Awaited<ReturnType<typeof gameLibrary>>
