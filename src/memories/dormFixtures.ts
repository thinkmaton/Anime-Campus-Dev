import * as T from 'three'
import { Batch } from '../world/outdoorsGeometry'
import type { Box } from '../player/physics'
import type { DormAction } from './dorm'
import { dormWater } from './dormWater'

type Point = { x: number; z: number }
type Update = (dt: number, eye?: Point) => void
const steel = 0x668497,
  jade = 0x338987,
  mint = 0x94c9c2

// Each hinge keeps its original index in the live collision array.
export function dormFixtures(group: T.Group, boxes: Box[]) {
  const interactions: DormAction[] = []
  const updates: Update[] = []
  const material = new T.MeshLambertMaterial({ vertexColors: true })
  function panel(batch: Batch, x: number, z: number) {
    const mesh = new T.Mesh(batch.finish(), material)
    mesh.position.set(x, 0, z)
    group.add(mesh)
    return mesh
  }
  const water = dormWater(group, interactions, panel)

  function hinge(
    point: Omit<DormAction, 'label' | 'use'>,
    labels: [string, string],
    initial: boolean,
    draw: (amount: number, action: DormAction) => void,
    blocked?: (p: Point) => boolean
  ) {
    let open = initial,
      phase = Number(open)
    const action: DormAction = {
      ...point,
      label: () => labels[Number(open)],
      use(player) {
        if (blocked?.(player)) return '请后退一步，让出门扇的位置'
        open = !open
      },
    }
    interactions.push(action)
    draw(phase, action)
    updates.push((dt, eye) => {
      // Stop before sweeping into someone who stepped forward mid-animation.
      if (phase === Number(open) || (eye && blocked?.(eye))) return
      phase = T.MathUtils.clamp(phase + (open ? 1 : -1) * dt * 2.3, 0, 1)
      draw(T.MathUtils.smoothstep(phase, 0, 1), action)
    })
  }

  function stall(index: number, z: number) {
    // Two linked leaves fold inward, leaving room to stand at the pan
    // and keeping the shared washstand aisle clear at every angle.
    const pivot = 0.58,
      jamb = z + 0.428,
      width = 0.426
    const leaves = [0, 1].map((side) => {
      const b = new Batch()
      b.box(jade, [width / 2, 1.145, 0], [width, 2.07, 0.036])
      b.box(mint, [width / 2, 1.44, 0], [0.361, 1.235, 0.042])
      for (let j = 0; j < 7; j++) b.box(0x67b4a8, [width / 2, 0.243 + j * 0.071, 0], [0.356, 0.045, 0.054])
      if (side) {
        b.box(steel, [0.348, 1.09, 0], [0.072, 0.17, 0.061])
        b.box(0xffcc73, [0.348, 1.094, 0], [0.047, 0.047, 0.115])
        for (const s of [-1, 1]) b.box(0xd7e8ed, [0.306, 1.094, s * 0.055], [0.134, 0.035, 0.029])
      }
      return panel(b, pivot, jamb)
    })
    const box = { x: pivot, y: 1.145, z, w: 0, h: 2.07, d: 0 }
    boxes.push(box)
    hinge(
      { id: 'stall-' + index, x: pivot, y: 1.1, z, reach: 2.08 },
      ['打开隔间门', '关上隔间门'],
      true,
      (amount, action) => {
        const angle = T.MathUtils.lerp(Math.PI / 2, 0.095, amount)
        const dx = width * Math.cos(angle),
          dz = width * Math.sin(angle)
        leaves[0].rotation.y = angle
        leaves[1].position.set(pivot + dx, 0, jamb - dz)
        leaves[1].rotation.y = Math.PI - angle
        box.x = pivot + dx / 2
        box.z = jamb - dz
        box.w = dx + 0.055
        box.d = 2 * dz + 0.046
        action.x = pivot + 0.1 * Math.cos(angle)
        action.z = jamb - (2 * width - 0.1) * Math.sin(angle) - 0.064 * Math.cos(angle)
      },
      (p) => p.x > 0.33 && p.x < 1.24 && Math.abs(p.z - z) < 0.66
    )
  }

  function locker(side: number) {
    const x = 1.46 * side,
      z = 3.01
    const leaves = [-1, 1].map((dir) => {
      const b = new Batch()
      for (const y of [0.528, 1.548]) {
        b.box(0xe5e6dc, [0, y, dir * 0.163], [0.037, 0.978, 0.327])
        b.box(0x293e52, [-side * 0.032, y, dir * 0.276], [0.029, 0.109, 0.034])
        for (let i = 0; i < 3; i++)
          b.box(steel, [-side * 0.022, y + 0.31 + i * 0.043, dir * 0.163], [0.012, 0.014, 0.19])
        b.box(0xfff6d1, [-side * 0.022, y + 0.19, dir * 0.163], [0.014, 0.067, 0.18])
        b.box(jade, [-side * 0.031, y + 0.19, dir * 0.163], [0.007, 0.013, 0.12])
      }
      return panel(b, x, z - dir * 0.333)
    })
    const box = { x, y: 1.04, z, w: 0.08, h: 2.08, d: 0.69 }
    boxes.push(box)
    hinge(
      { id: side < 0 ? 'locker-left' : 'locker-right', x: x - side * 0.04, y: 1.45, z, reach: 2.08 },
      ['打开储物柜', '关上储物柜'],
      false,
      (amount, action) => {
        const angle = side * amount * 1.54
        leaves[0].rotation.y = angle
        leaves[1].rotation.y = -angle
        const travel = 0.33 * Math.sin(angle)
        box.x = x - travel / 2
        box.w = 0.08 + Math.abs(travel)
        action.x = x - travel - side * 0.04
      },
      (p) => p.x * side > 0.89 && p.z > 2.45
    )
  }

  function curtains() {
    const cloth = [-1, 1].map((s) => {
      const b = new Batch()
      for (let i = 0; i < 12; i++) {
        const x = -s * (i + 0.5) * 0.089
        const z = 0.021 * (i % 2)
        b.box(i % 2 ? 0x154c38 : 0x246a4c, [x, 1.91, z], [0.091, 1.747, 0.034])
        b.box(0x43835d, [x, 1.113, z + 0.018], [0.091, 0.032, 0.006])
        b.box(steel, [x, 2.807, 0], [0.024, 0.084, 0.046])
      }
      return panel(b, 0.87 + s * 1.063, -3.243)
    })
    hinge(
      { id: 'curtain', x: 0.82, y: 2.02, z: -3.16, reach: 2.17 },
      ['拉开窗帘', '合上窗帘'],
      true,
      (amount) => {
        for (const side of cloth) side.scale.x = 1 - amount * 0.766
      }
    )
  }

  let then = 0
  return {
    interactions,
    stall,
    locker,
    curtains,
    ...water,
    update(time: number, eye?: Point) {
      const dt = Math.max(0, time - then)
      then = time
      for (const step of updates) step(dt, eye)
      water.update(time, dt)
    },
  }
}
