import type { Actor } from './actorStyle'
import type { WalkPlan } from './walk'
export type Classroom = { width: number; length: number; seatX: number[]; seatZ: number[] }

export function furniture(room: Classroom, meal: boolean) {
  const desks: number[][] = []
  if (!meal) for (const z of room.seatZ) for (const x of room.seatX) desks.push([x, z, 0])
  else
    for (const sign of [-1, 1])
      for (let j = 0; j < 7; j++)
        desks.push([sign * (room.width / 2 - 0.71), -2.31 + j * 0.78, (sign * Math.PI) / 2])
  return desks
}
const pi = Math.PI
export function castList(meal: boolean, room: Classroom) {
  const actors: Actor[] = []
  if (meal) {
    // Only reach for nearby dishes. The remaining guests serve themselves from their bowls.
    const plates: Record<number, [number, number, number]> = {
      2: [-2.25, 0.83, -2.31],
      3: [-2.25, 0.863, -1.34],
      12: [-2.22, 0.84, 0.045],
      4: [-2.33, 0.837, 0.73],
      18: [-2.25, 0.819, 1.4],
      17: [-2.18, 0.822, 2.03],
      5: [-1.67, 0.84, -0.36],
      11: [-1.59, 0.857, 1.32],
      15: [-1.62, 0.826, 1.74],
      13: [1.56, 0.844, -2.27],
      32: [1.59, 0.835, 0.37],
      19: [1.57, 0.839, 2.075],
      25: [2.19, 0.841, -1.25],
      31: [2.25, 0.823, 0.696],
      35: [2.29, 0.858, 1.32],
    }
    const ids = [
      [16, 2, 3, 9, 12, 4, 18, 17, 10],
      [6, 7, 8, 14, 5, 0, 11, 15],
      [29, 13, 24, 39, 34, 32, 37, 19],
      [26, 28, 25, 21, 27, 31, 35, 36, 20],
    ]
    for (const [j, row] of ids.entries()) {
      const s = j % 2 ? 1 : -1
      row.forEach((id, k) =>
        actors.push({
          id,
          pick: plates[id],
          x: (j > 1 ? 1.92 : -1.92) + s * (0.884 + 0.076 * Math.cos(id) + 0.022 * Math.sin(id * 1.41)),
          z:
            (j === 1 || j === 2
              ? [-2.93, -2.32, -1.72, -1.07, -0.39, 0.36, 1.04, 1.68][k]
              : -2.8 + k * 0.685) +
            0.043 * Math.sin(id),
          yaw: (-s * pi) / 2 + 0.28 * Math.sin(id * 1.67),
          action: 'meal',
        })
      )
    }
    // Keep the two table ends and the centre aisle open. Groups chat by
    // the blackboard, beside the lectern and along the two window bays.
    for (const [id, x, z, angle] of [
      [1, -1.23, 4.66, -1.73],
      [30, 1.09, 4.66, 1.38],
      [50, -0.55, -4.46, 0.79],
      [51, 0.48, -4.58, -0.74],
      [52, -3.26, -4.85, 0.55],
      [38, -3.07, 4.82, 1.89],
      [40, -2.11, 4.51, -1.32],
      [41, 2.12, 4.63, 2.08],
      [42, 3.25, 4.64, -2.24],
      [43, 4.08, -3.36, -0.62],
      [44, -4.02, 3.36, 1.3],
      [45, 4.04, 3.26, -1.5],
      [46, -4.11, -3.27, 2.28],
      [54, -2.44, -4.61, 0.32],
      [55, 2.51, -4.43, -0.61],
      [22, 1.49, -4.6, 0.51],
      [23, -1.52, -4.58, -0.59],
    ]) {
      actors.push({ id, x, z, yaw: angle, action: 'meal' })
    }
  } else {
    const seats = [9, 4, 5, 8, 0, 1, 6, 7, 10, 12, 11, 13, 2, 3, 14, 15]
    room.seatZ.forEach((z, r) =>
      room.seatX.forEach((x, j) => {
        const n = r * room.seatX.length + j,
          id = seats[n] ?? n
        actors.push({ x, z, id, action: 'sing', bookSide: n % 2 ? 1 : -1, yaw: -x * 0.038 })
      })
    )
    actors.push({ x: -1.93, z: 4.46, id: 48, action: 'lead', yaw: 2.97 })
  }
  return actors
}

export function roomPlan(room: Classroom, meal: boolean): WalkPlan {
  const w = room.width / 2,
    l = room.length / 2
  const boxes: WalkPlan['boxes'] = []
  function block(x: number, z: number, width: number, d: number, h: number) {
    boxes.push({ x, z, w: width, d, h, y: h / 2 })
  }
  // Podium and standing AC, followed by the two window piers and curtain rails.
  block(-0.17, 4.54, 1.99, 0.78, 1.06)
  block(3.68, -l + 0.32, 0.67, 0.67, 2.06)
  for (const s of [-1, 1]) block(s * (w - 0.115), 0, 0.23, 0.37, 2.95)
  if (meal) for (const sign of [-1, 1]) block(sign * 1.92, 0, 1.23, 6.42, 0.78)
  for (const [x, z, yaw] of furniture(room, meal)) {
    // Desk, chair back and the knee space below it. A player cannot land on a seat.
    block(x + 0.21 * Math.sin(yaw), z + 0.21 * Math.cos(yaw), meal ? 0.88 : 0.716, meal ? 0.716 : 0.88, 0.82)
  }
  return {
    people: castList(meal, room),
    boxes,
    ramps: [],
    bounds: [-w + 0.08, w - 0.08, -l + 0.11, l - 0.11],
    spawn: meal ? { x: 0, z: 3.79, yaw: 0, pitch: -0.216 } : { x: 0, z: 3.86, yaw: 0, pitch: -0.135 },
  }
}
