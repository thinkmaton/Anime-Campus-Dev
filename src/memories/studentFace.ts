import * as T from 'three'
import { complexion, visage } from '../atelier/head'
import { eyes as drawEye } from '../atelier/eyes'
import type { Crowd, Joint } from './actorMesh'

// The head landmarks are in mm in the studio. Their pivots are in metres
// in the room. Preserve the eye pivot even when the eyelid is almost closed.
// Leave a transparent gutter above the eyelashes. Exposing the forehead
// reveals even a thin line of shirt colour bleeding into the mip levels.
export const eyeTileY = 1584
export const eyeHeight = 0.107
export const lipHeight = 0.038
export const lipDepth = 0.1
export function paintFace(g: CanvasRenderingContext2D) {
  const skin = complexion(1024)
  g.drawImage(skin.image, 1024, 0)
  skin.dispose()
  for (const [i, kind] of (['lashes', 'short', 'iris', 'iris'] as const).entries()) {
    const texture = drawEye(i === 2 ? -1 : 1, 320, kind)
    g.drawImage(texture.image, i * 320, eyeTileY)
    texture.dispose()
  }
}

export function studentFace(m: Crowd, head: Joint, eyes: Joint, long: boolean) {
  const parts = new T.Group()
  visage(parts, true, true)
  for (const obj of parts.children) {
    const part = obj as T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>
    const geo = part.geometry
    const pos = geo.getAttribute('position')
    if (!long) {
      // A broader jaw and a flatter brow, with the same lip and bridge profile.
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i),
          y = pos.getY(i)
        const jaw = (1 - T.MathUtils.smoothstep(y, 24, 80)) * T.MathUtils.smoothstep(Math.abs(x), 19, 44)
        pos.setX(i, x * (1.05 + 0.077 * jaw))
        // Inset the concealed back of the skull to leave clearance for
        // the coarsest clipped nape when viewed from behind.
        if (part.name === 'Face' && pos.getZ(i) < 0) {
          const z = pos.getZ(i)
          const under = T.MathUtils.smoothstep(y, 47, 65) * T.MathUtils.smoothstep(-z, 16, 45)
          pos.setZ(i, z * (1 - 0.13 * under))
        }
        // The forehead is no longer in the shadow of a fringe.
        if (part.name === 'Face' && y > 135 && pos.getZ(i) > 0) {
          const c = geo.attributes.color
          const f = 0.55 * T.MathUtils.smoothstep(y, 135, 164)
          c.setY(i, T.MathUtils.lerp(c.getY(i), 0.77, f))
          c.setZ(i, T.MathUtils.lerp(c.getZ(i), 0.66, f))
        }
        if (part.name.startsWith('Eye_')) pos.setY(i, 107 + (y - 107) * 0.966)
        if (part.name.startsWith('Brow') && y > 125) pos.setY(i, 131 + (y - 132) * 1.26 - 0.07 * Math.abs(x))
      }
    }
    if (part.name === 'Face') {
      m.attach(head, geo, { scale: 0.001, zone: 6, tint: 6, tile: [1024, 0, 1024, 1024] })
    } else if (part.name.startsWith('Eye_')) {
      m.attach(eyes, geo, {
        scale: 0.001,
        zone: 7,
        tint: 7,
        tile: [long ? 0 : 320, eyeTileY, 320, 320],
        shift: [0, -eyeHeight, 0],
      })
    } else {
      m.attach(head, geo, { scale: 0.001, zone: 1, tint: 5 })
    }
    geo.dispose()
    part.material.dispose()
  }
}
