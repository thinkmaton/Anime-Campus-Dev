import { paint } from './surface'

// Coordinates are in a 1000 unit square. Reflection is oriented to the
// light, independently of which side of the head carries the drawing.
export function eyes(side: number, size = 768, layer: 'all' | 'iris' | 'lashes' | 'short' = 'all') {
  return paint('Iris_' + side, size, size, (g) => {
    g.scale(size / 1000, size / 1000)
    const path = (d: string, fill: string | CanvasGradient) => {
      g.fillStyle = fill
      g.fill(new Path2D(d))
    }
    const oval = (x: number, y: number, w: number, h: number, c: string | CanvasGradient, t = 0) => {
      g.fillStyle = c
      g.beginPath()
      g.ellipse(x, y, w, h, t, 0, 2 * Math.PI)
      g.fill()
    }
    const ramp = (y: number, end: number, cols: string[]) => {
      const r = g.createLinearGradient(0, y, 0, end)
      cols.forEach((c, i) => r.addColorStop(i / (cols.length - 1), c))
      return r
    }
    // Soft upper eyelid shadow and fine fold.
    path(
      'M73 602 Q98 302 319 246 Q717 133 929 393 L873 579 Q571 312 73 602',
      ramp(215, 587, ['#ff9e8200', '#e97f7870', '#dd786682'])
    )
    path('M126 398 C294 105 656 143 793 244 Q430 106 229 304Z', '#ad5947')
    path('M695 254 Q820 292 866 348 Q835 302 695 254', '#a75546')
    const white =
      'M84 612 C137 337 373 239 573 271 Q775 279 891 446 Q897 614 708 724 C526 820 263 794 146 692 Z'
    g.save()
    g.clip(new Path2D(white))
    g.fillStyle = ramp(294, 770, ['#aa87a1', '#d9cce0', '#fff9fa', '#fffdf7'])
    g.fillRect(0, 0, 1000, 1000)
    path('M25 221H930V570Q549 333 86 650Z', '#6b4d871f')
    // The crowd samples the same drawing in two layers so the pupil can
    // slide under the lid. Standalone portraits still use one composited map.
    if (layer === 'iris') {
      g.restore()
      g.clearRect(0, 0, 1000, 1000)
      g.save()
    }
    if (layer === 'all' || layer === 'iris') {
      const cx = 451,
        cy = 507
      g.save()
      g.translate(cx, cy)
      oval(0, 0, 230, 265, ramp(-227, 265, ['#201629', '#412437', '#733d45', '#985141']))
      oval(0, 1, 212, 246, ramp(-175, 247, ['#251833', '#472944', '#955148', '#e89240', '#ffdc75']))
      // Irregular iris spokes, a two-tone pupil and reflected blue sky.
      for (let i = 0; i < 53; i++) {
        const a = (i * 2 * Math.PI) / 53,
          b = Math.sin(i * 39.41)
        g.save()
        g.rotate(a)
        g.globalAlpha = 0.1 + 0.085 * b
        path('M-4 94 Q-11 168 -5 ' + (220 + 12 * b) + ' L7 216 L5 170 Z', i % 3 === 0 ? '#491939' : '#ffefaa')
        g.restore()
      }
      oval(0, -6, 127, 165, '#70364175')
      oval(0, -16, 105, 147, ramp(-60, 151, ['#201427', '#31182b', '#703442']))
      oval(0, -12, 79, 128, '#25162d')
      path('M-180 101 Q-95 156 -72 158 Q11 191 176 94 Q125 222 5 224 Q-134 223 -180 101', '#ffc855a6')
      path('M-121 142 Q-13 231 108 161 Q-3 237 -121 142', '#ffeda2')
      g.save()
      g.scale(side, 1)
      path('M-209 -41 Q-28 -189 188 -100 L145 -181 Q-12 -268 -189 -162Z', '#836fa969')
      oval(130, 97, 41, 23, '#ffd58b', -0.66)
      oval(171, 36, 13, 11, '#f6d691')
      oval(-147, 77, 15, 22, '#f89b68', -0.52)
      const star = g.createRadialGradient(-104, -94, 1, -104, -94, 108)
      star.addColorStop(0, '#fffffb')
      star.addColorStop(0.48, '#fcffee91')
      star.addColorStop(1, '#fffcec00')
      oval(-104, -94, 108, 108, star)
      oval(-112, -103, 52, 60, '#fffdfa', 0.48)
      oval(-75, -152, 26, 19, '#fffdf3', -0.32)
      oval(92, -55, 23, 17, '#f9fbff', 0.28)
      oval(-147, -2, 12, 14, '#fdfffc')
      oval(140, 98, 11, 13, 'white')
      oval(-17, 197, 20, 8, '#fff7b6', -0.09)
      g.restore()
      g.restore()
    }
    g.restore()
    if (layer === 'iris') return
    if (layer === 'short') {
      path(
        'M70 619 C98 399 298 231 524 249 Q731 263 930 359 L863 484 Q725 343 566 325 Q260 296 70 619',
        '#302030'
      )
      path('M787 678 L882 575 Q862 647 787 678 M330 779 Q531 810 669 747 Q525 818 330 779', '#714046')
      return
    }
    path(
      'M71 636 C86 492 162 324 334 268 Q568 188 809 311 Q900 385 955 248 Q956 348 905 380 L990 347 Q963 410 915 429 Q934 476 840 606 C842 508 827 412 703 351 Q516 251 310 344 Q132 427 71 636',
      ramp(265, 585, ['#2c182c', '#341825', '#472234', '#934337'])
    )
    path('M683 295 Q822 321 843 221 Q838 302 791 336 L717 334Z', '#351825')
    path('M909 440 Q953 441 986 409 Q964 470 894 479Z', '#422030')
    path(
      'M713 718 Q814 688 867 575 Q839 679 713 718 M806 660 Q843 651 869 666 Q847 635 815 637 M842 614 Q893 610 914 587 Q894 636 826 641',
      '#67303a'
    )
    path('M177 716 Q223 755 343 781 Q211 764 177 716', '#bf7463')
    path('M410 790 Q604 795 724 711 Q629 807 410 790', '#85433b')
    path('M177 756 Q257 811 326 816 Q245 812 177 756', '#fffcf5')
    oval(651, 784, 24, 8, '#fffaf5', -0.34)
    oval(699, 296, 48, 7, '#804154', 0.23)
  })
}
