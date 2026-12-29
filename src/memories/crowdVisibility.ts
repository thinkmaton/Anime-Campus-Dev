import * as T from 'three'
import type { Actor } from './actorStyle'

/** One box per student. 0 = culled, 1 = near, 2 = middle, 3 = far.
 * Keep the nearest seats stable when walking across adjacent rows. */
export function crowdVisibility(group: T.Group, people: Actor[], low: boolean) {
  const projection = new T.Matrix4(),
    clip = new T.Frustum(),
    inverse = new T.Matrix4(),
    eye = new T.Vector3()
  const candidates = people.map((a, i) => {
    const reach = a.action === 'stretch' ? 0.83 : 0.7
    return {
      i,
      distance: 0,
      close: false,
      score: 0,
      person: a,
      bounds: new T.Box3(
        new T.Vector3(a.x - reach, a.y ?? 0, a.z - reach),
        new T.Vector3(a.x + reach, (a.y ?? 0) + 2.05, a.z + reach)
      ),
    }
  })
  const levels = new Uint8Array(people.length)
  return {
    levels,
    refresh(camera?: T.Camera) {
      if (camera) {
        group.updateWorldMatrix(true, false)
        projection
          .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
          .multiply(group.matrixWorld)
        clip.setFromProjectionMatrix(projection)
        eye.copy(camera.position).applyMatrix4(inverse.copy(group.matrixWorld).invert())
      }
      for (const c of candidates) {
        const p = c.person,
          last = levels[c.i]
        c.distance = (p.x - eye.x) ** 2 + (p.z - eye.z) ** 2
        c.close = c.distance < (low ? (last === 1 ? 1.48 : 1.28) : last === 1 ? 3.2 : 2.8) ** 2
        c.score = c.distance * (last === 1 ? 0.84 : last === 2 ? 0.94 : 1)
      }
      // Assign close faces first. Hysteresis must not let four medium
      // slots fill up before new close faces claim their shared budget.
      candidates.sort((a, b) => Number(b.close) - Number(a.close) || a.score - b.score || a.i - b.i)
      let changed = false,
        near = 0,
        mid = 0
      for (const c of candidates) {
        const { person: p, i, distance } = c,
          last = levels[i]
        let level = 0
        if (!camera || clip.intersectsBox(c.bounds)) {
          if (p.action === 'lead' || p.id >= 50) {
            level = low && p.action !== 'lead' && camera && distance > (last === 3 ? 6.25 : 9) ? 3 : 1
          } else if (!camera) level = 1
          else if (near < (low ? 2 : 6) && c.close) {
            level = 1
            near++
          } else if (
            mid < (low ? 4 - near : 16) &&
            distance < (low ? (last === 2 ? 3 : 2.7) : last === 2 ? 6.6 : 6) ** 2
          ) {
            level = 2
            mid++
          } else level = 3
        }
        if (level !== last) {
          levels[i] = level
          changed = true
        }
      }
      return changed
    },
  }
}
