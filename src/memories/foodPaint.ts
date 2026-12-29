import { canvasMap, rng } from '../engine/assets'

// One small atlas shared by both tables. All writing, food surfaces and foil
// reflections are painted in the browser. No class photos or packaging images.
export const swatch = {
  white: 0,
  pizza: 1,
  lacquer: 2,
  tea: 3,
  milk: 4,
  cacao: 5,
  rice: 6,
  steel: 7,
  foil: 8,
  egg: 9,
  gold: 10,
  salmon: 11,
  toast: 12,
  sweet: 13,
  sesame: 14,
  soup: 15,
}

export function foodAtlas(low: boolean) {
  const r = rng(1414)
  const size = low ? 512 : 1024
  return canvasMap(size, size, (c) => {
    c.scale(size / 1024, size / 1024)
    const tile = (i: number, base: string, paint: () => void) => {
      c.save()
      c.translate((i % 4) * 256, Math.floor(i / 4) * 256)
      c.fillStyle = base
      c.fillRect(0, 0, 256, 256)
      c.beginPath()
      c.rect(0, 0, 256, 256)
      c.clip()
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      paint()
      c.restore()
    }
    function dot(x: number, y: number, a: number, b: number, color: string, angle = 0) {
      c.fillStyle = color
      c.beginPath()
      c.ellipse(x, y, a, b, angle, 0, Math.PI * 2)
      c.fill()
    }
    function flecks(n: number, colors: string[], length: number, aspect: number) {
      for (let i = 0; i < n; i++) {
        const s = length * (0.15 + r())
        dot(r() * 256, r() * 256, s, s * aspect, colors[i % colors.length], r() * 6.28)
      }
    }
    const slice = (
      x: number,
      y: number,
      radius: number,
      color: string,
      begin: number,
      end: number,
      width: number
    ) => {
      c.beginPath()
      c.strokeStyle = color
      c.lineWidth = width
      c.arc(x, y, radius, begin, end)
      c.stroke()
    }
    tile(swatch.white, 'white', () => {})
    tile(swatch.pizza, '#e38635', () => {
      dot(128, 128, 110, 110, '#c44d27')
      dot(128, 128, 106, 106, '#f5b142')
      flecks(560, ['#8d331f66', '#ec6b256e', '#fff19d66', '#ffffdf44', '#83312466'], 8, 0.82)
      for (let i = 0; i < 66; i++) {
        const t = r() * 6.28,
          dist = Math.sqrt(r()) * 100,
          x = 128 + Math.sin(t) * dist,
          y = 128 + Math.cos(t) * dist
        if (i % 3 === 0) {
          dot(x, y, 13, 11, '#ad3e23')
          dot(x, y - 2, 11, 10, '#db4928')
          for (let j = 0; j < 6; j++) dot(x + r() * 13 - 6.5, y + r() * 13 - 8, 1.5, 1.1, '#ffd186')
        } else if (i % 3 === 1) slice(x, y, 9, '#657231', t, t + 2.5, 4)
        else dot(x, y, 5, 3, '#fff088', t)
      }
      flecks(380, ['#fff7aa88', '#713822a0', '#fffdd488', '#9a301da0'], 2.8, 0.6)
      c.translate(128, 128)
      for (let i = 0; i < 8; i++) {
        c.rotate(Math.PI / 4)
        c.fillStyle = '#6229199c'
        c.fillRect(-0.7, 0, 2, 128)
        c.fillStyle = '#ffd584c0'
        c.fillRect(0.9, 0, 1.5, 128)
      }
    })
    tile(swatch.lacquer, '#252025', () => {
      // Two wide brush strokes on the black disposable sushi platter.
      for (const a of [0.7, 3.84]) {
        slice(128, 128, 81, '#e84626', a - 0.75, a + 1.12, 84)
        for (let i = 0; i < 16; i++)
          slice(128, 128, 43 + 5 * i, '#ff71442b', a - 0.76 - r() * 0.25, a + 1.15 + r() * 0.15, 5)
      }
      c.font = 'bold 22px "Kaiti SC",serif'
      for (let i = 0; i < 6; i++) {
        c.translate(128, 128)
        c.rotate(Math.PI / 3)
        c.translate(-128, -128)
        c.fillStyle = '#fff5da'
        c.fillText('寿 司', 128, 25)
      }
      for (let i = 0; i < 86; i++) {
        const a = (i * Math.PI) / 43
        slice(128, 128, 115, '#fbddae33', a, a + 0.026, 15)
      }
    })
    tile(swatch.tea, '#b52228', () => {
      const shine = c.createLinearGradient(0, 0, 256, 0)
      ;['#941420', '#f14532', '#a71324', '#d22e20', '#841220', '#fb4b38', '#9e1522'].forEach((s, i) =>
        shine.addColorStop(i / 6, s)
      )
      c.fillStyle = shine
      c.fillRect(0, 0, 256, 256)
      c.fillStyle = '#ffd673'
      c.fillRect(0, 12, 256, 3)
      c.fillRect(0, 237, 256, 3)
      for (const x of [60, 188]) {
        c.save()
        c.translate(x, 0)
        c.scale(0.62, 1)
        c.font = 'bold 58px "Kaiti SC",serif'
        Array.from('凉茶饮').forEach((ch, i) => c.fillText(ch, 0, 58 + 65 * i))
        c.restore()
      }
      c.fillStyle = '#ffca7777'
      for (let i = 0; i < 14; i++) c.fillRect(102, 42 + i * 9, 34, 3)
      c.fillStyle = '#fff5ca'
      c.fillRect(99, 180, 40, 48)
      c.fillStyle = '#422736'
      for (let i = 102; i < 136; i += 3) c.fillRect(i, 183, 1.8, 40)
    })
    for (const blue of [true, false])
      tile(blue ? swatch.milk : swatch.cacao, blue ? '#419cdf' : '#373346', () => {
        c.fillStyle = '#fff9ea'
        c.fillRect(0, 0, 256, 28)
        dot(180, 245, 260, 45, '#fff9ea', -0.05)
        c.font = 'bold 65px "Kaiti SC",serif'
        c.fillText(blue ? '纯牛奶' : '可可奶', 128, 103)
        c.font = 'bold 22px serif'
        c.fillText(blue ? 'FRESH MILK' : 'COCOA', 128, 158)
        dot(125, 216, 26, 18, blue ? '#acdce9' : '#a46642')
        dot(135, 214, 18, 14, blue ? '#fcfcff' : '#6d3a2c')
      })
    tile(swatch.rice, '#eabe76', () => {
      flecks(3800, ['#ffeec2', '#ffdfa1', '#ffdc9d', '#fff6ca', '#e99a41', '#965b2e', '#f3d592'], 4, 0.41)
      flecks(136, ['#f9c329', '#ffa837', '#fff1ac', '#578444', '#f38e37'], 4, 0.86)
    })
    for (const foil of [false, true])
      tile(foil ? swatch.foil : swatch.steel, '#ded0b7', () => {
        const g = c.createLinearGradient(0, 32, 256, 0)
        ;[
          '#83868b',
          '#c2c9d2',
          '#fafdf4',
          '#b69e8c',
          '#726c69',
          '#bdbdb9',
          '#a9aab5',
          '#eef6fc',
          '#fffffe',
          '#8997a2',
          '#8f8990',
        ].forEach((s, i) => g.addColorStop(i / 10, s))
        c.fillStyle = g
        c.fillRect(0, 0, 256, 256)
        c.fillStyle = '#94433233'
        c.fillRect(0, 198, 256, 58)
        c.fillStyle = '#fff'
        c.fillRect(0, 4, 256, 7)
        if (foil)
          for (let i = 0; i < 256; i += 9) {
            c.fillStyle = '#fff9'
            c.fillRect(i, 10, 3, 246)
            c.fillStyle = '#41384955'
            c.fillRect(i + 3, 14, 3, 242)
          }
      })
    tile(swatch.egg, '#fff0c5', () => {
      flecks(115, ['#5d3726', '#693021', '#64432e', '#412f2a'], 7, 0.74)
      flecks(195, ['#43201b', '#704235', '#553632'], 3, 0.9)
    })
    tile(swatch.gold, '#f8b733', () => {
      flecks(320, ['#fff8bd', '#a6651b', '#fed764', '#fdf3a3'], 13, 0.3)
      flecks(450, ['#ffffc2', '#a46b23', '#ffec88'], 5, 0.7)
    })
    tile(swatch.salmon, '#ff724d', () => {
      for (let i = -100; i < 400; i += 53) {
        c.beginPath()
        c.strokeStyle = '#ffcf9a'
        c.lineWidth = 12
        c.moveTo(i + 68, -12)
        c.bezierCurveTo(i + 69, 58, i - 68, 169, i - 40, 282)
        c.stroke()
      }
    })
    tile(swatch.toast, '#fff1c3', () => {
      dot(128, 128, 115, 96, '#f9bf64')
      flecks(245, ['#a3451960', '#ae461e60', '#dc78248e', '#ffd98188'], 17, 0.72)
      flecks(98, ['#aa481a', '#be561c', '#8b431b'], 5, 0.9)
    })
    tile(swatch.sweet, '#884327', () => {
      flecks(250, ['#733323', '#b95123', '#9b4a25', '#d781393f'], 28, 0.7)
      flecks(300, ['#ffcd8eaa', '#fde5a088', '#ffc16588', '#99412d'], 4, 0.5)
    })
    tile(swatch.sesame, '#487237', () => {
      flecks(462, ['#e2d790', '#598548', '#335e38', '#659341'], 7, 0.45)
    })
    tile(swatch.soup, '#f6b146', () => {
      flecks(450, ['#ac3b1633', '#fffaca55', '#ffff9833', '#ee602122'], 9, 0.6)
      for (let i = 0; i < 49; i++) slice(r() * 256, r() * 256, 1 + 5 * r(), '#fff7bcbb', 3, 5.5, 1.8)
      slice(128, 128, 109, '#fff4a2', 0.13, 1.52, 3)
      slice(128, 128, 115, '#fffbd8', 3.6, 4.45, 6)
    })
  })
}
