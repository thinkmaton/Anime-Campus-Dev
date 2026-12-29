import { Euler, Group, Mesh, Vector3 } from 'three'
import { fade } from '../atelier/surface'
import { teacherHead, neck } from './portrait'
import { teacherHair } from './hair'
import { blouse } from './blouse'
import { denim } from './denim'
import { red } from './red'
import { jacket } from './jacket'

export const looks = ['blouse', 'jacket', 'red'] as const
export type Look = (typeof looks)[number]
const tailoring = {
  blouse: { tilt: 0.106, turn: -0.058, lean: 0.013 },
  jacket: { tilt: -0.125, turn: 0.066, lean: -0.027 },
  red: { tilt: -0.146, turn: -0.076, lean: -0.084 },
}
// Full 3D rest poses. Head, eyes, frame and earrings share one rigid pivot.
// Let the curls rest on the shoulders while turning the crown with the head.
export function tailor(look: Look) {
  const model = new Group()
  model.name = 'T01_' + look
  const torso = new Group(),
    upper = new Group()
  const { tilt, turn, lean } = tailoring[look]
  torso.name = 'Waist'
  torso.position.y = 0.963
  torso.rotation.z = lean
  upper.position.y = -torso.position.y
  model.add(torso)
  torso.add(upper)
  denim(model, look === 'red')
  if (look === 'blouse') blouse(upper)
  else {
    neck(upper)
    if (look === 'jacket') jacket(upper)
    else red(upper)
  }
  const pivot = new Group()
  pivot.name = 'T01_Head_pose'
  pivot.position.set(0, 1.42, -0.007)
  upper.add(pivot)
  const head = teacherHead(pivot)
  head.position.sub(pivot.position)
  const hair = new Group()
  hair.name = 'T01_Hair'
  upper.add(hair)
  teacherHair(hair, look === 'blouse')
  const rotation = new Euler(0.008, turn, tilt, 'ZXY')
  pivot.rotation.copy(rotation)
  // Seat the jaw closer to the collar. Keep the lower curls on the cloth.
  const drop = look === 'blouse' ? 0.024 : 0.017
  pivot.position.y -= drop
  const local = new Vector3(),
    atRest = new Vector3()
  hair.traverse((m) => {
    if (!(m instanceof Mesh)) return
    const g = m.geometry
    m.updateMatrix()
    const inv = m.matrix.clone().invert()
    for (let i = 0; i < g.attributes.position.count; i++) {
      atRest.fromBufferAttribute(g.attributes.position, i).applyMatrix4(m.matrix)
      const free = fade(1.264, 1.47, atRest.y)
      local.copy(atRest).sub(pivot.position)
      local.y -= drop
      local.applyEuler(rotation).add(pivot.position)
      local.lerp(atRest, 1 - free).applyMatrix4(inv)
      g.attributes.position.setXYZ(i, local.x, local.y, local.z)
    }
    g.computeVertexNormals()
  })
  model.updateMatrixWorld(true)
  return model
}
