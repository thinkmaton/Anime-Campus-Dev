import meeting from '../../data/meeting.json'
import { crest, mintBrush } from './crest'
import * as T from 'three'

type Outfit = 'polo' | 'blue' | 'jacket' | 'pink' | 'teacher' | 'coach' | 'check' | 'grey' | 'white'
type PupilCut = 'buzz' | 'bob' | 'pony' | 'long' | 'bun'
type Hair = PupilCut | 'crop' | 'spikes' | 'sweep'

// Local metres. Both the speaker and the seated pupils use this mark.
export const meetingLectern = meeting.lectern

export interface Actor {
  /** Index into the anonymous costume sheet, shared between scenes. */
  id: number
  x: number
  z: number
  y?: number
  yaw: number
  action: 'sing' | 'meal' | 'stretch' | 'lead'
  listener?: boolean // Same seated rig as the song, with attention on the teacher.
  outfit?: Outfit
  hair?: Hair
  glasses?: boolean
  height?: number
  longSleeve?: boolean
  delay?: number
  bookSide?: -1 | 1 // Side of the stack in desk space.
  pick?: [number, number, number] // Dish surface in room coordinates.
  lunge?: (t: number) => number
}

type Look = [Hair, boolean, number, Outfit?]
const sheet: [PupilCut, boolean, number][] = [
  ['pony', false, 1.64],
  ['pony', false, 1.61],
  ['buzz', true, 1.74],
  ['buzz', true, 1.69],
  ['buzz', false, 1.78],
  ['bun', false, 1.63],
  ['bob', true, 1.59],
  ['long', false, 1.66],
  ['pony', false, 1.6],
  ['buzz', false, 1.75],
  ['buzz', true, 1.71],
  ['bob', false, 1.61],
  ['buzz', false, 1.73],
  ['buzz', true, 1.76],
  ['long', true, 1.65],
  ['pony', true, 1.67],
  ['bun', false, 1.6],
  ['buzz', true, 1.8],
  ['buzz', false, 1.72],
  ['buzz', false, 1.7],
  // Seats obscured in the reference are costume variations, not identities.
  ['bun', true, 1.62],
  ['bob', false, 1.59],
  ['buzz', false, 1.76],
  ['buzz', true, 1.72],
  ['buzz', true, 1.8],
  ['long', true, 1.62],
  ['pony', false, 1.66],
  ['bob', false, 1.67],
  ['bun', false, 1.58],
  ['buzz', true, 1.79],
  ['buzz', false, 1.73],
  ['pony', false, 1.63],
  ['buzz', true, 1.68],
  ['long', false, 1.59],
  ['buzz', false, 1.75],
  ['bob', true, 1.65],
  ['pony', true, 1.64],
  ['buzz', false, 1.7],
  ['long', true, 1.6],
  ['buzz', true, 1.77],
  ['buzz', true, 1.81],
  ['buzz', false, 1.79],
  ['pony', false, 1.58],
  ['bun', true, 1.68],
  ['bob', false, 1.64],
  ['long', false, 1.68],
  ['buzz', true, 1.74],
  ['buzz', false, 1.78],
  ['pony', true, 1.59],
  ['buzz', true, 1.8],
]
const special: Look[] = [
  ['bob', false, 1.61, 'grey'],
  ['bob', true, 1.59, 'pink'],
  ['crop', true, 1.73, 'teacher'],
  ['crop', false, 1.76, 'coach'],
  ['sweep', true, 1.71, 'check'],
  ['long', false, 1.64, 'white'],
]
export function style(a: Actor) {
  const i = a.id
  const [hair, glasses, height, outfit] = (i >= 50 && special[i - 50]) || sheet[i % sheet.length]
  // Uniform haircuts stay the same when the activity changes. The soloist
  // and adults have purpose-built silhouettes outside the pupil wardrobe.
  const cut = i < 50 && a.action !== 'lead' ? hair : (a.hair ?? hair)
  const long = ['pony', 'bun', 'bob', 'long'].includes(cut)
  const meal = a.action === 'meal'
  const jacket = meal
    ? [15, 27, 38].includes(i)
    : a.action === 'sing'
      ? ![0, 2, 6, 9, 10, 14, 18, 24, 25, 31, 34, 38, 41, 45].includes(i)
      : i % 3 !== 2
  const uniform = a.outfit ?? outfit ?? (jacket ? 'jacket' : long ? 'blue' : 'polo')
  const sleeves =
    a.longSleeve ??
    (uniform === 'jacket' ||
      (uniform === 'blue' && (!meal || [7, 25, 36].includes(i))) ||
      uniform === 'teacher')
  const hue =
    cut === 'buzz'
      ? [0x353441, 0x403745, 0x353646, 0x302f40, 0x42343b][i % 5]
      : [0x453342, 0x533842, 0x423549, 0x2f3044, 0x5d4140, 0x332c40, 0x38384d][i % 7]
  const skin = [0xffddc7, 0xffdfcd, 0xf6bfa6, 0xffcfb4, 0xfbc7a8, 0xffd6bb, 0xffe0c9][i % 7]
  return {
    i,
    cut,
    glasses: a.glasses ?? glasses,
    height: a.height ?? height,
    uniform,
    sleeves,
    long,
    hue,
    skin,
  }
}
export type Style = ReturnType<typeof style>

// The top strip contains the face drawings and hair highlights.
// The lower tiles are projected on the front/back panels of each shirt.
export function paintWardrobe() {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 1024
  const g = c.getContext('2d')!
  const ellipse = (x: number, y: number, w: number, h: number, color: string | CanvasGradient) => {
    g.fillStyle = color
    g.beginPath()
    g.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
    g.fill()
  }
  const path = (s: string, fill: string) => {
    g.fillStyle = fill
    g.fill(new Path2D(s))
  }
  g.fillStyle = '#fff'
  g.fillRect(992, 0, 32, 32)
  // Four variations on the same eye drawing fit the unused upper edge of the
  // clothing atlas. Curves and glints stay sharp when walking past a pupil.
  const shade = (x: number, y: number, a: number, b: number, stops: string[]) => {
    const gradient = g.createLinearGradient(x, y, a, b)
    stops.forEach((col, i) => gradient.addColorStop(i / (stops.length - 1), col))
    return gradient
  }
  for (let i = 0; i < 4; i++) {
    g.save()
    g.translate(i * 160, 0)
    const fine = i < 2
    const iris = [
      ['#2d202e', '#51323f', '#ac6549', '#ffc777'],
      ['#221c38', '#3d385b', '#8d7393', '#fad5be'],
      ['#1d1930', '#363044', '#8d6446', '#f8bd75'],
      ['#191f32', '#30374e', '#547085', '#98d5d6'],
    ][i]
    const outline = [
      'M10 87 Q58 21 139 49 C135 111 115 131 69 125 Q27 121 10 87',
      'M10 82 Q60 22 138 54 C137 119 96 139 54 122 Q29 114 10 82',
      'M11 82 Q58 18 142 50 Q135 128 73 121 Q38 118 11 82',
      'M11 81 Q70 23 143 51 Q119 128 77 118 Q37 115 11 81',
    ][i]
    g.save()
    g.clip(new Path2D(outline))
    g.fillStyle = shade(0, 40, 0, 102, ['#a3899c', '#f3eaf1', '#fffdf9'])
    g.fillRect(0, 0, 160, 160)
    const cx = 72 + (i % 2) * 3,
      cy = fine ? 81 : 79,
      rx = fine ? 38 : 35,
      ry = fine ? 47 : 40
    // Iris sprites get their own strip inside the same atlas. The whites and
    // lashes remain fixed while the gaze slides under them in the shader.
    g.restore()
    g.save()
    g.translate(305 + i * 92 - i * 160, 213)
    g.scale(0.74, 0.74)
    g.translate(-cx, -cy)
    g.beginPath()
    g.ellipse(cx, cy, rx + 2, ry + 3, 0, 0, 2 * Math.PI)
    g.clip()
    ellipse(cx, cy, rx + 2, ry + 3, iris[0])
    ellipse(cx, cy, rx - 1, ry - 1, shade(0, 53, 0, cy + ry, iris))
    ellipse(cx, cy - 3, rx * 0.48, ry * 0.6, iris[0])
    for (let k = 0; k < 13; k++) {
      const a = 0.39 + k * 0.194
      ellipse(
        cx + Math.cos(a) * (rx - 6),
        cy + Math.sin(a) * (ry - 6),
        1 + (k % 2),
        2 + (k % 3),
        k % 2 ? '#fff8cd5e' : '#ffe79160'
      )
    }
    path('M31 72 Q61 58 89 63 Q109 61 113 80 L124 37 L39 29Z', '#1a183355')
    ellipse(cx - 15, cy - 13, 10, 11, '#fffdfa')
    ellipse(cx - 3, cy - 24, 4, 4, '#ffecd4')
    ellipse(cx + 21, cy + 14, 5, 6, '#fff8ec')
    ellipse(cx + 14, cy + 23, 2, 3, '#ffe8ad')
    g.restore()
    const ink = shade(28, 35, 27, 90, ['#342037', '#241b2b', '#824946'])
    g.fillStyle = ink
    g.fill(
      new Path2D(
        [
          'M6 95 Q47 23 128 39 Q142 42 149 27 L145 46 L156 43 Q142 60 135 88 L133 56 Q58 24 6 95',
          'M7 89 Q49 24 131 43 L151 35 L143 47 L155 48 Q143 61 137 80 L134 61 Q58 27 7 89',
          'M6 89 Q44 19 144 39 L137 73 L134 52 Q54 28 6 89',
          'M8 88 Q38 42 77 37 L146 39 L134 68 L136 53 Q48 39 8 88',
        ][i]
      )
    )
    path(
      fine ? 'M128 101 Q118 124 81 126 Q110 121 128 101' : 'M131 91 Q117 112 89 114 Q116 109 131 91',
      '#734548'
    )
    if (fine) path('M129 100 L137 91 L134 104 M135 62 L153 58 L140 68', '#42273a')
    path(fine ? 'M23 52 Q68 8 125 29 Q66 14 23 52' : 'M34 44 Q62 24 110 29 Q67 24 34 44', '#a15c5488')
    g.restore()
  }
  // The corners stay a little higher than the centre while singing.
  g.save()
  g.translate(640, 0)
  path('M9 37 Q89 71 181 34 C160 137 124 153 80 146 Q37 140 9 37', '#783b46')
  path('M19 49 Q92 78 173 46 Q146 130 104 138 Q43 144 19 49', '#8b384c')
  path('M24 48 Q90 75 166 46 L153 61 Q82 82 34 62Z', '#fff7ed')
  path('M50 121 Q83 94 138 118 Q100 157 50 121', '#ef878a')
  g.restore()
  // The face tint multiplies each student's individual complexion in linear space.
  g.save()
  g.translate(834, 0)
  g.fillStyle = '#fff'
  g.fillRect(0, 0, 153, 168)
  for (const x of [34, 118]) {
    const bloom = g.createRadialGradient(x, 93, 1, x, 93, 28)
    bloom.addColorStop(0, '#ffadae67')
    bloom.addColorStop(0.59, '#ffb6af37')
    bloom.addColorStop(1, '#ffc7c000')
    ellipse(x, 93, 32, 31, bloom)
    for (let j = 0; j < 3; j++) {
      g.strokeStyle = '#cd74766b'
      g.lineWidth = 1
      g.beginPath()
      g.moveTo(x - 6 + j * 4, 95)
      g.lineTo(x - 4 + j * 4, 91)
      g.stroke()
    }
  }
  // Keep the painted shadow registered to the bridge at all three LODs.
  // The small warm underside stays readable when sky fill softens the nose.
  const nose = g.createRadialGradient(75.5, 96, 0, 75.5, 96, 10)
  nose.addColorStop(0, '#e4937452')
  nose.addColorStop(1, '#ecab9000')
  ellipse(75.5, 96, 10, 10, nose)
  path('M75 78 Q74 88 69 94 L75 99 L80 96 Q73 95 75 78', '#c37a6e47')
  path('M70 94 Q73 96 77 96 L80 95 Q77 99 75 99 Z', '#a65c568f')
  ellipse(76.2, 92.6, 1.55, 1.8, '#fffdf9e6')
  g.restore()
  // Delicate broken highlights on the glossy arc of a hair lock.
  g.save()
  g.translate(0, 179)
  g.fillStyle = shade(0, 0, 0, 72, ['#e5ecff', '#cec4e6', '#cabcc8', '#a797b8'])
  g.fillRect(0, 0, 256, 74)
  for (let i = 0; i < 14; i++) {
    const x = 6 + i * 18,
      y = 28 + Math.sin(i * 3.63) * 2
    g.fillStyle = '#fff4ee'
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x + 11, y - 1)
    g.lineTo(x + 8, y + 7 - (i % 4))
    g.lineTo(x + 2, y + 5)
    g.fill()
  }
  g.restore()
  const emblem = crest()
  g.imageSmoothingQuality = 'high'
  for (let i = 0; i < 6; i++) {
    g.save()
    g.translate((i % 3) * 336, 256 + Math.floor(i / 3) * 384)
    g.fillStyle = i === 1 ? '#99dcf0' : '#fff'
    g.fillRect(0, 0, 336, 384)
    if (i === 0) mintBrush(g, false)
    if (i === 2) {
      g.fillStyle = '#92a0bb'
      g.fillRect(166, 112, 4, 269)
      g.fillStyle = '#3f5166'
      g.fillRect(164, 108, 8, 19)
      path('M29 307 L94 260 L39 312 M307 307 L242 260 L297 312', '#8093ac')
    }
    if (i === 3 || i === 0 || i === 1) {
      for (let j = 0; j < 3; j++) {
        ellipse(168, 65 + j * 18, 4, 4, '#8a9ba9')
        ellipse(168, 64 + j * 18, 3, 3, '#ffffff')
      }
    }
    if (i === 3) {
      for (let u = 0; u < 336; u += 40) {
        g.fillStyle = '#31323db3'
        g.fillRect(u, 0, 17, 384)
        g.fillRect(0, u, 336, 17)
      }
    }
    if (i === 4)
      for (let u = 0; u < 14; u++)
        for (let v = 0; v < 14; v++) ellipse(u * 25, v * 30 + (u % 2) * 13, 5, 5, '#34405a')
    if (i === 5) {
      g.scale(0.2, 1)
      path('M0 0 H88 V176 H248 V0 H274 V175 L336 178 V384 H0 V176 L62 175 V0', '#252337')
      path('M0 0 H62 V164 L0 176', '#fff')
    }
    g.restore()
  }
  // The last garment only needs a narrow tile for its solid straps. Use
  // the balance for one shared high-resolution stamp and right sleeve print.
  g.drawImage(emblem, 760, 774, 240, 240)
  mintBrush(g, true)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
