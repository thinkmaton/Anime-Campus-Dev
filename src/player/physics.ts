/** Y-up, metres. Box coordinates are centres. Ramp heights run from -axis to +axis. */
export type Box = { x: number; y: number; z: number; w: number; h: number; d: number; water?: true }
export type Ramp = Omit<Box, 'y' | 'h'> & { from: number; to: number; axis: 'x' | 'z' }
type Contact = { x: number; y: number; z: number; yaw: number; drive: number; speed: number; pose: string }

const HEIGHT = 1.77
const STEP = 0.252 // grandstand risers measure 24 cm
const EPS = 1e-6
const GRAVITY = 19.62
const JUMP_SPEED = 5.2

function footprint(box: Box, x: number, z: number, radius: number) {
  const dx = Math.max(0, Math.abs(x - box.x) - box.w * 0.5)
  const dz = Math.max(0, Math.abs(z - box.z) - box.d * 0.5)
  return dx * dx + dz * dz < radius * radius - EPS
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value))
}

// Segment against a solid, used for sight lines and to keep contact forces
// from passing through thin doors, railings or cubicle partitions.
export function blocked(
  boxes: Box[],
  from: { x: number; y: number; z: number },
  to: { x: number; y: number; z: number },
  margin = 0
) {
  const dx = to.x - from.x,
    dy = to.y - from.y,
    dz = to.z - from.z
  const end = 1 - margin / Math.max(0.001, Math.hypot(dx, dy, dz))
  return boxes.some((b) => {
    let enter = 0,
      exit = end
    for (const axis of ['x', 'y', 'z'] as const) {
      const span = (axis === 'x' ? b.w : axis === 'y' ? b.h : b.d) * 0.5
      const delta = to[axis] - from[axis],
        gap = b[axis] - from[axis]
      if (Math.abs(delta) < EPS) {
        if (Math.abs(gap) > span) return false
      } else {
        const a = (gap - span) / delta,
          c = (gap + span) / delta
        enter = Math.max(enter, Math.min(a, c))
        exit = Math.min(exit, Math.max(a, c))
        if (exit < enter) return false
      }
    }
    return exit > EPS && enter <= end
  })
}

/**
 * Vertical cylinder controller. A single scan per frame keeps live references
 * to nearby boxes (a door can move in-place). Bounded substeps then slide the
 * cylinder along each axis and resolve walking, falling and head clearance.
 */
export class Player {
  x = 0
  y = 0
  z = 0
  vx = 0
  vy = 0
  vz = 0
  grounded = true
  drive = 0
  teleportCount = 0
  private forwardSamples = 0
  private peers: Array<Contact & { stop: number }> = []
  private stale = 0

  setPeers(peers: readonly Contact[], sentX = this.x, sentZ = this.z) {
    this.forwardSamples = this.drive && peers.length ? this.forwardSamples + 1 : 0
    this.peers = peers.map((p) => {
      // Spend at most a quarter of the remaining gap per update. Positions
      // may be one poll out of phase while both players are sprinting.
      const sampled = Math.hypot(p.x - sentX, p.z - sentZ)
      return { ...p, stop: 0.61 + Math.max(0, sampled - 0.61) * 0.75 }
    })
    this.stale = 0
  }

  radius: number
  private readonly boxes: Box[]
  private readonly ramps: Ramp[]
  private readonly bounds: number[]
  private readonly nearby: Box[] = []
  private heldJump = false

  constructor(boxes: Box[], ramps: Ramp[], bounds: number[], radius = 0.28) {
    this.radius = radius
    this.boxes = boxes
    this.ramps = ramps
    this.bounds = bounds
  }

  teleport(x: number, z: number, y = 0) {
    this.teleportCount++
    this.setPeers([])
    this.drive = 0
    this.forwardSamples = 0
    this.x = clamp(x, this.bounds[0] + this.radius, this.bounds[1] - this.radius)
    this.z = clamp(z, this.bounds[2] + this.radius, this.bounds[3] - this.radius)
    this.y = Math.max(0, y)
    this.vx = this.vy = this.vz = 0
    this.heldJump = false
    this.scan(this.radius)
    const support = this.floor(this.y + STEP)
    this.grounded = Math.abs(this.y - support) <= STEP
    if (this.grounded) this.y = support
  }

  // Check a short level walk without moving the controller. A single bend lets
  // an arriving student go up a narrow aisle and turn in front of the desks.
  canWalkTo(x: number, z: number) {
    const radius = Math.max(this.radius, 0.28)
    if (
      x < this.bounds[0] + radius ||
      x > this.bounds[1] - radius ||
      z < this.bounds[2] + radius ||
      z > this.bounds[3] - radius
    )
      return false
    this.scan(Math.hypot(x - this.x, z - this.z) + radius)
    const segment = (ax: number, az: number, bx: number, bz: number) => {
      const samples = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.1)
      for (let i = 1; i <= samples; i++) {
        const px = ax + ((bx - ax) * i) / samples
        const pz = az + ((bz - az) * i) / samples
        if (Math.abs(this.floor(this.y + STEP, px, pz) - this.y) > 0.025) return false
        for (const b of this.nearby) {
          if (b.y + b.h / 2 <= this.y + 0.025 || b.y - b.h / 2 >= this.y + HEIGHT) continue
          if (footprint(b, px, pz, radius)) return false
        }
      }
      return true
    }
    return (
      segment(this.x, this.z, x, z) ||
      (segment(this.x, this.z, this.x, z) && segment(this.x, z, x, z)) ||
      (segment(this.x, this.z, x, this.z) && segment(x, this.z, x, z))
    )
  }

  private scan(margin: number) {
    let count = 0
    for (const b of this.boxes) {
      if (Math.abs(this.x - b.x) <= b.w * 0.5 + margin && Math.abs(this.z - b.z) <= b.d * 0.5 + margin)
        this.nearby[count++] = b
    }
    this.nearby.length = count
  }

  private floor(limit: number, x = this.x, z = this.z, oldX = x, oldZ = z) {
    let floor = 0
    for (const b of this.nearby) {
      const top = b.y + b.h * 0.5
      if (top > floor && top <= limit && footprint(b, x, z, this.radius)) floor = top
    }
    for (const r of this.ramps) {
      const dx = x - r.x,
        dz = z - r.z
      if (Math.abs(dx) > r.w * 0.5 || Math.abs(dz) > r.d * 0.5) continue
      const fraction = 0.5 + (r.axis === 'x' ? dx / r.w : dz / r.d)
      const y = r.from + fraction * (r.to - r.from)
      // An uphill stride can cross a ramp before a jumping player's feet
      // start falling. Sweep the previous footprint over this exact incline.
      const progress = r.axis === 'x' ? (x - oldX) / r.w : (z - oldZ) / r.d
      const before = r.from + clamp(fraction - progress, 0, 1) * (r.to - r.from)
      if (y > floor && Math.min(before, y) <= limit) floor = y
    }
    return floor
  }

  get headroom() {
    return Math.max(0, this.ceiling() - this.y)
  }

  private ceiling() {
    let maxFeet = Infinity
    for (const b of this.nearby) {
      const limit = b.y - b.h * 0.5 - HEIGHT
      if (limit >= this.y - EPS && limit < maxFeet && footprint(b, this.x, this.z, this.radius)) {
        maxFeet = limit
      }
    }
    return maxFeet
  }

  private slide(axis: 'x' | 'z', distance: number) {
    if (Math.abs(distance) < EPS) return
    const xAxis = axis === 'x'
    const start = this[axis]
    const across = xAxis ? this.z : this.x
    const bound = xAxis ? 0 : 2
    let end = clamp(start + distance, this.bounds[bound] + this.radius, this.bounds[bound + 1] - this.radius)
    const limit = this.y + (this.grounded ? STEP : EPS)
    for (const b of this.nearby) {
      if (b.y + b.h * 0.5 <= limit || b.y - b.h * 0.5 >= this.y + HEIGHT - EPS) continue
      const gap = Math.max(0, Math.abs(across - (xAxis ? b.z : b.x)) - (xAxis ? b.d : b.w) * 0.5)
      if (gap >= this.radius - EPS) continue
      const inset = Math.sqrt(this.radius * this.radius - gap * gap)
      const span = (xAxis ? b.w : b.d) * 0.5 + inset
      const center = b[axis]
      // Clamp against the near face. A newly closed door must still allow an exit.
      if (distance > 0 && start < center) end = Math.min(end, Math.max(start, center - span))
      if (distance < 0 && start > center) end = Math.max(end, Math.min(start, center + span))
    }
    this[axis] = end
    // Refuse a short step if the player would stand inside a low ceiling.
    if (this.grounded && this.floor(limit) > this.ceiling() + EPS) this[axis] = start
    if (Math.abs(this[axis] - start - distance) > EPS) {
      if (xAxis) this.vx = 0
      else this.vz = 0
    }
  }

  private vertical(dt: number, oldX: number, oldZ: number) {
    const support = this.floor(this.y + (this.grounded ? STEP : EPS), this.x, this.z, oldX, oldZ)
    if (this.grounded && support >= this.y - STEP) {
      this.y = support
      return
    }
    this.grounded = false
    this.vy -= GRAVITY * dt
    const next = this.y + this.vy * dt
    if (this.vy > 0 && next > support) {
      const top = this.ceiling()
      this.y = Math.min(next, top)
      if (next >= top) this.vy = 0
    } else if (next <= support) {
      this.y = support
      this.vy = 0
      this.grounded = true
    } else this.y = next
  }

  private contacts(h: number, yaw: number) {
    for (const p of this.peers) {
      const dx = p.x - this.x,
        dz = p.z - this.z
      if (Math.abs(this.y - p.y) > 1.02 || dx * dx + dz * dz > 10 ** 2) continue
      const distance = Math.hypot(dx, dz)
      if (distance < EPS) continue
      const nx = dx / distance,
        nz = dz / distance
      const toward = nx * this.vx + nz * this.vz
      const fresh = this.stale < 0.38
      const inbound = fresh && p.drive > 0.1 && Math.sin(p.yaw) * nx + Math.cos(p.yaw) * nz > 0.72
      const outbound = this.drive > 0.1 && -(Math.sin(yaw) * nx + Math.cos(yaw) * nz) > 0.72
      const opposed = inbound && outbound
      const gap = 0.61
      const stop = outbound && !inbound && this.forwardSamples >= 3 ? gap + (p.stop - gap) * 0.4 : p.stop
      if (distance > Math.max(stop + 0.15, 0.72)) continue
      const y = Math.max(p.y, this.y) + 0.7
      if (blocked(this.nearby, { x: this.x, y, z: this.z }, { x: p.x, y, z: p.z })) continue
      let limit = Math.max(0, (distance - stop) / h)
      if (inbound && !outbound && this.grounded && distance < gap + 0.085) {
        limit = -Math.min(2.5, p.drive * 0.7)
      } else if (distance < gap - 0.01 && !outbound) {
        limit = -Math.min(1.8, (gap - distance) * 5)
      } else if (opposed && distance < gap - 0.01) {
        limit = -Math.min(1.2, (gap - distance) * 4)
      }
      if (toward > limit) {
        this.vx -= (toward - limit) * nx
        this.vz -= (toward - limit) * nz
      }
    }
  }

  step(dt: number, desiredVx: number, desiredVz: number, jump: boolean, yaw = 0) {
    if (!(dt > 0)) return
    // Drop accumulated background-tab time. Short spatial steps keep even a
    // sprint at low frame rates from passing through narrow posts.
    const elapsed = Math.min(dt, 0.25)
    this.stale += dt
    if (this.stale > 0.65) this.peers = []
    const forward = -(desiredVx * Math.sin(yaw) + desiredVz * Math.cos(yaw))
    this.drive =
      this.grounded && forward > Math.hypot(desiredVx, desiredVz) * 0.7 ? Math.min(7.1, forward) : 0
    if (!this.drive) this.forwardSamples = 0
    const speed = Math.max(
      this.peers.length ? 2.5 : 0,
      Math.abs(desiredVx),
      Math.abs(desiredVz),
      Math.abs(this.vx),
      Math.abs(this.vz)
    )
    const n = Math.ceil(elapsed * Math.max(90, speed / 0.1))
    this.scan((this.peers.length ? 1.6 : this.radius) + speed * elapsed + EPS)
    if (jump && !this.heldJump && this.grounded) {
      this.grounded = false
      this.vy = JUMP_SPEED
    }
    this.heldJump = jump
    const h = elapsed / n
    for (let i = 0; i < n; ++i) {
      const response = 1 - Math.exp(-(this.grounded ? 18 : 6) * h)
      this.vx += (desiredVx - this.vx) * response
      this.vz += (desiredVz - this.vz) * response
      if (this.peers.length) this.contacts(h, yaw)
      const oldX = this.x,
        oldZ = this.z
      this.slide('x', this.vx * h)
      this.slide('z', this.vz * h)
      this.vertical(h, oldX, oldZ)
    }
  }
}
