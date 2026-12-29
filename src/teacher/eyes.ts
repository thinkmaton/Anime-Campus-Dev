import type { Group } from 'three'
import { bell, C, cos, mix, paint, PI, pigment, Quilt, sin, V } from '../atelier/surface'

// Both eyes use the same eyelid line and a separate directional catchlight.
// Paint the smile into the lower eyelids as well as into the mouth.
function ink(side: number) {
  return paint('T01_Hazel_' + side, 768, 512, (g) => {
    g.scale(768 / 660, 512 / 440)
    const path = (d: string, c: string | CanvasGradient) => {
      g.fillStyle = c
      g.fill(new Path2D(d))
    }
    const oval = (x: number, y: number, w: number, h: number, c: string | CanvasGradient, r = 0) => {
      g.fillStyle = c
      g.beginPath()
      g.ellipse(x, y, w, h, r, 0, 2 * PI)
      g.fill()
    }
    const grad = (a: number, b: number, ...stops: string[]) => {
      const col = g.createLinearGradient(0, a, 0, b)
      stops.forEach((s, i) => col.addColorStop(i / (stops.length - 1), s))
      return col
    }
    path('M60 258C87 64 358 -12 593 159L539 255Q382 123 60 258', grad(44, 222, '#dc655200', '#ad4e4b84'))
    path('M97 175 Q243 7 483 99 Q256 25 97 175', '#a35243')
    path('M481 101Q536 120 571 154Q548 125 481 101', '#ac5947')
    const white =
      'M62 259 C134 97 340 66 487 130 Q544 154 565 193 Q536 299 428 303 Q285 282 191 298 Q96 290 62 259'
    g.save()
    g.clip(new Path2D(white))
    g.fillStyle = grad(105, 285, '#a899ac', '#d9ccda', '#fffbf2', '#fff9f4')
    g.fillRect(0, 0, 660, 440)
    oval(83, 255, 46, 29, '#f9958191')
    g.save()
    g.translate(302, 202)
    g.scale(0.985, 0.91)
    oval(0, 0, 120, 132, grad(-112, 126, '#191323', '#361f27', '#754038'))
    oval(0, -4, 109, 124, grad(-90, 129, '#211828', '#432634', '#895043', '#de985d'))
    for (let i = 0; i < 56; i++) {
      g.save()
      g.rotate((i * PI) / 28)
      path('M-2 65Q-3 87 -6 105L3 108L0 81Z', i % 2 ? '#ffcc7639' : '#2f181838')
      g.restore()
    }
    oval(1, -7, 68, 89, grad(-84, 86, '#211325', '#311c26', '#5d3331'))
    oval(2, -6, 55, 77, '#241626')
    path('M-86 50 Q4 122 84 48 Q27 147 -86 50', '#ffcd877c')
    path('M-52 79 Q-6 107 49 78 Q13 103 -52 79', '#fff5b2ac')
    oval(0, -64, 103, 43, '#ae91c026')
    g.scale(side, 1)
    const glow = g.createRadialGradient(-51, -41, 1, -51, -41, 53)
    glow.addColorStop(0, '#fffaff')
    glow.addColorStop(1, '#ffefe700')
    oval(-51, -41, 53, 53, glow)
    oval(-51, -41, 20, 23, '#fffdf6', 0.7)
    oval(-25, -67, 9, 11, '#f0fcff', 0.6)
    oval(52, 54, 11, 8, '#ffe8c5', -0.33)
    oval(70, 30, 5, 5, '#ffeddb')
    oval(69, -15, 10, 13, '#faf9ff', 0.38)
    oval(-68, 39, 7, 4, '#ffbf86', 0.7)
    g.restore()
    path('M35 105L560 82L578 235C408 109 213 96 34 282Z', '#39223829')
    g.restore()
    path(
      'M55 263 C102 106 331 36 499 116 Q564 149 605 91 Q601 134 569 147 L622 128 Q606 156 566 171 Q578 228 499 281 Q538 233 531 188 C439 90 178 93 55 263Z',
      grad(70, 270, '#2d1c23', '#331c25', '#5e3037', '#9d564c')
    )
    path('M459 106Q546 123 549 79Q550 112 527 126Z', '#39202a')
    path('M561 181 Q591 186 610 165 Q605 187 552 201', '#46212a')
    path('M549 234 Q565 241 581 221 Q571 242 544 249', '#713235')
    path('M361 299Q507 320 551 230Q516 318 407 308L361 299', '#6b3732')
    path('M75 268Q92 299 211 299Q112 306 75 268', '#bd6961')
    path('M226 316Q361 300 474 325Q346 311 226 316', '#dd767241')
    path('M413 308Q440 311 465 304Q440 318 413 308', '#fff6eb')
    oval(477, 334, 14, 3, '#fffbe4ae', 0.05)
  })
}

export function smilingEyes(group: Group, z: (x: number, y: number) => number) {
  for (const d of [-1, 1]) {
    const eye = new Quilt()
    eye.sheet(
      32,
      19,
      (u, v) => {
        const dx = mix(11.8, 73, u)
        const x = d * dx,
          y = 107 + (v - 0.5) * 37.9 + u * 0.9 - 0.4 * d
        const curve = bell((dx - 41) / 22) * bell((y - 107) / 14)
        return [V(x, y, z(x, y) + 1.05 + 5.1 * curve), C(0xffffff), u, v]
      },
      d < 0
    )
    const material = pigment('Smiling eyes', ink(d))
    material.transparent = true
    material.alphaTest = 0.06
    material.depthWrite = false
    const mesh = eye.add(group, 'Eye_' + d, material)
    mesh.renderOrder = 1
  }
}
