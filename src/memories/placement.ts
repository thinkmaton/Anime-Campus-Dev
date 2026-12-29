import type { Box } from '../player/physics'

export type Position = { x: number; y: number; z: number }
type Site = { building: string; offset: number[]; rotation: number }
type Campus = Array<{ id: string; position: number[]; rotation: number }>

// The local teaching wall is +Z. For both sites local +X points north,
// but compute the transform from the parent building so moving it moves the event too.
export function place(config: Site, buildings: Campus) {
  const b = buildings.find((b) => b.id === config.building)!
  if (b.rotation % 90 || config.rotation % 90) throw Error('活动区域必须按直角旋转')
  const turn = (b.rotation * Math.PI) / 180,
    angle = turn + (config.rotation * Math.PI) / 180
  const [u, v, w] = config.offset
  const x = b.position[0] + u * Math.cos(turn) + w * Math.sin(turn),
    y = b.position[1] + v,
    z = b.position[2] - u * Math.sin(turn) + w * Math.cos(turn)
  const c = Math.round(Math.cos(angle)),
    s = Math.round(Math.sin(angle))
  function world(a: number, b: number, h = 0) {
    return { x: x + c * a + s * b, y: y + h, z: z - s * a + c * b }
  }
  function local(p: Position, out: Position = { x: 0, y: 0, z: 0 }) {
    out.x = c * (p.x - x) - s * (p.z - z)
    out.y = p.y - y
    out.z = s * (p.x - x) + c * (p.z - z)
    return out
  }
  function obstacle(b: Box): Box {
    return { ...world(b.x, b.z, b.y), w: c ? b.w : b.d, d: c ? b.d : b.w, h: b.h }
  }
  return { x, y, z, angle, local, world, obstacle }
}
