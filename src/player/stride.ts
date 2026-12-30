// Distances are in the player's bind-pose metres. Phase is a full left/right
// cycle, with phase zero at the right heel strike. The campus walker tops out
// at 3.6 m/s and sprinting at 7.1 m/s. Blend by real speed so remote players,
// touch sprint and keyboard sprint share the same acceleration and braking.
const tau = Math.PI * 2
const mix = (a: number, b: number, t: number) => a + (b - a) * t
export type Travel = { vx: number; vz: number }
// Match the ordinary student rig in memories/actors.ts, in bind-pose metres.
const standingHip = 0.895
function ease(x: number) {
  const u = Math.max(0, Math.min(1, x))
  return u * u * (3 - 2 * u)
}

export class Stride {
  phase = 0
  run = 0
  walk = 0
  airborne = false
  hip = standingHip
  swing = 0
  side = 0
  support = 0
  // Step targets are reused each frame, including in the remote avatar pool.
  readonly feet = [-1, 1].map((side) => ({ side, x: 0, y: 0, z: 0, pitch: 0, arm: 0 }))

  update(
    speed: number,
    grounded: boolean,
    dt: number,
    crouch: number,
    sit: number,
    travel?: Travel,
    yaw = 0
  ) {
    // The student faces +Z in the bind pose and is turned by PI in the
    // player group. Project the actual motion onto those two local axes.
    let across = 0,
      forward = 1
    const distance = travel && Math.hypot(travel.vx, travel.vz)
    if (travel && distance && grounded) {
      const c = Math.cos(yaw),
        s = Math.sin(yaw)
      across = (travel.vz * s - travel.vx * c) / distance
      forward = -(travel.vx * s + travel.vz * c) / distance
    }
    const lateral = Math.abs(across)
    // Begin a shuffle by opening the leading foot from a narrow stance.
    if (this.walk < 0.01 && speed > 0.09 && lateral > 0.5) this.phase = across > 0 ? 0.5 : 0
    this.walk = grounded ? ease(speed / 1.55) * (1 - sit) : 0
    this.run = grounded ? ease((speed - 3.7) / 2.2) * (1 - crouch) * (1 - sit) : 0
    const { run, walk } = this
    this.side = across * walk
    const rate = mix(1 + 0.32 * Math.min(3.6, speed), 2.15 + 0.05 * (speed - 3.6), run)
    if (grounded) this.phase = (this.phase + dt * rate * Math.min(1, speed / 0.8)) % 1
    const duty = mix(0.52, 0.302, run)
    // Transfer weight to the planted leg at the middle of each side step.
    this.support = lateral * walk * Math.cos(tau * (this.phase - duty / 2))
    const span = Math.min(0.44 + 0.06 * run, (speed * duty) / (2 * rate)) * (1 - sit) * (1 - 0.33 * crouch)
    // Walk has double support at transfer. Run has a brief suspension phase,
    // with the hips lowest at mid-stance and highest midway through flight.
    const pulse = 0.5 - 0.5 * Math.cos(tau * (this.phase * 2 - duty))
    const sway = grounded ? walk * Math.cos(tau * this.phase + 0.19) : 0.56
    this.swing = sway * forward
    this.airborne = grounded && run > 0 && this.phase % 0.5 > duty
    this.hip =
      mix(mix(standingHip, 0.553, crouch), 0.545, sit) -
      0.058 * sway * sway * (1 - run) +
      run * (-0.116 + (0.134 - 0.062 * lateral) * pulse)

    for (const foot of this.feet) {
      const d = foot.side,
        t = (this.phase + (d > 0 ? 0 : 0.5)) % 1
      const stride = t / duty
      const recovery = Math.max(0, (t - duty) / (1 - duty))
      const release = ease((stride - 0.66) / 0.34) * (1 - ease((recovery - 0.225) / 0.446))
      const heel = 1 - ease(stride / 0.28) + ease((recovery - 0.69) / 0.28)
      // Rotate around the toe when pushing off and around the heel when
      // planting. The change in ankle height prevents the shoe crossing the floor.
      const pitch = grounded
        ? forward * walk * ((0.281 + 0.7 * run) * release - 0.113 * heel)
        : d > 0
          ? 0.14
          : 0.53
      const ankle = 0.088 * Math.cos(pitch) + Math.sin(pitch) * (pitch > 0 ? 0.15 : -0.084)
      const lift = grounded
        ? walk * (0.088 + (0.273 - 0.17 * lateral) * run) * Math.sin(Math.PI * recovery) ** 1.4
        : d > 0
          ? 0.21
          : 0.29
      const reach = stride <= 1 ? 1 - 2 * stride : 2 * ease((recovery - 0.11) / 0.77) - 1
      // Both shoes move opposite the ground travel during support. Offset
      // their tracks symmetrically so the trailing shoe closes without crossing.
      const stance = 0.069 - 0.01 * walk + 0.026 * crouch + 0.014 * sit
      foot.x = d * stance + 0.37 * span * (d * lateral + across * reach)
      foot.y = ankle + lift
      foot.z = grounded ? forward * (span * reach - 0.067 * run) + 0.461 * sit : d > 0 ? 0.303 : -0.29
      foot.pitch = pitch
      foot.arm =
        0.07 + 0.13 * walk + 0.231 * run + d * this.swing * (0.405 + 0.53 * run) - 0.42 * crouch - 0.18 * sit
    }
  }
}
