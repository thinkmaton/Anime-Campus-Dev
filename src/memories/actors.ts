import { deskPose } from './deskPose'
import { manner, Motion } from './motion'
import { hairBase, installCrowd, Pose, Wardrobe } from './crowdRenderer'
import { hair } from './actorHair'
import { studentFace, eyeHeight, lipHeight, lipDepth } from './studentFace'
import { studentHair } from './studentHair'
import { studentShirt, studentSleeves } from './studentShirt'
import { studentTrousers } from './studentPants'
import { singerHair } from './soloistHair'
import * as T from 'three'
import { meetingLectern, style, type Actor } from './actorStyle'
import type { Crowd, Joint } from './actorMesh'
import { portrait, frames } from './actorHead'
import { singerStyle, singerPose, singerFabric, cue, plant } from './soloist'
import { tunic, trousers, sleeves, wristwatch, hand, serving } from './actorUniform'
export type { Actor } from './actorStyle'

const v = () => new T.Vector3()
const yDown = new T.Vector3(0, -1, 0),
  front = new T.Vector3(0, 0, 1)
const { sin, cos, max, sqrt } = Math
const step = (a: number, b: number, x: number) => T.MathUtils.smoothstep(x, a, b)

function rig(m: Pose, a: Actor, wardrobe: Wardrobe, person: number, s: ReturnType<typeof style>) {
  const lead = a.action === 'lead'
  const standard = !lead && a.id < 50
  const root = m.joint('Student_' + s.i)
  const hips = m.joint('Pelvis', root)
  const spine = m.joint('Spine', root),
    neck = m.joint('Neck', spine, 0.492),
    pivot = m.joint('HeadPivot', neck),
    head = m.joint('Head', pivot)
  // Share the shoulder bind pose with the lower neck. The skull pitches
  // around the base of the ears rather than the end of the jaw.
  neck.position.set(0, neck.bindY, 0)
  pivot.position.set(0, (lead ? 0.027 : 0.041) + 0.075, lead ? 0.012 : 0.007)
  const eyes = m.joint('Eyes', head),
    lips = m.joint('Mouth', head)
  eyes.position.y = standard ? eyeHeight : 0.112
  lips.position.y = standard ? lipHeight : 0.047
  lips.userData.depth = standard ? lipDepth : 0.1221
  const meal = a.action === 'meal',
    sing = a.action === 'sing',
    stretch = a.action === 'stretch'
  const limbs = [-1, 1].map((d) => {
    const shoulder = m.joint('Shoulder', root),
      upper = m.joint('Sleeve', root),
      fore = m.joint('Elbow', root, -0.29),
      sleeve = m.joint('SleeveCrease', root, -0.29),
      palm = m.joint('Hand', root)
    const thigh = m.joint('Thigh', root),
      shin = m.joint('Knee', root, -0.432),
      crease = m.joint('KneeCrease', root, -0.432),
      foot = m.joint('Shoe', root)
    if (lead) {
      for (const part of [shoulder, upper, fore, sleeve]) part.scale.set(1.22, 1, 1.21)
      for (const part of [thigh, shin, crease]) part.scale.set(1.18, 1, 1.19)
      palm.scale.setScalar(1.08)
    }
    return { shoulder, upper, fore, palm, thigh, shin, foot, sleeve, crease, d }
  })
  const food = meal
    ? { bowl: m.joint('Bowl', root), sticks: m.joint('Chopsticks', root), bite: m.joint('Rice', root) }
    : null
  // Do not let the first pupil to enter a room change the rest of the
  // class's pattern, sock colour or facial proportions.
  const base = standard ? { ...s, i: s.long ? 0 : 2, hue: hairBase } : s
  const body = s.long ? 'female' : 'male'
  function face(m: Crowd) {
    m.part = 'head'
    if (standard) studentFace(m, head, eyes, s.long)
    else portrait(m, head, eyes, lips, base, lead)
  }
  function top(m: Crowd) {
    m.part = 'body'
    m.waist = hips
    if (standard) studentShirt(m, spine, { ...s, i: 0 }, neck)
    else tunic(lead ? singerFabric(m) : m, spine, s, neck)
    m.waist = undefined
    const makeSleeve = standard ? studentSleeves : sleeves
    for (const l of limbs) makeSleeve(m, s, l.d, l.upper, l.fore, l.sleeve, l.shoulder)
  }
  function bottom(m: Crowd) {
    // A short waistband keeps the leg tops tucked into the shirt when turning.
    m.loft(
      hips,
      s.uniform === 'coach' ? 0x292938 : 0x27334e,
      [
        [standard ? -0.04 : -0.056, 0.132, standard ? 0.069 : 0.083, 0, 0, standard ? 1 : 0.85],
        [0.004, 0.157, 0.101],
        [0.039, 0.135, 0.077],
      ],
      m.low ? 6 : 10
    )
    for (const l of limbs) {
      if (standard) studentTrousers(m, base, l.d, l.thigh, l.shin, l.foot, l.crease)
      else trousers(m, base, l.d, l.thigh, l.shin, l.foot, l.crease)
    }
  }
  function palms(m: Crowd) {
    for (const l of limbs) hand(m, l.palm, s.skin, l.d, meal, standard)
    if (food) serving(m, food.bowl, food.sticks, food.bite, standard ? 0 : s.i)
  }
  if (standard) {
    wardrobe.use('head-' + body, person, s, face)
    wardrobe.use('shirt-' + s.uniform + (s.sleeves ? '-long' : '-short'), person, s, top)
    wardrobe.use(
      'pants-' + body + (s.uniform === 'blue' || (s.uniform === 'jacket' && s.long) ? '-plain' : '-stripes'),
      person,
      s,
      bottom
    )
    wardrobe.use(meal ? 'hands-dining' : 'hands', person, s, palms)
    wardrobe.use('hair-' + s.cut, person, s, (model) => studentHair(model, head, base))
    if (s.glasses)
      wardrobe.use('glasses-' + (s.i % 2), person, s, (model) => {
        model.part = 'head'
        frames(model, head, { ...s, i: s.i % 2 ? 3 : 6 }, true)
      })
    if (s.i % 4 === 3) wardrobe.use('watch', person, s, (model) => wristwatch(model, limbs[1].fore))
  } else {
    // The soloist and adult outfits do not inherit the replacement student base.
    wardrobe.use('featured-' + s.i, person, s, (model) => {
      face(model)
      model.part = 'hair'
      if (lead) singerHair(model, head)
      else hair(model, head, s)
      model.part = 'head'
      if (s.glasses) frames(model, head, s)
      top(model)
      bottom(model)
      palms(model)
      if (s.i % 4 === 3) wristwatch(model, limbs[1].fore)
    })
  }
  const scale = s.height / 1.746
  root.position.set(a.x, a.y ?? 0, a.z)
  root.rotation.y = a.yaw
  root.scale.setScalar(scale)
  spine.scale.x = s.long ? 0.978 : 1.015 + (s.i % 5) * 0.014
  head.position.set(0, -0.075, 0.012)
  head.scale.set(0.93 * [1, 0.97, 0.935, 1.04, 1.01, 1][s.i % 6], 0.93, 0.93)
  if (standard) {
    head.scale.multiplyScalar(1.108)
    head.scale.x /= spine.scale.x ** 0.75
    head.position.z = 0.004
  }
  if (lead) {
    // Broader shoulders and loose sleeves, without scaling the child's face.
    spine.scale.set(1.199, 1.04, 1.34)
    head.scale.set(0.982 / spine.scale.x, 0.926 / spine.scale.y, 0.971 / spine.scale.z)
  }
  hips.scale.x = spine.scale.x
  hips.scale.z = spine.scale.z
  const torsoHeight = spine.scale.y
  const form = manner(s.i),
    motion = new Motion()
  const phase = s.i * 2.4
  const p = v(),
    q = v(),
    axis = v(),
    bend = v(),
    knee = v(),
    target = v(),
    mouth = v(),
    offset = v(),
    elbow = v()
  const matrix = new T.Matrix4()
  // Convert a serving point into this student's pose space once, including scale.
  // Students standing in the aisle pick food from their own bowl.
  const dish = a.pick
    ? new T.Vector3(...a.pick)
        .sub(root.position)
        .applyQuaternion(root.quaternion.clone().invert())
        .divideScalar(scale)
    : undefined
  const dishTurn = dish ? Math.atan2(dish.x, dish.z) * 0.84 : 0
  const dishLean = dish ? 0.26 + 0.17 * step(0.4, 0.735, Math.hypot(dish.x, dish.z)) : 0.076
  const odd = s.i % 2
  const resting = [1, 16, 23, 31, 39].includes(s.i)
  const listening = sing && a.listener
  // Split a turn between the head and the eyes. Avoid twisting a seated
  // pupil's whole body towards the speaker, especially beside the aisle.
  const dx = meetingLectern.x - a.x,
    dz = meetingLectern.z - a.z
  const turn = listening ? Math.atan2(dx, dz) - a.yaw : 0
  const teacherYaw = T.MathUtils.clamp(turn * (resting ? 0.53 : 0.77), -0.66, 0.66)
  const teacherPitch = listening ? -Math.atan2(1.49 - (0.44 + 0.745 * scale), Math.hypot(dx, dz)) : 0
  // Transform a cheek or lip contact into the actor's local coordinates.
  function onFace(point: T.Vector3) {
    point
      .multiply(head.scale)
      .applyQuaternion(head.quaternion)
      .add(head.position)
      .applyQuaternion(pivot.quaternion)
      .add(pivot.position)
      .applyQuaternion(neck.quaternion)
      .add(neck.position)
      .multiply(spine.scale)
      .applyQuaternion(spine.quaternion)
      .add(spine.position)
  }
  /** Align a vertical limb section between two joints, allowing sleeve give. */
  function section(b: Joint, from: T.Vector3, to: T.Vector3, len: number) {
    b.position.copy(from)
    axis.subVectors(to, from)
    b.scale.y = axis.length() / len
    b.quaternion.setFromUnitVectors(yDown, axis.normalize())
  }
  // Analytic two-link solve with a bend direction. Keeping hands and shoes
  // pinned to their targets avoids foot sliding while the torso is swaying.
  function ik(from: T.Vector3, to: T.Vector3, mid: T.Vector3, len: number) {
    axis.subVectors(to, from)
    const d = axis.lengthSq()
    axis.normalize()
    bend.addScaledVector(axis, -bend.dot(axis)).normalize()
    mid.lerpVectors(from, to, 0.5).addScaledVector(bend, sqrt(max(0.000025, len * len - 0.25 * d)))
  }

  return (time: number, level: number, shadow: T.InstancedMesh, index: number, visitor?: T.Vector3) => {
    const t = Math.max(0, time - (a.delay ?? 0)),
      clock = t % 9.54
    form(t, listening ? 0 : level, motion)
    if (listening) {
      // Keep the desk solver and breathing, but remove the shared singing
      // beat. Small writing strokes accompany each pupil's glance down.
      motion.pulse = 0
      motion.vowel = 0
      motion.roll *= 0.46
      motion.look *= 0.36
      motion.lag *= 0.36
      motion.focus *= 0.36
      motion.pick *= 0.18
      const strokes = motion.down * (0.42 * sin(16 * t + phase) + 0.16 * sin(23 * t - phase))
      motion.hand = 0.45 * motion.hand + strokes
    }
    const { pulse, roll, breath, settle, down, nod, tilt, look, hand, rhythm } = motion
    const stretchTo = stretch ? (a.lunge?.(time) ?? step(0, 0.85, clock) * (1 - step(5.7, 7.35, clock))) : 0
    const stance = step(0.025, 0.79, stretchTo)
    const reach = stretch ? 0.83 * stretchTo + 0.17 * stance : 0
    // Bite, turn to a neighbour, then reach for the next mouthful.
    const lift = meal ? step(0.09, 0.408, rhythm) * (1 - step(0.531, 0.875, rhythm)) : 0
    const serve = 1 - lift
    const chat = meal
      ? step(0.55, 0.731, rhythm) * (1 - step(0.82, 0.97, rhythm)) * (0.26 + 0.74 * motion.speak)
      : 0
    const pick = meal ? step(0.79, 0.975, rhythm) + 1 - step(0.015, 0.235, rhythm) : 0
    const dip = meal ? step(0.29, 0.39, rhythm) * (1 - step(0.47, 0.62, rhythm)) : 0
    // Hold the class to the same melody but give each voice room to inhale.
    const envelope = listening ? 0 : step(0.075, 0.89, level)
    const voice = lead ? envelope : sing ? envelope * (0.87 + 0.13 * tilt) * (1 - 0.91 * motion.inhale) : 0
    const pose = lead ? singerPose(t) : undefined
    const lean = sing
      ? 0.064 + 0.055 * settle + 0.112 * down + (resting ? 0.03 : 0) - 0.016 * voice
      : meal
        ? (dish ? dishLean : 0.099) * (0.31 * serve + 0.69 * pick) + 0.055 * dip + 0.015
        : stretch
          ? 0.445 * reach + 0.038 * settle
          : 0.04
    const hip = sing
      ? 0.44 / scale + 0.105
      : lead
        ? 0.902
        : 0.895 -
          reach * (0.308 + 0.012 * tilt) -
          (stretch ? 0.026 * Math.sin(Math.PI * stance) : 0) +
          0.004 * settle
    const hipZ = stretch ? 0.118 * reach : meal ? 0.023 * pick : -0.004 * settle
    const shift = sing
      ? 0.011 * roll
      : stretch
        ? 0.044 * reach + 0.014 * roll
        : lead
          ? 0.046 * settle + 0.018 * pulse
          : 0.036 * roll - 0.022 * pick
    hips.position.set(shift, hip, hipZ)
    hips.rotation.set(
      0.08 * lean,
      -0.029 * settle + (meal ? dishTurn * 0.24 * pick : 0),
      -0.029 * roll,
      'YXZ'
    )
    spine.position.copy(hips.position)
    spine.scale.y = torsoHeight * (1 + 0.011 * breath + 0.002 * pulse)
    const torsoYaw =
      0.04 * settle +
      0.027 * roll +
      (meal
        ? dishTurn * (0.26 * serve + 0.74 * pick) + (odd ? -0.136 : 0.136) * chat
        : stretch
          ? -0.103 * reach
          : 0.059 * motion.lag)
    spine.rotation.set(
      lean - 0.014 * breath,
      torsoYaw,
      (sing ? 0.065 : 0.038) * roll + 0.016 * tilt + 0.009 * pulse,
      'YXZ'
    )
    let pitch = sing
      ? -0.067 + 0.202 * down + 0.063 * nod - 0.056 * voice + 0.022 * motion.raise
      : meal
        ? 0.123 + 0.121 * serve - 0.31 * chat + 0.078 * dip
        : stretch
          ? -0.343 * reach - 0.02 + 0.032 * nod
          : 0
    let yaw = sing
      ? 0.175 * look - 0.045 * settle
      : meal
        ? (odd ? -0.465 : 0.465) * chat - 0.11 * lift + 0.085 * look
        : 0.113 * look
    let cant = -0.044 * roll + 0.032 * settle + 0.021 * tilt
    if (listening) {
      const attention = 1 - down
      yaw += teacherYaw * attention
      pitch += (teacherPitch - 0.046 * settle) * attention + 0.13 * down + 0.035 * nod
    }
    if (pose) {
      root.rotation.y = a.yaw + pose.turn
      spine.rotation.set(
        0.055 + 0.053 * pose.start + 0.038 * settle - 0.021 * voice,
        -0.385 * pose.side + 0.102 * motion.lag + 0.046 * roll,
        0.049 * roll + 0.031 * pose.beat,
        'YXZ'
      )
      pitch = -0.07 - 0.13 * pose.side - 0.04 * voice + 0.076 * nod - 0.026 * pulse
      yaw = -0.4 * pose.side + 0.235 * look + 0.052 * settle
      cant = -0.042 * pose.beat - 0.026 * roll
    }
    // A short glance uses a bounded head turn. The eyes acquire the target
    // first, shoulders and the base of the neck follow at a lower amplitude.
    if (visitor && !resting && !listening && (sing || meal)) {
      const dx = visitor.x - a.x,
        dz = visitor.z - a.z
      const distanceSq = dx * dx + dz * dz
      if (distanceSq < 4) {
        const along = dx * sin(a.yaw) + dz * cos(a.yaw),
          across = dx * cos(a.yaw) - dz * sin(a.yaw)
        const attention =
          step(0.1, 0.46, along) * (1 - step(0.85, 4, distanceSq)) * (meal ? chat : motion.attention)
        const side = Math.atan2(across, along) - spine.rotation.y
        const rise = visitor.y - root.position.y - (hip + 0.635) * scale
        yaw = T.MathUtils.lerp(yaw, T.MathUtils.clamp(side, -0.59, 0.59), attention)
        pitch = T.MathUtils.lerp(
          pitch,
          T.MathUtils.clamp(-Math.atan2(rise, Math.sqrt(distanceSq)) - lean, -0.29, 0.31),
          attention
        )
      }
    }
    const delay = (look - motion.lag) * 0.04
    neck.rotation.set(pitch * 0.36 - 0.009 * motion.raise, yaw * 0.36 - delay, cant * 0.42, 'YXZ')
    pivot.rotation.set(pitch * 0.64 + 0.009 * motion.raise, yaw * 0.64 + delay, cant * 0.58, 'YXZ')
    const eat = step(0.321, 0.408, rhythm) * (1 - step(0.45, 0.534, rhythm))
    const open =
      sing || lead
        ? voice * (1 - 0.68 * down * step(0.4, 0.92, tilt))
        : meal
          ? 0.81 * eat + 0.22 * chat * (1 + sin(t * 17))
          : 0.026 * (1 + breath)
    const vowel = motion.vowel
    m.brows = 0.54 * voice - 0.43 * down + 0.32 * nod + 0.22 * tilt + 0.26 * chat
    m.smile = 0.25 * tilt + 0.48 * vowel + 0.47 * chat - 0.47 * eat - 0.37 * reach
    eyes.scale.y = motion.eyelid * (1 - 0.07 * nod - 0.12 * down - 0.09 * open)
    lips.scale.set(
      (1.02 - 0.19 * open + 0.17 * open * vowel) * (0.88 + 0.04 * (s.i % 6)),
      0.081 + (lead ? 1.12 : 0.91) * open * (1 - 0.13 * vowel),
      1
    )
    lips.position.y = standard ? lipHeight - 0.004 * open : 0.047 - 0.003 * open
    m.gazeX = 0.38 * motion.focus + 0.61 * (motion.focus - look) + 0.39 * yaw
    m.gazeY = 0.18 * settle + (sing ? -0.64 * down : meal ? -0.66 * serve + 0.27 * chat : -0.32 * reach)
    if (listening) {
      m.gazeX += (turn - teacherYaw) * (1 - down)
      m.gazeY -= teacherPitch * (1 - down)
    }
    m.blink = eyes.scale.y
    m.jaw = open
    m.hairX = motion.hair + 0.7 * (motion.lag - look) + 0.32 * spine.rotation.z
    m.hairZ = motion.raise * 0.21 + nod * 0.52 + 0.5 * (lean - 0.07) - 0.25 * motion.pick
    if (food) {
      food.bowl.position.set(
        0.105 + 0.022 * settle + 0.013 * hand + shift,
        1.136 + lift * 0.118 + 0.025 * breath + 0.024 * chat,
        0.322 - 0.045 * lift + 0.024 * roll
      )
      if (dish) food.bowl.position.x += 0.098 * serve
      food.bowl.rotation.set(-0.037 + 0.055 * lift, 0.16 * roll, 0.064 * pulse + 0.037 * hand)
      onFace(mouth.set(0, lips.position.y, standard ? lipDepth + 0.002 : 0.125))
    }
    // Front foot stays flat in a lunge. The rear heel rises onto the toe.
    for (const { d, thigh, shin, foot, crease } of limbs) {
      const forward = d === 1
      // Transfer support to the front leg before bringing the rear one back.
      // Reverse the same two tracks when standing up. Never lift both soles.
      const stride = stretch ? (forward ? step(0.025, 0.4, stretchTo) : step(0.4, 0.812, stretchTo)) : 0
      const liftFoot = 0.058 * sin(Math.PI * stride)
      const footZ = sing ? 0.43 + 0.047 * sin(phase + d) : forward ? 0.485 * stride : -0.586 * stride
      foot.rotation.set(forward ? 0 : stride * reach * 0.39, 0.107 * d, 0)
      foot.position.set(d * (0.107 + 0.022 * stride), 0.088 + liftFoot, footZ)
      if (!forward && stretch) {
        // During a held lunge the ankle rolls around a stationary toe.
        offset.set(0, -0.088, 0.15).applyQuaternion(foot.quaternion)
        foot.position.set(
          d * (0.107 + 0.022 * stride) + 0.15 * sin(foot.rotation.y) - offset.x,
          liftFoot - offset.y,
          0.15 * cos(foot.rotation.y) + footZ - offset.z
        )
      }
      if (pose) foot.rotation.y = plant(foot.position, d, pose)
      p.set((lead ? 0.091 : 0.074) * d, 0, 0)
        .applyQuaternion(hips.quaternion)
        .add(hips.position)
      bend.set(d * 0.068, 0, 1)
      if (sing) knee.set(d * 0.11, 0.491 / scale, 0.381)
      else ik(p, foot.position, knee, stretch && !forward ? 0.406 : 0.41)
      section(thigh, p, knee, 0.432)
      section(shin, knee, foot.position, 0.4)
      crease.position.copy(knee)
      crease.quaternion.slerpQuaternions(thigh.quaternion, shin.quaternion, 0.5)
      if (forward) target.copy(knee)
      q.set(foot.position.x, 0.003 / scale, foot.position.z + 0.057)
        .multiplyScalar(scale)
        .applyQuaternion(root.quaternion)
        .add(root.position)
      matrix
        .makeRotationY(root.rotation.y)
        .scale(p.set(0.163, 0.32, 0.229))
        .setPosition(q)
      shadow.setMatrixAt(index++, matrix)
    }
    for (const { d, shoulder, upper, fore, palm, sleeve } of limbs) {
      const reachArm = meal && dish && d < 0 ? pick : 0
      p.set(
        d * 0.18,
        0.411 + 0.005 * motion.raise + 0.009 * d * settle + 0.011 * reachArm,
        0.001 + 0.015 * reachArm + 0.007 * d * roll
      )
        .multiply(spine.scale)
        .applyQuaternion(spine.quaternion)
        .add(spine.position)
      const rest = sing && resting && d === 1
      if (sing && !rest) {
        deskPose(a, scale, d, s.sleeves, motion, p, elbow, q, axis)
      } else if (rest) {
        // Palm at the cheek. The wrist sits below the jaw.
        onFace(q.set(0.095, -0.016, 0.044))
      } else if (food) {
        if (d === 1) q.copy(food.bowl.position).add(offset.set(0.038, -0.046, -0.013))
        else {
          const tip = food.bite.position
          if (dish) tip.copy(dish).add(offset.set(0.012 * sin(t), 0.008 + 0.004 * hand, 0))
          else tip.copy(food.bowl.position).add(offset.set(-0.029, 0.046, 0.013))
          const rise = sin(Math.PI * lift)
          tip.lerp(mouth, lift)
          tip.y += 0.058 * rise + 0.045 * chat
          tip.z += 0.065 * rise + 0.052 * chat
          tip.x += 0.027 * rise * tilt
          offset.set(-0.099 - 0.038 * lift, 0.092 - 0.095 * lift, -0.088 + 0.176 * lift).normalize()
          // Reach over the nearest plate with the torso, then point the
          // sticks along the wrist-to-dish line while bringing the bite up.
          if (dish) {
            axis.subVectors(p, tip)
            const distance = axis.length()
            axis.normalize()
            if (distance > 0.708) tip.addScaledVector(axis, distance - 0.708)
            offset.lerp(axis, 0.84 * (1 - step(0, 0.73, lift))).normalize()
          }
          q.copy(tip).addScaledVector(offset, 0.153)
          food.sticks.position.copy(q)
          food.sticks.quaternion.setFromUnitVectors(front, offset.negate())
          q.add(offset.set(-0.018, -0.016, -0.014))
          food.bite.scale.setScalar(0.03 + 0.97 * step(0.02, 0.11, rhythm) * (1 - step(0.4, 0.44, rhythm)))
        }
      } else if (stretch) {
        q.set(d * (0.215 + 0.021 * settle), 0.757 + 0.024 * roll, 0.075 + 0.027 * hand)
        q.lerp(offset.copy(target).add(axis.set(d * 0.056, 0.069, 0.008)), step(0.05, 0.81, reach))
      } else if (pose) cue(q, d, pose, p)
      if (rest) {
        bend.set(0.17, -1, 0.64)
        ik(p, q, elbow, 0.28)
      } else if (!sing) {
        bend.set(d * 0.63, -1, -0.82)
        ik(p, q, elbow, 0.305)
      }
      // The shoulder seam rides on the clavicle. The lower sleeve turns
      // around the elbow rather than twisting as the wrist passes vertical.
      shoulder.position.copy(p)
      shoulder.quaternion.copy(spine.quaternion)
      section(upper, p, elbow, 0.29)
      bend.copy(axis)
      section(fore, elbow, q, 0.282)
      fore.quaternion.setFromUnitVectors(bend, axis).multiply(upper.quaternion)
      sleeve.position.copy(elbow)
      sleeve.quaternion.slerpQuaternions(upper.quaternion, fore.quaternion, 0.5)
      palm.position.copy(q)
      if (meal) palm.rotation.set(0.08, d === 1 ? -0.85 : 0.91, d === 1 ? 2.91 : -1.38)
      else if (rest) palm.rotation.set(-1.42 + 0.1 * pitch, 0.09 * look, 1.12 + 0.07 * roll)
      else if (sing) {
        // Let fingers settle on the open book even when the elbow is lifting.
        const azimuth = Math.atan2(q.x - elbow.x, q.z - elbow.z)
        palm.rotation.set(
          -0.025 - 1.39 * (q.y - elbow.y),
          azimuth * (a.bookSide === d ? 0.58 : 0.72),
          d * 0.064 * settle,
          'YXZ'
        )
      } else palm.quaternion.setFromUnitVectors(front, axis.subVectors(q, elbow).normalize())
    }
  }
}

function shadows(count: number) {
  const geometry = new T.CircleGeometry(1, 14).rotateX(-Math.PI / 2)
  const color = new Float32Array(geometry.attributes.position.count * 4)
  color.set([1, 1, 1, 0.44])
  geometry.setAttribute('color', new T.BufferAttribute(color, 4))
  const shadow = new T.InstancedMesh(
    geometry,
    new T.MeshBasicMaterial({
      color: 0x353150,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
    }),
    2 * count
  )
  shadow.instanceMatrix.setUsage(T.DynamicDrawUsage)
  shadow.name = 'Contact_Class14'
  shadow.frustumCulled = false
  return shadow
}
export function prepareCast(specs: Actor[], low: boolean) {
  const wardrobe = new Wardrobe(low)
  const poses = specs.map(() => new Pose())
  const styles = specs.map((a) => (a.action === 'lead' ? singerStyle(a) : style(a)))
  const anim = specs.map((a, i) => rig(poses[i], a, wardrobe, i, styles[i]))
  return { wardrobe, poses, styles, anim }
}
export function cast(parent: T.Group, specs: Actor[], low: boolean) {
  if (!specs.length) return Object.assign(() => {}, { roots: [] as Joint[] })
  const { wardrobe, poses, styles, anim } = prepareCast(specs, low)
  const shadow = shadows(specs.length)
  const crowd = installCrowd(parent, specs, wardrobe, poses, styles)
  parent.add(shadow)
  function update(time: number, level = 0, visitor?: T.Vector3, camera?: T.Camera) {
    const levels = crowd.prepare(camera)
    for (let i = 0; i < anim.length; i++) {
      // Pose is evaluated from absolute time so a student can reappear
      // immediately in sync. The square still needs projected limb shadows.
      if (levels[i] || specs[i].action === 'stretch') anim[i](time, level, shadow, i * 2, visitor)
    }
    shadow.instanceMatrix.needsUpdate = true
    crowd.upload()
  }
  update(0)
  return Object.assign(update, { roots: crowd.roots })
}
