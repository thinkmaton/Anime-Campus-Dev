import * as T from 'three'
import dorm from '../../data/dorm.json'
import { canvasMap } from '../engine/assets'
import { crest } from './crest'

type Put = (
  color: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  shape?: number,
  rx?: number,
  ry?: number,
  rz?: number
) => void
const enamel = 0xf7f6eb,
  edge = 0xdedfd4,
  latch = 0x797d7c

// The four painted sheet-metal safety rails share one stamp and one draw.
function panels(group: T.Group) {
  const map = canvasMap(1024, 156, (ctx) => {
    ctx.fillStyle = '#f7f6eb'
    ctx.fillRect(0, 0, 1024, 156)
    for (let x = 36; x < 1000; x += 56) {
      if (Math.abs(x - 512) < 96) continue
      for (const y of [43, 78, 113]) {
        ctx.fillStyle = '#fff'
        ctx.beginPath()
        ctx.arc(x, y + 2, 6, 0, 2 * Math.PI)
        ctx.fill()
        ctx.fillStyle = '#aaa99e'
        ctx.beginPath()
        ctx.arc(x, y, 5, 0, 2 * Math.PI)
        ctx.fill()
      }
    }
    ctx.drawImage(crest(), 450, 16, 124, 124)
  })
  const batch = new T.InstancedMesh(new T.PlaneGeometry(1.614, 0.244), new T.MeshLambertMaterial({ map }), 4)
  let i = 0
  for (const side of [-1, 1])
    for (const z of dorm.bunks) {
      const along = Math.sign(z)
      const transform = new T.Matrix4().makeRotationY((-side * Math.PI) / 2)
      batch.setMatrixAt(i++, transform.setPosition(side * 1.073, 2.055, z + 0.117 * along))
    }
  group.add(batch)
}

function stair(put: Put, side: number) {
  // Opposed lower berths share a short bank of stepped storage chests.
  // All treads, drawer fronts and braces remain within the bunk footprint.
  const z = (dorm.bunks[0] + dorm.bunks[1]) / 2
  for (let i = 0; i < 3; i++) {
    const x = side * (1.287 + i * 0.317),
      y = 0.745 + i * 0.386
    put(edge, x, y, z, 0.314, 0.368, 0.457)
    put(enamel, x, y + 0.185, z, 0.323, 0.027, 0.47)
    for (const s of [-1, 1]) {
      put(enamel, x, y, z + s * 0.236, 0.289, 0.337, 0.016)
      put(latch, x, y - 0.11, z + s * 0.248, 0.102, 0.026, 0.01)
      put(0xcacac4, x, y - 0.108, z + s * 0.256, 0.078, 0.012, 0.013)
      put(0xd9d9ce, x, y, z + s * 0.27, 0.018, 0.472, 0.025, 0, 0, 0, -side * 0.669)
    }
  }
}

export function bunks(group: T.Group, put: Put) {
  if (typeof document !== 'undefined') panels(group)
  for (const side of [-1, 1]) {
    stair(put, side)
    const x = 1.59 * side,
      rail = side * 1.105
    for (const z of dorm.bunks) {
      const along = Math.sign(z)
      for (const dx of [-0.46, 0.46])
        for (const dz of [-1, 1]) {
          put(enamel, x + dx, 1.191, z + dz, 0.053, 2.382, 0.053)
          put(0x414d4c, x + dx, 0.028, z + dz, 0.062, 0.055, 0.062)
          put(latch, x + dx, 2.383, z + dz, 0.058, 0.028, 0.058)
          put(edge, x + dx, 2.68, z + dz, 0.018, 0.596, 0.018)
        }
      // Thin canopy rails leave the clerestory clear.
      for (const dz of [-1, 1]) put(enamel, x, 2.979, z + dz, 0.943, 0.021, 0.021)
      for (const dx of [-0.46, 0.46]) put(edge, x + dx, 2.981, z, 0.019, 0.02, 2.025)
      for (const y of [0.38, 1.87]) {
        put(enamel, x, y, z, 0.967, 0.1, 2.04)
        put(0xd5b080, x, y + 0.059, z, 0.917, 0.019, 1.996)
        put(edge, rail, y, z, 0.038, 0.098, 2.026)
        put(enamel, rail, y + 0.031, z, 0.044, 0.035, 2.028)
        const blue = side > 0 ? y < 1 : y > 1
        const quilt = blue ? 0x264280 : 0xb27d54
        put(blue ? 0xc5d8e8 : 0xb97446, x, y + 0.109, z, dorm.bed.width, 0.08, dorm.bed.length)
        put(blue ? 0xfaf7e4 : 0xfff2d8, x, y + 0.212, z + along * 0.711, 0.7, 0.165, 0.365, 2)
        const centre = z - along * 0.397
        for (let i = 0; i < 3; i++) {
          put(i === 1 ? 0xaec9d6 : quilt, x, y + 0.196 + i * 0.089, centre, 0.802, 0.086, 0.475)
        }
        if (blue) {
          // Blue, ivory and lime checks on the folded quilt and pillow side.
          for (let j = 0; j < 6; j++) {
            const dz = along * (j * 0.177 - 0.151)
            put([0x436b9d, 0xe5eedb, 0x97b3ce][j % 3], x, y + 0.152, z + dz, 0.897, 0.008, 0.148)
          }
          for (let i = 0; i < 4; i++)
            for (let j = 0; j < 3; j++) {
              const tint = [0x416b99, 0xf9f3d9, 0xa8ba4f, 0x284278, 0x7faad8][(i + 3 * j) % 5]
              put(tint, x - 0.298 + 0.199 * i, y + 0.423, centre - 0.158 + j * 0.158, 0.196, 0.013, 0.153)
            }
        } else {
          for (const u of [-0.27, -0.24, 0.24, 0.27])
            put(0xe9bb91, x + u, y + 0.422, centre, 0.013, 0.011, 0.473)
        }
        for (const end of [-1, 1]) {
          put(enamel, x, y + 0.371, z + end, 0.927, 0.028, 0.033)
          for (const dx of [-0.238, 0.238]) put(enamel, x + dx, y + 0.193, z + end, 0.021, 0.36, 0.025)
        }
      }
      const centre = z + along * 0.117
      put(enamel, rail, 2.055, centre, 0.052, 0.248, 1.616)
      for (const y of [1.91, 2.201, 2.364]) put(enamel, rail, y, centre, 0.041, 0.035, 1.683)
      for (const dz of [-0.83, 0, 0.83]) put(edge, rail, 2.14, centre + dz, 0.036, 0.48, 0.036)
      // Low sliding storage and a narrow open shoe shelf below the mattress.
      put(edge, x, 0.171, z + along * 0.365, 0.87, 0.292, 1.143)
      for (const dz of [-0.278, 0.278]) {
        put(enamel, side * 1.145, 0.171, z + along * 0.365 + dz, 0.04, 0.261, 0.538)
        put(latch, side * 1.121, 0.223, z + along * 0.365 + dz, 0.012, 0.031, 0.127)
      }
      for (let k = 0; k < 4; k++) {
        const dz = z - along * (0.323 + k * 0.157)
        put(k < 2 ? 0x45617d : 0xdbcaae, side * 1.354, 0.087, dz, 0.299, 0.145, 0.124, 2)
        put(enamel, side * 1.354, 0.04, dz, 0.302, 0.052, 0.127, 2)
      }
    }
  }
}
