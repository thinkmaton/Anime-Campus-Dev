import * as T from 'three'
import { asset } from '../engine/assets'
import { gameLibrary } from '../teacher/game'
import { meetingLectern } from './actorStyle'
import { meetingTeacher } from './meetingTeacher'

// Loaded only after choosing the meeting. Nobody in the seated cast
// shares the speaker's track or her facial animation uniforms.
export async function speaker(low: boolean) {
  const response = await fetch(asset('actors/meeting.glb'))
  if (!response.ok) throw Error('班会人物载入失败')
  const library = await gameLibrary(await response.arrayBuffer())
  library.change('jacket', 0)
  const animate = meetingTeacher(library.model, low)
  const node = new T.Group()
  const { x, z, yaw } = meetingLectern
  node.name = 'NPC_T01'
  node.position.set(x, 0, z)
  node.rotation.y = yaw
  node.add(library.model)
  const patch = new T.CircleGeometry(1, 18).rotateX(-Math.PI / 2)
  const color = new Float32Array(patch.attributes.position.count * 4)
  color.set([1, 1, 1, 0.54])
  patch.setAttribute('color', new T.BufferAttribute(color, 4))
  const shadow = new T.Mesh(
    patch,
    new T.MeshBasicMaterial({ color: 0x433853, transparent: true, depthWrite: false, vertexColors: true })
  )
  shadow.scale.set(0.42, 1, 0.28)
  shadow.position.set(0, 0.012, 0.036)
  node.add(shadow)
  let voice = 0
  return {
    node,
    box: { x, z, y: 0.84, w: 0.54, d: 0.48, h: 1.68 },
    update(time: number, level: number, eye: T.Vector3) {
      voice = level
      const distance = Math.hypot(eye.x - x, eye.z - z)
      library.update('jacket', distance * (low ? 1.45 : 1))
      animate(time, voice, library.level)
    },
    stats: () => ({ level: library.level, mouth: voice }),
  }
}
