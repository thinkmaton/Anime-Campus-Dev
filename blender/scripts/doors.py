"""Classroom vestibule with a pivot at the left jamb, local +X leaf into -Z."""
from architecture import Batch


def door(a, x, y, z, width=1.74, height=2.42):
    c = '#90523b'
    for s in (-1, 1):
        a.box(x + s * (width * .5 + .067), y + height / 2, z, .134, height, .31, c)
    a.box(x, y + height + .07, z, width + .268, .14, .32, c)
    name = f"INT_door_{a.b['id']}"
    pivot = x - width * .5, y, z
    leaf = Batch(name, pivot)
    leaf.box(width * .5, height * .5, 0., width, height, .078, '#a95d42', shade=(.62, 1.))
    for s in (-1, 1):
        leaf.box(width * .5, height * .671, .044 * s, width - .34, height * .405, .018, '#5d8899')
        leaf.box(width * .5, height * .671, .064 * s, .045, height * .405 + .06, .025, c)
        leaf.box(width * .5, height * .224, .043 * s, width - .32, height * .29, .017, c)
        leaf.box(width - .153, 1.09, .072 * s, .082, .23, .07, '#655044')
        leaf.box(width - .216, 1.118, .136 * s, .206, .047, .077, '#e7c271')
    a.extras.append(leaf)
    a.meta['doors'].append(dict(name=name, x=pivot[0], y=y, z=z, w=width, h=height))


def portal_wall(a, x, z, width, wall, walk):
    h = a.floor
    if walk:
        # Genuine hole, including a head collider and both jambs.
        opening = 1.74
        piece = (width - opening) * .5
        for s in (-1, 1):
            at = x + s * (opening + piece) * .5
            a.box(at, h / 2, z, piece, h, .2, wall)
            a.block(at, h / 2, z, piece, h, .2)
        lintel = h - 2.465
        a.box(x, h - lintel / 2, z, opening, lintel, .2, wall)
        a.block(x, h - lintel / 2, z, opening, lintel, .2)
        door(a, x, .045, z)
    else:
        a.box(x, h / 2, z, width, h, .2, wall)
        a.box(x, 1.285, z + .13, width * .58, 2.57, .09, '#773e28')
        for s in (-1, 1):
            a.box(x + s * width * .135, 1.71, z + .183, width * .223,
                  1.25, .022, '#6798ab', glass=True)
