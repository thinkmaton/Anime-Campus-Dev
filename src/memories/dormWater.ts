import * as T from 'three'
import { Batch } from '../world/outdoorsGeometry'
import type { DormAction } from './dorm'

type Panel = (b: Batch, x: number, z: number) => T.Mesh
type Tick = (time: number, dt: number) => void

// A single dynamic batch covers all three running taps, both pans and the
// shower. The particles are computed from phase so no timers outlive the room.
export function dormWater(group: T.Group, interactions: DormAction[], panel: Panel) {
  const water = new T.InstancedMesh(
    new T.SphereGeometry(0.5, 6, 4),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.74, depthWrite: false }),
    224
  )
  for (let i = 0; i < water.count; i++)
    water.setColorAt(i, new T.Color([0x8cd6f3, 0xd8faff, 0x6fcbed, 0xffffff][i % 4]))
  water.name = 'DormWater'
  water.instanceMatrix.setUsage(T.DynamicDrawUsage)
  water.frustumCulled = false
  water.visible = false
  water.count = 0
  group.add(water)
  const drop = new T.Object3D()
  const ticks: Tick[] = [],
    stops: (() => void)[] = []
  function bead(x: number, y: number, z: number, w: number, h: number, d = w, rx = 0, rz = 0) {
    drop.position.set(x, y, z)
    drop.rotation.set(rx, 0, rz)
    drop.scale.set(w, h, d)
    drop.updateMatrix()
    water.setMatrixAt(water.count++, drop.matrix)
  }
  function splash(t: number, x: number, y: number, z: number, r: number, n: number) {
    for (let i = 0; i < n; i++) {
      const a = i * 2.4,
        f = (t * 4.9 + i * 0.618) % 1
      const size = 0.021 - f * 0.014
      bead(x + Math.sin(a) * r * f, y + 0.245 * f * (1 - f), z + Math.cos(a) * r * f, size, size * 1.3)
    }
  }
  function valve(
    point: Omit<DormAction, 'label' | 'use'>,
    name: string,
    turn: (on: boolean) => void,
    flow: (t: number) => void
  ) {
    let running = false
    function set(on: boolean) {
      running = on
      turn(on)
    }
    interactions.push({
      ...point,
      label: () => (running ? '关闭' : '开启') + name,
      use() {
        set(!running)
      },
    })
    ticks.push((t) => {
      if (running) flow(t)
    })
    stops.push(() => set(false))
  }

  function tap(index: number, z: number) {
    const b = new Batch()
    b.beam(0xd69540, [0, 0, -0.076], [0, 0, 0.076], 0.026)
    b.beam(0xffd684, [-0.066, 0, 0], [0.066, 0, 0], 0.026)
    b.box(0x5887bb, [0, 0.014, 0], [0.031, 0.018, 0.031])
    const handle = panel(b, -1.882, z)
    handle.position.y = 1.246
    valve(
      { id: 'tap-' + index, x: -1.86, y: 1.23, z, reach: 1.82 },
      '水龙头',
      (on) => {
        handle.rotation.y = on ? 0.77 : 0
      },
      (t) => {
        bead(-1.75, 0.88, z, 0.023, 0.39)
        for (let i = 0; i < 5; i++) {
          const f = (t * 4.8 + i / 5) % 1
          bead(-1.75, 1.043 - 0.334 * f * f, z, 0.024 - 0.01 * f, 0.054 + f * 0.068)
        }
        splash(t, -1.75, 0.705, z, 0.104, 8)
      }
    )
  }

  function shower(z: number) {
    const b = new Batch()
    b.box(0x83a4b1, [0, 0.036, 0], [0.041, 0.132, 0.033])
    b.box(0x277eb4, [0, 0.099, 0], [0.049, 0.037, 0.046])
    const lever = panel(b, 1.91, z)
    lever.position.y = 1.28
    const gravity = 9.81,
      v0 = 1.4,
      height = 2.133 - 0.09
    const duration = (Math.sqrt(v0 * v0 + 2 * gravity * height) - v0) / gravity
    valve(
      { id: 'shower', x: 1.91, y: 1.28, z, reach: 1.55 },
      '淋浴',
      (on) => {
        lever.rotation.x = on ? 1.4 : 0
      },
      (t) => {
        // Diverging streams follow a ballistic arc and break into splashes.
        for (let i = 0; i < 14; i++) {
          const a = (i * Math.PI) / 7,
            dx = Math.cos(a),
            dz = Math.sin(a)
          const vx = -0.28 + 0.29 * dx,
            vz = -0.31 + 0.29 * dz
          for (let j = 0; j < 8; j++) {
            const s = ((t / duration + i * 0.381 + j / 8) % 1) * duration
            const speed = v0 + gravity * s
            bead(
              1.67 + 0.069 * dx + vx * s,
              2.133 - v0 * s - (gravity * s * s) / 2,
              z + 0.069 * dz + vz * s,
              0.009,
              Math.min(0.145, 0.025 * speed),
              0.009,
              -vz / speed,
              vx / speed
            )
          }
        }
        splash(t, 1.53, 0.09, z - 0.16, 0.27, 24)
      }
    )
  }

  function flush(index: number, x: number, z: number) {
    const b = new Batch()
    b.beam(0xcad7db, [0, 0, 0], [0, 0.042, 0], 0.071, 16)
    b.box(0x5ab4cb, [0, 0.043, 0], [0.03, 0.003, 0.009])
    const button = panel(b, x, z - 0.57)
    const reset = () => {
      remaining = 0
      button.position.y = 1.464
    }
    let remaining = 0
    reset()
    interactions.push({
      id: 'flush-' + index,
      x,
      y: 1.46,
      z: z - 0.51,
      reach: 1.22,
      label: () => (remaining > 0 ? '冲水中' : '冲水'),
      use() {
        if (!remaining) remaining = 2.1
      },
    })
    ticks.push((t, dt) => {
      if (!remaining) return
      remaining = Math.max(0, remaining - dt)
      button.position.y = remaining > 1.75 ? 1.437 : 1.464
      if (!remaining) return
      // Eddy contracts towards the outlet as the cistern finishes draining.
      const amount = Math.min(1, remaining * 2.4)
      const center = z - 0.145 * (1 - amount)
      bead(x, 0.087, center, 0.202 * amount, 0.018, 0.487 * amount)
      for (let i = 0; i < 14; i++) {
        const a = t * 8 + i * 2.4
        bead(
          x + Math.cos(a) * 0.073 * amount,
          0.096 + 0.014 * Math.sin(t * 16 + i),
          center + Math.sin(a) * 0.184 * amount,
          0.039 * amount,
          0.02,
          0.089 * amount
        )
      }
      splash(t, x, 0.097, z - 0.13, 0.077, 6)
    })
    stops.push(reset)
  }

  return {
    tap,
    shower,
    flush,
    stop() {
      for (const stop of stops) stop()
      water.visible = false
      water.count = 0
    },
    update(time: number, dt: number) {
      water.count = 0
      for (const tick of ticks) tick(time, dt)
      water.visible = water.count > 0
      if (water.visible) water.instanceMatrix.needsUpdate = true
    },
  }
}
