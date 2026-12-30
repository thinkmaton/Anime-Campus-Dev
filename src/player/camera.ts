import type { Player } from './physics'

type Seat = { x: number; y: number; z: number; yaw: number }

// The campus seat marker is the top of the cushion. Both local and remote
// models use the same foot origin, slightly forward of the backrest.
export function seatedPose(seat: Seat) {
  return {
    x: seat.x - 0.055 * Math.sin(seat.yaw),
    y: Math.max(0, seat.y - 0.44),
    z: seat.z - 0.055 * Math.cos(seat.yaw),
    yaw: seat.yaw,
    seat,
  }
}

// Follow grounded height changes with a critically damped spring. Integrate
// the residual analytically so that the same step also feels smooth at 30 Hz.
// Airborne displacements pass straight through, including the start of a jump.
export class StepFollower {
  private arrival = -1
  private grounded = false
  private ground = 0
  private offset = 0
  private velocity = 0

  update(p: Player, dt: number) {
    if (this.arrival !== p.teleportCount || dt <= 0) {
      this.arrival = p.teleportCount
      this.velocity = this.offset = 0
    } else {
      if (this.grounded && p.grounded) this.offset += this.ground - p.y
      const rate = 24
      const decay = Math.exp(-dt * rate)
      const slope = this.velocity + rate * this.offset
      this.offset = (this.offset + slope * dt) * decay
      this.velocity = (this.velocity - slope * dt * rate) * decay
      // Leave room for the near plane when descending under a low lintel.
      if (this.offset > 0.02) this.offset = Math.min(this.offset, p.headroom + 0.02)
    }
    this.ground = p.y
    this.grounded = p.grounded
    return p.y + this.offset
  }
}
