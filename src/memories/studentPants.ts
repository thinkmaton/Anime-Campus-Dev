import { Group } from 'three'
import { shoe } from '../atelier/gameLower'
import { lowerAtlas } from '../atelier/gameLowerPaint'
import { tailoring } from '../atelier/lower'
import type { Style } from './actorStyle'
import type { Joint, Crowd } from './actorMesh'

const clothX = 512,
  clothY = 1024

/** Two trouser panels share the same ink. Keep the left panel plain and
 * put the school's two white side stripes on the second panel. */
export function paintPants(g: CanvasRenderingContext2D) {
  g.save()
  g.drawImage(lowerAtlas(), 0, 0)
  g.globalCompositeOperation = 'multiply'
  g.fillStyle = '#394468'
  g.fillRect(0, 0, 256, 512)
  g.globalCompositeOperation = 'source-over'
  g.fillStyle = '#f6f9ff'
  for (const x of [188, 193]) g.fillRect(x, 12, 3, 487)
  g.restore()
}

// Keep one CPU template. attach() copies the attributes into the current
// clothing batch, with the correct left/right ankle slot for that instance.
const trainer = shoe(false).put(new Group(), 'Student_Trainer')
trainer.material.dispose()

// The atelier samples are in mm. The two rest segments below the hip are
// 432 and 400 mm. Centre each cuff around the moving shin, not the static
// stance in the fitting room. Keep the inside fold clear of the knee bisector.
const levels = [
  128, 142, 158, 168, 182, 198, 220, 266, 350, 381, 427, 465, 503, 555, 610, 730, 797, 823, 874, 917, 930,
]

export function studentTrousers(
  m: Crowd,
  s: Style,
  side: number,
  leg: Joint,
  shin: Joint,
  foot: Joint,
  knee: Joint
) {
  const plain = s.uniform === 'blue' || (s.uniform === 'jacket' && s.long)
  const sample = tailoring(side)
  const rings = levels.map((h) => {
    const y = Math.min(h, 823)
    const cx = sample(0.25, y)[0],
      cz = sample(0.5, y)[2]
    const height = knee.bindY + (h - 465) * (h < 465 ? 0.36 / 337 : 0.458 / 465)
    const taper = h === 930 ? 0.015 : h === 917 ? 0.82 : h > 820 ? 0.96 : 1
    return { y, cx, cz, height, taper, h }
  })
  const ring = (v: number) => rings[Math.round((levels.length - 1) * v)]
  const radius = s.long ? 1 : 1.045
  m.patch(
    leg,
    0xffffff,
    12,
    levels.length - 1,
    (u, v) => {
      const { y, cx, cz, height, taper, h } = ring(v)
      const [x, py, z, , light = 1] = sample(side < 0 ? 1 - u : u, y)
      // Keep two support rings close to the kneecap. On the inside of
      // the joint they recede to leave room for the compressed folds.
      const back = Math.max(0, (cz - z) / 76)
      const fold = (h === 427 ? -0.034 : h === 503 ? 0.036 : 0) * back
      return [
        (x - cx) * 0.001 * taper * radius,
        height + 0.001 * (py - y) + fold,
        (z - cz) * 0.001 * taper * radius,
        Math.min(light * 0.92, 1),
        clothX + (plain ? 4 : 132) + (side < 0 ? 1 - u : u) * 120,
        clothY + 497 - (h - 128) * 0.57,
      ]
    },
    (_u, v) => {
      const h = ring(v).h
      if (h < 465) return [shin, 1]
      if (h === 465) return [knee, 1]
      return [leg, 0]
    }
  )
  // The sock reaches into the collar of the trainer but follows the shin.
  // Holding it rigidly on the foot would expose its open rim during lunges.
  m.patch(shin, 0xffffff, 10, 2, (u, v) => {
    const a = u * 2 * Math.PI
    const y = [64, 105, 149][Math.round(v * 2)]
    return [
      (0.032 + 0.004 * v) * Math.sin(a),
      -0.4 + (y - 88) * 0.001,
      (0.034 + 0.004 * v) * Math.cos(a) - 0.004,
      1,
      clothX + 268 + 196 * u,
      clothY + 425 - (y - 78),
    ]
  })
  // Anchor the heel to the sole. The shoe has its own toe spring at the
  // front, so the rear foot can pivot about z=.15 in a planted lunge.
  m.attach(foot, trainer.geometry, { tile: [clothX, clothY, 512, 512], shift: [0, -0.088, -0.0147] })
}
