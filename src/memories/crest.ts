// Hand-built embroidery approximating the school's published colours and layout.
// The website's logo, fonts and photos are not sampled by the game.
export function crest() {
  const stamp = document.createElement('canvas')
  stamp.width = stamp.height = 384
  const g = stamp.getContext('2d')!
  g.translate(192, 192)
  const blue = '#17467b',
    red = '#b42d42',
    white = '#fff9ed',
    green = '#07694d'
  const disc = (r: number, c: string) => {
    g.fillStyle = c
    g.beginPath()
    g.arc(0, 0, r, 0, Math.PI * 2)
    g.fill()
  }
  const fill = (p: string, c: string) => {
    g.fillStyle = c
    g.fill(new Path2D(p))
  }
  disc(190, blue)
  disc(181, white)
  disc(175, blue)
  disc(170, red)
  disc(109, blue)
  disc(103, white)
  // Swept roof, outer columns, second landing and central arch.
  fill('M-91 -42 Q-68 -39 -54 -61 H54 Q68 -39 91 -42 L67 -28 V24 H91 L88 32 H-88 L-91 24 H-67 V-28 Z', green)
  fill('M-57 -39 H57 Q0 -35 -57 -39 M-50 -32 H50 L33 -27 V-6 L55 7 V24 H-54 V7 L-33 -6 V-27 Z', white)
  fill(
    'M-31 -26 H31 V-9 H-31 Z M-49 -22 H-36 V-6 L-49 2 Z M49 -22 H36 V-6 L49 2 Z M-13 24 V8 C-13 -8 13 -8 13 8 V24 Z',
    green
  )
  for (const d of [-1, 1]) {
    g.save()
    g.scale(d, 1)
    fill('M10 24 L44 5 H55 V10 H45 L14 24 Z M16 15 V-6 H19 V13 Z', green)
    g.restore()
  }
  fill('M-87 36 H87 A94 94 0 0 1 -87 36Z', green)
  g.fillStyle = white
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = 'bold 26px Arial,sans-serif'
  g.fillText('1 9 3 4', 0, 55)
  const lettering = (text: string, upper: boolean) => {
    g.font = upper ? 'bold 39px "Kaiti SC",KaiTi,serif' : '900 17px Arial,sans-serif'
    const span = upper ? 1.84 : 3.39
    Array.from(text).forEach((v, i) => {
      g.save()
      g.rotate(span * (i / (text.length - 1) - 0.5) * (upper ? 1 : -1))
      g.fillText(v, 0, upper ? -139 : 139)
      g.restore()
    })
  }
  lettering('中山纪念中学', true)
  lettering('SUN YAT-SEN MEMORIAL MIDDLE SCHOOL', false)
  return stamp
}

// Both printed parts use the same palette. The right upper sleeve is UV
// unwrapped separately, so the motif twists with the elbow instead of the view.
export function mintBrush(g: CanvasRenderingContext2D, sleeve: boolean) {
  const path = (p: string, c: string) => {
    g.fillStyle = c
    g.fill(new Path2D(p))
  }
  const mint = '#70cbb0',
    jade = '#2ba781',
    ink = '#263438',
    shadow = '#1f735c'
  if (sleeve) {
    // Keep a white margin for mipmaps.
    g.save()
    g.translate(750, 646)
    g.scale(0.75, 1.52)
    g.fillStyle = '#fff'
    g.fillRect(0, 0, 340, 80)
    g.transform(1, -0.105, 0, 1, 0, 20)
    path('M155 26 C203 23 230 12 305 18 L322 26 Q250 17 212 24 Q188 26 155 26', mint)
    path('M158 38 L193 33 L178 33 Q230 24 276 24 L317 26 L326 36 Q276 30 240 35 L249 33 Q206 38 158 38', jade)
    path('M166 38 Q220 33 238 32 Q218 36 194 37 M251 24 L309 26 L322 32 L280 28Z', '#e9fff8')
    path(
      'M113 54 C190 54 215 42 263 40 L260 39 L322 35 L327 55 Q230 47 203 54 L225 52 Q201 54 151 55 Z',
      mint
    )
    path('M152 59 Q213 54 235 50 L216 50 L287 44 L325 48 L313 51 Q251 52 235 57 L253 53 Z', jade)
    path(
      'M117 48 Q200 48 224 39 L194 44 Q211 39 236 39 L315 30 Q257 40 226 41 Q193 50 117 48 M118 58 Q179 60 219 51 L191 53 Q210 48 231 49 L313 43 L302 46 Q247 49 232 50 Q188 61 118 58 M112 65 Q143 61 204 60 L252 57 L292 59 Q249 58 222 61 L154 64 L163 63 Z',
      ink
    )
    g.restore()
  } else {
    path('M14 36 Q100 39 158 137 Q110 68 14 52Z', mint)
    path('M8 56 Q95 53 155 161 L136 145 L144 163 Q89 88 8 96 Z', jade)
    path('M15 87 Q99 78 148 194 Q108 140 84 133 L105 158 Q62 118 6 119Z', mint)
    path('M12 104 Q86 107 143 232 L118 203 Q65 144 12 142Z', jade)
    path('M10 139 Q90 147 119 265 Q61 165 7 179Z', shadow)
    path('M16 160 C80 165 106 260 70 364 Q93 246 42 219 L65 237 Q32 193 16 192Z', jade)
    path('M22 190 Q91 240 57 327 Q76 252 22 213Z', mint)
    path(
      'M8 76 Q54 68 88 94 Q46 74 8 83 Z M8 113 Q70 102 115 177 Q68 108 8 120Z M13 125 Q71 118 119 203 Q68 122 13 129Z M13 145 C75 144 125 250 81 335 C119 233 65 150 13 150Z M19 162 Q83 174 89 263 Q78 181 19 169Z M39 198 Q86 220 63 350 Q82 226 39 202Z',
      ink
    )
  }
}
