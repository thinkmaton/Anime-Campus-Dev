"""Projected window casings and muntins. Surface is flush with the wall at x,y,z."""


def window(a, x, y, z, w, h, side='front', variant=0):
    nx, nz = {'front': (0, 1), 'rear': (0, -1), 'west': (-1, 0), 'east': (1, 0)}[side]

    def part(i, j, k, width, height, depth, color, **kwargs):
        # Only the outward plane is visible for glass and distant framing.
        face = {'front': 'front', 'rear': 'back', 'west': 'left', 'east': 'right'}[side]
        if a.lod or kwargs.get('glass'):
            kwargs['omit'] = {'front','back','left','right','top','base'} - {face}
        else:
            kwargs['omit'] = {'front': 'back', 'back': 'front', 'left': 'right', 'right': 'left'}[face]
        a.box(x + nz * i + nx * k, y + j, z - nx * i + nz * k,
              width if nz else depth, height, depth if nz else width, color, **kwargs)

    frame = '#574847'
    glass = ('#70a7bc', '#709bb3', '#6ea3bd', '#81b0bd')[variant % 4]
    part(0, 0, .033, w, h, .06, glass, glass=True, shade=(.57, 1.1))
    if a.lod >= 2:
        return
    for sign in (-1, 1):
        part(0, sign * (h * .5 + .046), .06, w + .24, .112, .16, '#f2dfc4')
        part(sign * (w * .5 - .034), 0, .064, .078, h, .077, frame)
    part(0, h * .207, .089, w, .067, .076, frame)
    if a.lod == 0:
        for i in range(1, 4):
            part((i - 2) * w * .25, 0, .086, .072 if i == 2 else .04, h, .069, frame)
        part(0, h * .5 - .045, .088, w, .095, .079, frame)
        part(0, -h * .5 + .035, .093, w, .07, .083, frame)
    else:
        part(0, 0, .09, .072, h, .08, frame)


def row(a, floor, side, start, end, count, surface, size, rise, omit=()):
    width = (end - start) / count
    for index in range(count):
        if index in omit:
            continue
        s = start + (index + .5) * width
        x, z = (s, surface) if side in ('front', 'rear') else (surface, s)
        window(a, x, floor * a.floor + rise, z, size[0], size[1], side, index + 3 * floor)
