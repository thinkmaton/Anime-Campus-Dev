"""Open galleries, painted stone rails, corbels and steps."""
from architecture import tone

STONE = '#f1e2c8'


def rail(a, cx, y, z, width):
    a.box(cx, y + .33, z, width, .614, .198, '#e8d6b9', shade=(.81, 1.))
    a.box(cx, y + .967, z, width, .119, .167, STONE)
    a.block(cx, y + .525, z, width, 1.055, .207)
    if a.lod == 0:
        for s in (-1, 1):
            a.box(cx + s * width * .427, y + .554, z, .134, 1.086, .233, STONE)
            a.box(cx + s * width * .427, y + 1.126, z, .166, .081, .238, STONE)
        a.box(cx, y + .368, z + .097, width * .72, .297, .045, '#c9b69f')
        a.box(cx, y + .366, z + .12, width * .688, .226, .055, '#efdec3')
        for k in (-1, 0, 1):
            a.box(cx + width * .257 * k, y + .771, z, .081, .3, .086, STONE)


def column(a, x, z, height):
    size = .358
    a.box(x, height / 2, z, size, height, size, STONE, shade=(.88, 1.))
    a.block(x, height / 2, z, size + .105, height, size + .105)
    if a.lod < 2:
        for y, h, extra, col in ((.22,.432,.144,'#c3bca9'), (.478,.086,.184,STONE),
                                (height-.558,.125,.1,STONE), (height-.419,.16,.224,STONE)):
            a.box(x, y, z, size + extra, h, size + extra, col)
    if a.lod == 0:
        for side in (-1, 1):
            a.beam((x, height - .828, z), (x + side * .664, height - .312, z),
                   size * .577, .138, STONE)


def gallery(a, bays, front, historical, grand=False):
    end = a.depth / 2
    z = end - .367
    rise = a.floor
    span = (a.bays - 2 * bays) * a.bay
    count = a.bays - 2 * bays
    lo, hi = -span / 2, span / 2
    for k in range(count + 1):
        if not grand or k in (0, count):
            column(a, lo + k * a.bay, z, rise * a.n)
    for j in range(a.n):
        y = j * rise
        a.box(0, y + rise - .212, z, span + .026, .358, .492, STONE)
        a.box(0, y + rise - .056, end - .04, span, .154, .153, '#f6e5c7')
        if j > 0:
            for k in range(count):
                rail(a, lo + (k + .5) * a.bay, y, z, a.bay - .298)
        if historical and j == 0 and count >= 5:
            for k in (0, count - 1):
                rail(a, lo + (k + .5) * a.bay, y, z, a.bay - .297)
    for side, x in ((-1, lo), (1, hi)):
        a.block(x, rise * a.n / 2, (front + end) / 2, .27, rise * a.n, end - front)
        a.box(x, rise * a.n / 2, (front + end) / 2, .26, rise * a.n, end - front,
              tone(a.wall, .93))
    if grand:
        # Shallow shouldered architraves and four tall stone piers from the senior2 facade.
        height = a.n * rise
        for i in (-1.5, -.5, .5, 1.5):
            at = i * a.bay
            a.box(at, height / 2, z + .059, .702, height, .758, '#e7e1d4', shade=(.79, 1.))
            a.box(at, .477, z + .083, .816, .918, .857, '#c3bcb0')
            a.block(at, height / 2, z + .083, .816, height, .857)
            for k in range(1, 8):
                a.box(at, height * k / 8, z + .065, .729, .053, .79, '#c8c1b6')
        for i in (-1, 0, 1):
            centre = i * a.bay
            top = height - .879
            span = a.bay
            a.box(centre, top, z, span * .502, .266, .284, '#f0e8d6')
            for sign in (-1, 1):
                a.beam((centre + sign * span * .249, top, z),
                       (centre + sign * span * .37, top - .51, z), .282, .261, '#f0e8d6')
                a.box(centre + sign * span * .423, top - .51, z, span * .133, .255, .282, '#f0e8d6')
