import { encodePaint, studentLevels } from './studentLod'
import * as T from 'three'
import { Crowd, type Joint } from './actorMesh'
import { crowdMaterial } from './crowdMaterial'
import { crowdVisibility } from './crowdVisibility'
import { eyeType } from './actorHead'
import type { Actor, Style } from './actorStyle'

export class Pose {
  readonly bones: Joint[] = []
  gazeX = 0
  gazeY = 0
  blink = 1
  jaw = 0
  brows = 0
  smile = 0
  hairX = 0
  hairZ = 0
  joint(name: string, parent?: Joint, bindY = 0) {
    const bone = Object.assign(new T.Bone(), { slot: this.bones.length, bindY })
    bone.name = name
    parent?.add(bone)
    this.bones.push(bone)
    return bone
  }
}

type Part = { model: Crowd; students: number[] }
export const hairBase = 0x403543
const reference = new T.Color(hairBase)

// Local joint indices have the same meaning on every student. They never
// include a student offset. Cloth/skin/prop topology is built only on a miss.
export class Wardrobe {
  readonly parts = new Map<string, Part>()
  constructor(readonly low: boolean) {}
  use(key: string, person: number, style: Style, emit: (model: Crowd) => void) {
    let part = this.parts.get(key)
    if (!part) {
      const model = new Crowd(key.startsWith('featured-') && this.low)
      model.skin = style.skin
      emit(model)
      part = { model, students: [] }
      this.parts.set(key, part)
    }
    part.students.push(person)
  }
}

export function installCrowd(
  group: T.Group,
  specs: Actor[],
  wardrobe: Wardrobe,
  poses: Pose[],
  styles: Style[]
) {
  // Each row starts with two tint texels, then three RGBA texels per
  // joint. Store affine 3x4 transforms in parent space less root translation.
  const width = 4 + 3 * poses.reduce((max, p) => Math.max(max, p.bones.length), 0)
  const pixels = new Float32Array(width * 4 * specs.length)
  const atlas = new T.DataTexture(pixels, width, specs.length, T.RGBAFormat, T.FloatType)
  atlas.name = 'NPC_PosePalette'
  const material = crowdMaterial(atlas)
  const visibility = crowdVisibility(group, specs, wardrobe.low)
  const t = new T.Color()
  styles.forEach((s, i) => {
    const row = i * width * 4
    t.setHex(s.skin).toArray(pixels, row)
    pixels[row + 3] = (eyeType(s, specs[i].action === 'lead') * 160) / 1024
    t.setHex(s.hue)
    pixels[row + 7] = Math.sin(s.i * 3.71)
    pixels[row + 4] = t.r / reference.r
    pixels[row + 5] = t.g / reference.g
    pixels[row + 6] = t.b / reference.b
  })
  const placement = new T.Matrix4()
  const batches: Array<() => void> = []
  function attach(key: string, geometry: T.BufferGeometry, students: number[], lod: number) {
    const mesh = new T.InstancedMesh(geometry, material, students.length)
    mesh.name = 'NPC_' + key + '_' + lod
    mesh.userData.poseAtlas = atlas
    mesh.frustumCulled = false
    const row = new T.InstancedBufferAttribute(new Uint16Array(students.length), 1)
    geometry.setAttribute('student', row)
    group.add(mesh)
    let initialized = false
    batches.push(() => {
      let count = 0,
        dirty = false
      for (const i of students) {
        const current = visibility.levels[i]
        if (current !== lod && !(current === 1 && lod === 2 && geometry.userData.includesNear)) continue
        if (count >= mesh.count || row.array[count] !== i || !initialized) {
          const a = specs[i]
          row.array[count] = i
          mesh.setMatrixAt(count, placement.makeTranslation(a.x, a.y ?? 0, a.z))
          dirty = true
        }
        count++
      }
      mesh.count = count
      mesh.visible = count > 0
      if (dirty) {
        initialized = true
        row.needsUpdate = mesh.instanceMatrix.needsUpdate = true
      }
    })
  }
  for (const [key, { model, students }] of wardrobe.parts) {
    const fine = model.geometry()
    if (!key.startsWith('featured-')) {
      // On phones keep the fine face and hair when standing close. The
      // shirt and trouser batches reuse a single medium-detail draw.
      const compact = wardrobe.low && !key.startsWith('head-') && !key.startsWith('hair-')
      const variants = studentLevels(key, fine, compact)
      variants.forEach((g, k) => {
        g.userData.includesNear = compact
        if (g.index!.count) attach(key, g, students, k + (compact ? 2 : 1))
      })
      fine.dispose()
      continue
    }
    fine.setAttribute('paintZone', encodePaint(fine))
    fine.deleteAttribute('tintSlot')
    if (model.low && students.some((i) => specs[i].action !== 'lead')) {
      const far = new T.BufferGeometry()
      for (const [name, attribute] of Object.entries(fine.attributes)) far.setAttribute(name, attribute)
      far.setIndex(model.coarse)
      attach(key, far, students, 3)
    }
    attach(key, fine, students, 1)
  }
  // Closing this area releases the atlas via the one shared material.
  // The templates' temporary arrays are not retained for the lifetime of the class.
  wardrobe.parts.clear()
  const roots = poses.map((p) => p.bones[0])
  return {
    roots,
    prepare(camera?: T.Camera) {
      if (visibility.refresh(camera)) for (const refresh of batches) refresh()
      return visibility.levels
    },
    upload() {
      let changed = false
      for (let i = 0; i < poses.length; i++) {
        // Even off-camera pupils project shadows on the square.
        if (!visibility.levels[i] && specs[i].action !== 'stretch') continue
        const root = roots[i]
        root.updateMatrixWorld(true)
        if (!visibility.levels[i]) continue
        changed = true
        const pose = poses[i]
        let k = i * width * 4 + 8
        // Continuous gaze and inertia occupy the last two texels. Keeping
        // them separate preserves the layout shared by each joint slot.
        const live = (i + 1) * width * 4 - 8
        pixels[live] = pose.gazeX
        pixels[live + 1] = pose.gazeY
        pixels[live + 2] = pose.blink
        pixels[live + 3] = pose.jaw
        pixels[live + 4] = pose.hairX
        pixels[live + 5] = pose.hairZ
        pixels[live + 6] = pose.brows
        pixels[live + 7] = pose.smile
        const origin = root.position
        for (const joint of poses[i].bones) {
          const e = joint.matrixWorld.elements,
            y = joint.bindY
          pixels[k++] = e[0]
          pixels[k++] = e[4]
          pixels[k++] = e[8]
          pixels[k++] = e[12] - origin.x - e[4] * y
          pixels[k++] = e[1]
          pixels[k++] = e[5]
          pixels[k++] = e[9]
          pixels[k++] = e[13] - origin.y - e[5] * y
          pixels[k++] = e[2]
          pixels[k++] = e[6]
          pixels[k++] = e[10]
          pixels[k++] = e[14] - origin.z - e[6] * y
        }
      }
      if (changed) atlas.needsUpdate = true
    },
  }
}
