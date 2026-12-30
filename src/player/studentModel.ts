import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { prepareCast, type Actor } from '../memories/actors'
import { installCrowd, type Pose } from '../memories/crowdRenderer'
import type { BallGesture } from './avatar'
import type { Gender } from '../online/client'
import { Stride, type Travel } from './stride'

const outfits: Actor[] = [
  {
    id: 4,
    x: 0,
    z: 0,
    yaw: Math.PI,
    action: 'stretch',
    height: 1.75,
    glasses: false,
    outfit: 'polo',
    longSleeve: false,
  },
  {
    id: 0,
    x: 0,
    z: 0,
    yaw: Math.PI,
    action: 'stretch',
    height: 1.64,
    glasses: false,
    outfit: 'blue',
    longSleeve: true,
  },
]

function gait(pose: Pose) {
  const joint = (name: string, side = 0) => pose.bones.filter((b) => b.name === name)[side]
  const hips = joint('Pelvis'),
    spine = joint('Spine'),
    neck = joint('Neck'),
    head = joint('HeadPivot'),
    eyes = joint('Eyes')
  // The seat height is in world space. Keep the same pelvis clearance
  // for both student heights, as in the seated classroom rig.
  const seatedLift = 0.44 / pose.bones[0].scale.y - 0.44
  const limbs = [-1, 1].map((d, i) => ({
    d,
    thigh: joint('Thigh', i),
    shin: joint('Knee', i),
    knee: joint('KneeCrease', i),
    foot: joint('Shoe', i),
    shoulder: joint('Shoulder', i),
    arm: joint('Sleeve', i),
    elbow: joint('SleeveCrease', i),
    fore: joint('Elbow', i),
    hand: joint('Hand', i),
  }))
  const axis = new T.Vector3(),
    down = new T.Vector3(0, -1, 0),
    forward = new T.Vector3(0, 0, 1)
  function segment(b: T.Bone, end: T.Vector3, length: number) {
    axis.subVectors(end, b.position)
    b.scale.y = axis.length() / length
    b.quaternion.setFromUnitVectors(down, axis.normalize())
  }
  return (
    time: number,
    stride: Stride,
    grounded: boolean,
    crouch: number,
    sit: number,
    gesture?: BallGesture
  ) => {
    const { walk, run, swing, hip, side, support } = stride
    const bend = 0.42 * crouch + (0.092 * walk + 0.225 * run) * (1 - 0.6 * Math.abs(side)) + 0.05 * sit
    hips.position.set(0.009 * swing + 0.031 * support, hip + seatedLift * sit, -0.086 * crouch)
    // Roll the waistband above the advancing thigh as the knee lifts.
    hips.rotation.set(-0.08 * walk - 0.22 * run, -(0.041 + 0.059 * run) * swing, 0)
    hips.scale.z = 1 + 0.08 * walk + 0.109 * run
    spine.position.copy(hips.position)
    spine.rotation.set(
      0.02 + bend + 0.006 * Math.cos(time * 2.8),
      (0.121 + 0.118 * run) * swing,
      -0.024 * swing - side * (0.055 + 0.075 * run) + 0.04 * support,
      'YXZ'
    )
    neck.rotation.x = -bend * 0.32
    head.rotation.set(-bend * 0.63, 0.012 * Math.sin(time * 1.35) - (0.08 + 0.1 * run) * swing, 0.014 * swing)
    pose.blink = eyes.scale.y =
      0.065 + 0.935 * T.MathUtils.smoothstep(Math.abs((time % 3.82) - 2.4), 0.015, 0.102)
    pose.smile = 0.25
    pose.gazeX = 0.06 * Math.sin(time * 2.2)
    pose.hairX = 0.8 * swing
    pose.hairZ = grounded ? (0.29 * walk + 0.5 * run) * Math.sin(stride.phase * 4 * Math.PI) : 0.84
    for (let i = 0; i < limbs.length; i++) {
      const { d, thigh, shin, knee, foot, shoulder, arm, fore, elbow, hand } = limbs[i]
      const target = stride.feet[i]
      foot.position.set(target.x, target.y, target.z)
      foot.rotation.set(target.pitch, 0.033 * d, 0)
      thigh.position
        .set(0.074 * d, 0, 0)
        .applyQuaternion(hips.quaternion)
        .add(hips.position)
      axis.subVectors(foot.position, thigh.position)
      const reach = axis.length()
      axis.normalize()
      // Two-link solve bends the knees forward while keeping the soles
      // on their separate stance paths, even for the low poses.
      const offset = Math.sqrt(Math.max(0.0001, 0.41 ** 2 - reach ** 2 * 0.25))
      shin.position.lerpVectors(thigh.position, foot.position, 0.5)
      shin.position.y += axis.z * offset
      shin.position.z -= axis.y * offset
      segment(thigh, shin.position, 0.432)
      segment(shin, foot.position, 0.4)
      knee.position.copy(shin.position)
      knee.quaternion.slerpQuaternions(thigh.quaternion, shin.quaternion, 0.5)
      // The shirt and shoulder seam follow the torso. Sleeve and knee
      // creases have their own joints in the standard student wardrobe.
      shoulder.position
        .set(0.18 * d, 0.411, 0.001)
        .multiply(spine.scale)
        .applyQuaternion(spine.quaternion)
        .add(spine.position)
      shoulder.quaternion.copy(spine.quaternion)
      arm.position.copy(shoulder.position)
      const angle = target.arm
      const bounce = gesture?.bounce ?? -1
      const dribble = bounce >= 0 && d < 0
      const raise = gesture?.release ?? 0
      const upperAngle = dribble ? -0.22 : T.MathUtils.lerp(angle, -2.27, raise)
      const spread = 0.126 + 0.093 * run + 0.16 * Math.abs(side) - 0.085 * d * support
      arm.rotation.set(upperAngle, 0, d * (dribble ? 0.38 : spread))
      fore.position.set(0, -0.29, 0).applyQuaternion(arm.quaternion).add(arm.position)
      // Pivot the forearms inward to rest the hands on the lap when seated.
      const natural = angle - 0.21 - 0.42 * walk - 0.86 * run - 0.53 * crouch - 1.04 * sit
      const foreAngle = dribble ? -0.89 - 1.6 * bounce ** 3 : T.MathUtils.lerp(natural, -2.53, raise)
      fore.rotation.set(foreAngle, 0, dribble ? -0.14 : -d * (0.025 + run * 0.2 + sit * 0.31))
      elbow.position.copy(fore.position)
      elbow.quaternion.slerpQuaternions(arm.quaternion, fore.quaternion, 0.5)
      axis.copy(down).applyQuaternion(fore.quaternion)
      hand.position.copy(fore.position).addScaledVector(axis, 0.282)
      hand.quaternion.setFromUnitVectors(forward, axis)
      if (!dribble && !raise) hand.rotateZ(-d * (0.92 * run + 0.25 * walk))
    }
  }
}

// Build precisely the two standard NPC outfits. Share the same painted atlas,
// merge their body parts per LOD, and keep one private pose row per player.
function wardrobe() {
  const { wardrobe, poses, styles } = prepareCast(outfits, false)
  const parts = new Map(Array.from(wardrobe.parts, ([key, value]) => [key, value.students]))
  const stage = new T.Group()
  const crowd = installCrowd(stage, outfits, wardrobe, poses, styles)
  crowd.prepare()
  const meshes = stage.children as T.InstancedMesh<T.BufferGeometry, T.MeshLambertMaterial>[]
  const base = meshes[0].material
  const table = meshes[0].userData.poseAtlas as T.DataTexture
  const models = poses.map((pose, i) => {
    const layers = [1, 2, 3].map((level) => {
      const pieces = meshes.filter((m) => {
        const match = m.name.match(/^NPC_(.+)_([123])$/)
        return match && Number(match[2]) === level && parts.get(match[1])?.includes(i)
      })
      const geometry = mergeGeometries(pieces.map((m) => m.geometry.deleteAttribute('student')))
      geometry.setAttribute(
        'student',
        new T.Uint8BufferAttribute(new Uint8Array(geometry.attributes.position.count), 1)
      )
      geometry.boundingSphere = new T.Sphere(new T.Vector3(0, 0.9, 0), 1.2)
      return geometry
    })
    return { layers, gait: gait(pose) }
  })
  for (const mesh of meshes) {
    mesh.geometry.dispose()
    mesh.dispose()
  }
  stage.clear()
  const patch = new T.CircleGeometry(0.375, 18).rotateX(-Math.PI / 2)
  const rgba = new Float32Array(patch.attributes.position.count * 4)
  rgba.set([1, 1, 1, 0.41])
  patch.setAttribute('color', new T.BufferAttribute(rgba, 4))
  const shade = new T.MeshBasicMaterial({
    color: 0x314369,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
  })
  return {
    base,
    models,
    table,
    patch,
    shade,
    upload: crowd.upload,
    dispose() {
      for (const model of models) for (const layer of model.layers) layer.dispose()
      base.map?.dispose()
      base.dispose()
      patch.dispose()
      shade.dispose()
    },
  }
}

let shared: ReturnType<typeof wardrobe> | undefined
let users = 0

export function createModel(root: T.Group, gender: Gender) {
  const cache = (shared ??= wardrobe())
  users++
  const index = gender === 'female' ? 1 : 0
  const model = cache.models[index]
  const { width, data } = cache.table.image
  const row = (data as Float32Array).subarray(index * width * 4, (index + 1) * width * 4)
  const pixels = new Float32Array(row.length)
  const pose = new T.DataTexture(pixels, width, 1, T.RGBAFormat, T.FloatType)
  const material = cache.base.clone()
  material.onBeforeCompile = (shader, renderer) => {
    cache.base.onBeforeCompile(shader, renderer)
    shader.uniforms.poseAtlas.value = pose
  }
  const body = new T.LOD()
  body.name = 'Student_' + gender
  model.layers.forEach((layer, i) => body.addLevel(new T.Mesh(layer, material), [0, 5.5, 13][i], 0.12))
  const shadow = new T.Mesh(cache.patch, cache.shade)
  shadow.scale.z = 0.66
  shadow.position.y = 0.06
  root.add(body, shadow)
  const stride = new Stride()
  let time = 0
  function move(
    speed: number,
    grounded: boolean,
    dt: number,
    crouch = 0,
    sit = 0,
    gesture?: BallGesture,
    travel?: Travel
  ) {
    time += dt
    stride.update(speed, grounded, dt, crouch, sit, travel, root.rotation.y)
    model.gait(time, stride, grounded, crouch, sit, gesture)
    cache.upload()
    pixels.set(row)
    pose.needsUpdate = true
    shadow.visible = grounded
    shadow.position.z = -0.43 * sit
    const spread = stride.feet[1].x - stride.feet[0].x
    shadow.scale.set(
      (stride.airborne ? 0.8 : 1) + Math.max(0, spread - 0.2),
      1,
      stride.airborne ? 0.52 : 0.66
    )
  }
  move(0, true, 0)
  return {
    move,
    dispose() {
      root.remove(body, shadow)
      pose.dispose()
      material.dispose()
      if (--users === 0) {
        cache.dispose()
        shared = undefined
      }
    },
  }
}
