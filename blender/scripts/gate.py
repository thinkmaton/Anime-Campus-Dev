"""三座牌坊、两座矮连廊。参考 gate-front 与 gate，所有尺寸均为估算。"""
from architecture import tone
from roofs import hip_roof


def pillar(a, x, z, w, d, h):
    a.box(x, h * .5, z, w, h, d, a.wall, shade=(.8, 1.))
    a.block(x, h * .5, z, w + .31, h, d + .31)
    if a.lod > 1:
        return
    for y, height, extra, colour in (
            (.115,.23,.39,'#b1ac9f'), (.278,.096,.31,'#d7cfc0'),
            (.539,.426,.145,'#c8c3b9'), (.79,.07,.24,'#a5a29c'),
            (.907,.164,.34,'#e5dfcf')):
        a.box(x, y, z, w + extra, height, d + extra, colour)


def gate(a):
    unit = a.width / 30
    fg, bg = '#b07c29', '#fff4d6'
    for i in (-1, 0, 1):
        cx = i * 10.4 * unit
        height = a.floor * (.884 if i else 1.)
        width = (6.88 if i else 7.58) * unit
        depth = a.depth * (.86 if i else 1.)
        post = width * .192
        thick = min(depth * .36, post * .91)
        for side in (-1, 1):
            x = cx + (width - post) * side * .5
            for row in (-1, 1):
                pillar(a, x, row * (depth - thick) * .5, post, thick, height - 1.21)
            if a.lod == 0 and i == 0:
                for k in range(3):
                    z, y = depth * .5 + .068, 1.7 + .56 * k
                    a.box(x, y, z - .033, post * .69, .44, .06, '#d9b673' if not k else '#e8dfca')
                    a.box(x, y + .06, z, post * .46, .048, .008, '#985537')
                    a.box(x, y - .05, z, post * .35, .022, .008, '#88513e')
        a.box(cx, height - .736, 0, width, .95, depth, bg, shade=(1., .83))
        a.block(cx, height - .59, 0, width, 1.2, depth)
        if i == 0:
            a.sign(cx, height - .785, depth * .5 + .045, width * .86, .862, '中山纪念中学', bg, fg)
        hip_roof(a, cx, height, 0., width, depth, a.b['roof']['height'] * (1. if not i else .92),
                 a.tiles, eave=.95 * unit, ridge=.47)

    for sign in (-1, 1):
        for center, length in ((5.375, 3.17), (14.42, 1.16)):
            cx, span = center * sign * unit, length * unit
            height = a.floor * .574
            a.box(cx, height - .428, 0., span, .51, a.depth * .62, '#edded0')
            a.block(cx, height - .44, 0., span, .54, a.depth * .62)
            hip_roof(a, cx, height, 0, span - .57, a.depth * .62,
                     a.b['roof']['height'] * .56, a.tiles, eave=.42, ridge=.95)
            if a.lod == 0:
                for j in (-1, 1):
                    a.box(cx + j * span * .25, height - .43, a.depth * .31, span * .39, .21, .09,
                          tone('#edded0', 1.11))
