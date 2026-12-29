import { MathUtils, type Vector3 } from 'three'
import type { Crowd } from './actorMesh'
import { style, type Actor } from './actorStyle'

/** Only the standing lead has this silhouette. The recording shows the back
 * and right sleeve, not the face. The face, height and the unfilmed gestures
 * are character design choices, separate from the seated students. */
export function singerStyle(a: Actor) {
  const s = style({
    ...a,
    hair: 'buzz',
    outfit: 'polo',
    longSleeve: true,
    height: a.height ?? 1.75,
    glasses: a.glasses ?? false,
  })
  return { ...s, hue: 0x222334, skin: 0xf6bd9d }
}

const { sin, cos, PI, abs } = Math
const smooth = (x: number, a: number, b: number) => MathUtils.smoothstep(x, a, b)

/** Tailor both polo panels before batching. Keep the same UVs, trim and
 * collar as the rest of the class. All edits move original vertices, so
 * there is no second layer intersecting the shirt at the hem. */
export function singerFabric(m: Crowd): Pick<Crowd, 'low' | 'patch' | 'loft' | 'tube' | 'soft'> {
  return {
    low: m.low,
    loft: m.loft.bind(m),
    tube: m.tube.bind(m),
    soft: m.soft.bind(m),
    patch(b, c, w, h, sample, influence) {
      // Only the two large body panels reach the waistband.
      if (sample(0.5, 0)[1] > 0.1) {
        m.patch(b, c, w, h, sample, influence)
        return
      }
      const denser = m.low ? 1 : 2
      m.patch(
        b,
        c,
        w * denser,
        h,
        (u, v) => {
          const [x, y, z, lit = 1, tx, ty] = sample(u, v)
          const loose = smooth(y, 0.002, 0.107) * (1 - smooth(y, 0.177, 0.4))
          const waist = 1 - smooth(y, -0.008, 0.03)
          const fold = sin(x * 38 + y * 24) + 0.65 * cos(x * 30 - y * 19)
          const side = smooth(abs(x), 0.028, 0.17)
          const shade = 1 + loose * side * fold * 0.052
          const ripple = 0.007 * side * sin(x * 20 + y * 7)
          const full = 1 + loose * (0.11 + 0.016 * fold * side)
          const py = y - 0.024 * waist + ripple * (1 - smooth(y, 0.05, 0.19))
          return [
            x * (full - 0.036 * waist),
            py,
            z * (full + 0.083 * loose - 0.027 * waist),
            lit * shade,
            tx,
            ty,
          ]
        },
        influence
      )
    },
  }
}

// The opening frames face the board. The camera passes the bent sleeve
// again around 24 s. Between these observations the lead cues the class.
const loop = 31.2746666667
export function singerPose(time: number) {
  const t = time % loop
  const start = 1 - smooth(t, 0.89, 2.47) + smooth(t, loop - 1.65, loop - 0.26)
  const check = smooth(t, 21.91, 23.76) * (1 - smooth(t, 24.34, 25.91))
  const side = start + 0.76 * check
  const turn = -1.075 * (start + 0.54 * check)
  const beat = sin(time * 3.53 + 0.16)
  const phrase = 0.5 + 0.5 * sin(time * 1.26)
  const lift = (1 - start) * (smooth(t, 1.52, 2.9) * (1 - smooth(t, loop - 2.14, loop - 0.89)))
  return { turn, side, start, check, beat, phrase, lift }
}
type Pose = ReturnType<typeof singerPose>

// Two staggered steps, each rotating around the planted foot. Counter-rotate
// the planted shoe in hip space so it cannot slide while the hips turn.
export function plant(foot: Vector3, side: number, pose: Pose) {
  const fraction = pose.start + pose.check
  const swing = side > 0 ? smooth(fraction, 0, 0.5) : smooth(fraction, 0.5, 1)
  const desired = -1.075 * swing * (pose.check > 0 ? 0.54 : 1)
  const delta = desired - pose.turn
  const x = side * 0.135,
    z = side * 0.071
  foot.set(x * cos(delta) + z * sin(delta), 0.088 + 0.038 * sin(PI * swing), z * cos(delta) - x * sin(delta))
  return side * 0.122 + delta
}

// The right hand rests next to the trouser seam at the opening. The arms
// are deliberately asymmetric, with most of the motion below chest height.
export function cue(q: Vector3, side: number, pose: Pose, p: Vector3) {
  const { lift, beat, phrase, check } = pose
  const right = side < 0
  const accent = right
    ? lift * (0.275 + 0.24 * phrase + 0.105 * beat) + 0.37 * check
    : lift * (0.58 + 0.19 * (1 - phrase) + 0.082 * beat) - 0.14 * check
  const distance = 0.066 + 0.318 * Math.sin(accent * PI * 0.77)
  q.set(p.x + side * (0.072 + accent * 0.055), p.y - 0.592 + 0.53 * accent, p.z + distance)
}
