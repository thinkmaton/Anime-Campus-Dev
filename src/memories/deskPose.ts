import type { Vector3 } from 'three'
import type { Actor } from './actorStyle'
import type { Motion } from './motion'

const { sin, cos, max, min, sqrt } = Math

/** Solve the two segments of a seated arm in body space. Reuse the supplied
 * scratch direction so this path needs no new object per student or frame. */
export function deskPose(
  a: Actor,
  scale: number,
  d: number,
  longSleeve: boolean,
  motion: Motion,
  shoulder: Vector3,
  elbow: Vector3,
  wrist: Vector3,
  axis: Vector3
) {
  const { pulse, tilt, hand, settle } = motion
  const writing = a.id % 5 === 0 && d === -1
  // Solve shoulder-to-elbow and elbow-to-wrist on the two support
  // planes of the desk. Pinning the elbow after IK squashed the arm.
  const fold = a.id % 7 === 4 && d < 0
  const liftHand = a.id % 6 === 0 && d > 0 ? motion.pick * (0.098 + 0.03 * pulse) : 0
  const elbowY = (longSleeve ? 0.814 : 0.801) / scale + 0.11 * liftHand
  const wristY = (0.814 + (fold ? 0.029 : 0) + (writing ? 0.011 * motion.pick : 0)) / scale + liftHand
  // Set the hands on the open pages, away from the stack of books.
  const c = cos(a.yaw),
    sn = sin(a.yaw)
  const margin = a.bookSide === d ? 0.063 : 0.105
  const line = fold ? -0.016 : margin + 0.009 * tilt + (writing ? 0.022 : 0.012) * hand
  const x = (d * line) / scale
  const z = ((fold ? 0.25 : d > 0 ? 0.367 : 0.32) + (writing ? 0.036 : 0.016) * hand + 0.019 * settle) / scale
  wrist.set(c * x - sn * z, wristY, sn * x + c * z)
  // Intersect horizontal reach circles at the supported elbow height.
  // Pick the outside solution, easing the wrist in for short reaches.
  const upperSq = max(0.001, 0.27 ** 2 - (shoulder.y - elbowY) ** 2)
  const lowerSq = 0.261 ** 2 - (elbowY - wristY) ** 2
  axis.subVectors(wrist, shoulder).setY(0)
  const distance = max(0.001, min(axis.length(), sqrt(upperSq) + sqrt(lowerSq) - 0.002))
  axis.normalize()
  wrist.copy(shoulder).addScaledVector(axis, distance).setY(wristY)
  const along = (upperSq - lowerSq + distance * distance) / (2 * distance)
  const across = d * sqrt(max(0, upperSq - along * along))
  elbow.copy(shoulder).addScaledVector(axis, along).setY(elbowY)
  elbow.x += axis.z * across
  elbow.z -= axis.x * across
  // Desk neighbours sit 74 cm apart. If the elbow would cross the
  // seat boundary, slide the wrist on the page, preserving both lengths.
  const limit = 0.296 / scale
  const outside = d * (elbow.x * c + elbow.z * sn) - limit
  if (outside > 0 && a.bookSide !== d) {
    const ex = d * limit - (shoulder.x * c + shoulder.z * sn)
    const ez = sqrt(max(0, upperSq - ex * ex))
    elbow.set(shoulder.x + ex * c - ez * sn, elbowY, shoulder.z + ex * sn + ez * c)
    axis.subVectors(wrist, elbow).setY(0).normalize()
    wrist.copy(elbow).addScaledVector(axis, sqrt(lowerSq)).setY(wristY)
  }
}
