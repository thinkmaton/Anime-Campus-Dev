"""岭南歇山轮廓。屋面坡度逐渐增大，四角起翘，在高精度下加筒瓦色带、脊饰和椽头。"""
from architecture import tone


def hip_roof(a, x, y, z, w, d, h, tile, wood='#e5ab58', eave=.9, ridge=.82):
    hw, hd = w / 2 + eave, d / 2 + eave
    peak = hw * ridge
    flare = min(.5, h * .22)
    if a.lod == 3:
        flare = 0.
    # The low eave edge and upper ridge for each slope, ordered around the roof.
    def point(face, s, t):
        side = min(1., max(0., (abs(s) - .74) / .26))
        if face % 2:
            side += (1. - side) * t
        height = y + h * (.47 * t + .53 * t * t) + flare * side ** 2 * (1. - t * .78)
        if face % 2 == 0:
            sign = 1 if face == 0 else -1
            return (x + sign * s * (hw + t * (peak - hw)), height, z + sign * hd * (1 - t))
        sign = 1 if face == 1 else -1
        return (x + sign * (hw + t * (peak - hw)), height, z - sign * s * hd * (1 - t))

    # Square stepped cornice under the rafters.
    if a.lod < 3:
        a.box(x, y - .16, z, w + .38, .24, d + .38, wood, shade=(.74, 1.))
        a.box(x, y - .055, z, 2 * hw - .06, .10, 2 * hd - .06, wood)
        if a.lod < 2:
            a.box(x, y - .28, z, w + .19, .10, d + .19, tone(wood, .72))
    else:
        a.box(x, y - .13, z, 2 * hw, .26, 2 * hd, wood)

    for f in range(4):
        length = 2 * (hw if f % 2 == 0 else hd)
        count = (max(12, round(length / .27)), 12, 6, 1)[a.lod]
        steps = (4, 3, 2, 1)[a.lod]
        for i in range(count):
            s, end = i * 2 / count - 1, (i + 1) * 2 / count - 1
            tint = (1.15, .94, 1.08, .91, 1.17, 1.)[i % 6] if a.lod == 0 else 1.
            for j in range(steps):
                t, next_t = j / steps, (j + 1) / steps
                quad = (point(f, s, t), point(f, end, t), point(f, end, next_t), point(f, s, next_t))
                # Side faces converge into the end of the ridge.
                tri = f % 2 and j == steps - 1
                shade = (1., .69 if a.lod == 0 else 1., .81 if a.lod == 0 else 1., 1.)
                count_v = 3 if tri else 4
                a.shape(quad[:count_v], [tuple(range(count_v))], tone(tile, tint), shade[:count_v])
            if a.lod < 3:
                p, q = point(f, s, 0.), point(f, end, 0.)
                a.shape([(p[0], y - .065, p[2]), (q[0], y - .065, q[2]), q, p],
                        [(0,1,2,3)], tone(wood, .86))
                if a.lod == 0 and i % 2 == 0:
                    # Decorative rafter tails visible from the arcade.
                    dx, dz = ((0,1), (1,0), (0,-1), (-1,0))[f]
                    a.box(p[0] - dx * eave * .53, y - .136, p[2] - dz * eave * .53,
                          eave if dx else .109, .083, eave if dz else .109, wood)
        if a.lod < 2:
            for j in range(steps):
                a.beam(point(f, 1., j / steps), point(f, 1., (j + 1) / steps),
                       .22, .19, tone(tile, .7))
            for i in range(10 if a.lod == 0 else 0):
                a.beam(point(f, i * .2 - 1., 0.), point(f, (i+1) * .2 - 1., 0.),
                       .11, .095, tile)
    if a.lod < 3:
        a.box(x, y + h + .035, z, peak * 2 + .09, .205, .26, tone(tile, .75))
        if a.lod < 2:
            for side in (-1, 1):
                tip = (x + side * (peak + .17), y + h + .36, z)
                a.beam((x + side * (peak - .16), y + h + .09, z), tip, .25, .23, tile)
                a.box(tip[0], tip[1], z, .148, .17, .27, tone(tile, 1.1))


def roof(a):
    hip_roof(a, 0, a.floor * a.n, 0, a.width, a.depth,
             a.b['roof']['height'], a.tiles, eave=1.12)
