import * as T from 'three'
import { animateTeacherMaterial } from './meetingTeacherMaterial'

const { sin } = Math
const ease = T.MathUtils.smoothstep
// A short downward lid stroke, then a slower return. The second blink in a
// pair is lighter. The breathing / looking cycle is independent of the audio.
function blink(time: number, at: number) {
  const t = time - at
  return ease(t, 0, 0.067) * (1 - ease(t, 0.09, 0.205))
}

/**
 * T01's head is in local millimetres. The baked book, jacket and curls
 * are in metres. The two transforms below let the hands follow the chest,
 * the glasses follow the head, and the curl ends settle on the shoulders.
 * The LOD loader picks the visible tier before calling this update.
 */
export function meetingTeacher(root: T.Group, low: boolean) {
  const chest = new T.Matrix4(),
    turn = new T.Matrix4(),
    expression = new T.Vector4()
  const pose = new T.Matrix4(),
    headPose = new T.Matrix4(),
    axis = new T.Euler()
  const levels: T.Object3D[] = []
  const seen = new Set<T.Material>()
  let found = false
  root.traverse((n) => {
    if (!(n instanceof T.Mesh)) return
    const role = n.userData.role
    if (role === 'jacket' && !found) {
      pose.fromArray(n.userData.pivot)
      found = true
    }
    if (role === 'Face') {
      const head = n.parent!
      levels[head.parent!.userData.level] = head
    }
    // Some GLB optimizers strip normals from unlit surfaces. The face
    // contour and hair highlights still need those normals in this scene.
    if ((role === 'Face' || role === 'Curls') && !n.geometry.attributes.normal)
      n.geometry.computeVertexNormals()
    if (seen.has(n.material)) return
    seen.add(n.material)
    if (low && n.material.map) n.material.map.anisotropy = 2
    animateTeacherMaterial(n.material, role, expression, chest, turn)
  })
  if (!found || !levels.length) throw Error('缺少班会角色姿态')
  function update(time: number, voice: number, level: number) {
    const t = Math.max(time, 0)
    // The precomputed short-term energy controls articulation. Varying the
    // lip spread and jaw travel keeps vowels distinct at similar volumes.
    const intensity = ease(voice, 0.02, 0.87)
    const jaw = intensity * (0.81 + 0.14 * sin(t * 23.7) + 0.05 * sin(t * 13.1 + 0.8))
    const roundness = intensity * (0.53 + 0.3 * sin(t * 11.5 + 0.3) + 0.16 * sin(t * 21.65))
    const cycle = t % 14.5
    const shut =
      blink(cycle, 2.22) +
      blink(cycle, 5.41) +
      0.76 * blink(cycle, 5.73) +
      blink(cycle, 10.09) +
      blink(cycle, 13.56)
    const breath = sin(2.53 * t + 0.6 * sin(0.74 * t))
    const emphasis = 0.47 * sin(4.17 * t) + 0.29 * sin(6.263 * t) + 0.24 * sin(2.5 * t)
    // Small glances lead the slower sweep across the room.
    const gaze = 0.62 * sin(t * 1.07 + 0.15) + 0.23 * sin(t * 1.97 + 0.34) + 0.13 * sin(t * 4.93)
    expression.set(jaw, roundness, shut, gaze)
    const scan = 0.65 * sin(t * 1.07 - 0.4) + 0.35 * sin(t * 0.637 + 0.36)
    const sway = 0.008 * sin(t * 1.43) + 0.005 * sin(t * 0.64 + 0.4)
    const yaw = 0.059 * scan
    chest.makeRotationFromEuler(axis.set(0.011 * breath + 0.008 * emphasis, yaw, sway, 'YXZ'))
    const r = chest.elements
    chest.setPosition(-0.97 * r[4], 0.97 * (1 - r[5]) + 0.0031 * breath, -0.97 * r[6])
    turn.makeRotationFromEuler(
      axis.set(
        0.051 + 0.055 * emphasis + 0.008 * intensity,
        0.21 * scan - 0.043,
        0.078 + 0.038 * sin(t * 1.18 + 1.2),
        'YXZ'
      )
    )
    const h = turn.elements
    turn.setPosition(-1.445 * h[4], 1.445 * (1 - h[5]), -1.445 * h[6])
    headPose.multiplyMatrices(chest, turn).multiply(pose)
    const head = levels[level]
    headPose.decompose(head.position, head.quaternion, head.scale)
  }
  return update
}
