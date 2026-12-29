"""Separate classroom batch. Desks leave an unobstructed aisle to the board."""
from math import cos, sin, tau
from random import Random

from architecture import tone


def turned(m, x, y, z, h, lower, upper, color, n=14):
    """Tapered plant pots, fan canopies and motor casings, all in one static mesh."""
    ring = [(cos(i * tau / n), sin(i * tau / n)) for i in range(n)]
    points = [(x + r * dx, height, z + r * dz)
              for r, height in ((lower, y), (upper, y + h)) for dx, dz in ring]
    faces = [(i, i+n, (i+1) % n+n, (i+1) % n) for i in range(n)]
    faces.extend((tuple(range(n)), tuple(reversed(range(n, 2*n)))))
    m.shape(points, faces, color, [.73] * n + [1.] * n)


def plant(a, x, z, scale, seed):
    m, random = a.interior, Random(seed)
    turned(m, x, .046, z, .481*scale, .182*scale, .26*scale, '#bc704f')
    turned(m, x, .488*scale, z, .097*scale, .288*scale, .288*scale, '#d88760')
    turned(m, x, .581*scale, z, .012, .243*scale, .243*scale, '#654533')
    a.block(x, .31 * scale, z, .52*scale, .63*scale, .52*scale)
    colors = ['#79b76c', '#578b4b', '#9abd5b', '#76a662', '#9bcf67']
    for i in range(25):
        angle = i * 2.39996
        dx, dz = cos(angle), sin(angle)
        length = (.48 + random.random() * .29) * scale
        lift = (1. - i / 35) * scale
        width = (.085 + .088 * random.random()) * scale
        coords = []
        # Pointed, gently folded leaves with sunlit ridges.
        for t, side, up in ((0.,0.,0.), (.54,-1.,.1), (.6,0.,.159), (.54,1.,.1), (1.,0.,-.087)):
            r = .064 + length * t
            coords.append((x + dx*r - dz*side*width, .558*scale + lift*t + up, z + dz*r + dx*side*width))
        faces = [(0,1,2), (0,2,3), (2,1,4), (2,4,3)]
        m.shape(coords, faces + [f[::-1] for f in faces], colors[i % len(colors)],
                [.37,.76,1.09,.93,1.18])


def fan(m, x, z, ceiling, angle):
    y = max(2.62, ceiling - 1.14)
    steel = '#647673'
    enamel = '#c6d7cf'
    turned(m, x, ceiling-.331, z, .136, .109, .183, enamel)
    m.box(x, (ceiling + y - .21) / 2, z, .043, ceiling - y - .34, .043, steel)
    turned(m, x, y+.035, z, .179, .211, .119, steel)
    turned(m, x, y-.044, z, .087, .211, .223, enamel)
    turned(m, x, y-.111, z, .068, .091, .208, '#879c93')
    for k in range(3):
        t = angle + k * tau / 3
        end = x + .99 * cos(t), y - .067, z + .99 * sin(t)
        m.beam((x, y, z), end, .164, .029, '#b9cfc8')
        m.beam((x + .21*cos(t), y-.036, z + .21*sin(t)),
               (x + .456*cos(t), y-.052, z + .456*sin(t)), .063, .019, steel)


def book(m, x, y, z, color, angle, opened=False):
    """Small colour-blocked notebooks with a contrasting spine and paper edges."""
    dx, dz = cos(angle), sin(angle)

    def strip(center, height, width, thickness, depth, tint):
        m.beam((x + (center-width/2)*dx, y+height, z + (center-width/2)*dz),
               (x + (center+width/2)*dx, y+height, z + (center+width/2)*dz),
               depth, thickness, tint)

    width = .399 if opened else .213
    strip(0, .004, width, .008, .278, color)
    if opened:
        for side in (-1, 1):
            strip(side * .098, .015, .188, .016, .265, '#fff7dc')
            for i in (-1, 0, 1):
                cx, cz = x + side*.104*dx - i*.049*dz, z + side*.104*dz + i*.049*dx
                m.beam((cx-.052*dx, y+.024, cz-.052*dz),
                       (cx+.052*dx, y+.024, cz+.052*dz), .007, .003, '#949fa7')
    else:
        strip(0, .017, .203, .019, .264, '#fdf1d5')
        strip(0, .029, width, .006, .278, color)
        strip(-.097, .02, .021, .029, .281, tone(color, .62))
        strip(.009, .034, .105, .003, .045, '#f9eac8')


def desk(a, x, z, random, width=.85):
    m = a.interior
    steel = '#536676'
    top = random.choice(('#e2ae71', '#e0a96a', '#e0ac78'))
    m.box(x, .792, z, width, .071, .562, top, shade=(.61, 1.))
    m.box(x, .677, z, width - .097, .159, .479, '#c08855', shade=(.85, .59))
    m.box(x, .676, z + .24, width - .158, .092, .012, '#7a5946')
    if a.b.get('academy'):
        # Painted steel book cubbies and irregular stacks of exercise books.
        for side in (-1,1):
            m.box(x+side*.366,.462,z,.041,.4,.456,'#c2c6bf')
        for i in range(2):
            m.box(x,.292+i*.141,z,.735,.034,.465,'#bec2b5')
            for k in range(3):
                m.box(x+random.uniform(-.069,.069),.327+i*.141+k*.032,z+.046,
                      random.uniform(.39,.55),.028,.375,random.choice(('#507080','#d6a676','#f6f4d9','#6d9562','#db887c')))
        if random.random()<.65:
            for i in range(random.randint(1,4)):
                m.box(x+.263,.851+i*.036,z-.026,.236,.035,.291,random.choice(('#678fc0','#e8bd82','#ffefe3','#69917c')))
    # Small offsets keep the chairs from looking perfectly aligned after class.
    sx = x + random.uniform(-.061, .061)
    sz = z + random.uniform(.014, .141)
    m.box(sx, .483, sz + .601, .458, .055, .435, '#d8a871', shade=(.66, 1.))
    m.box(sx, .786, sz + .791, .446, .188, .044, '#cf9967', shade=(.82, 1.))
    for s in (-1, 1):
        m.box(x + s * width * .376, .336, z, .047, .584, .069, steel)
        m.box(x + s * width * .376, .076, z, .054, .057, .506, steel)
        m.box(sx + s * .176, .422, sz + .791, .04, .756, .042, steel)
        m.box(sx + s * .176, .261, sz + .446, .04, .437, .04, steel)
        m.box(sx + s * .176, .796, sz + .814, .014, .015, .007, '#8e7d63')
    if random.random() < .74:
        color = random.choice(('#5592b7','#cf6260','#84ab82','#66889a','#ebc16b'))
        at = x + random.uniform(-.13, .13)
        book(m, at, .828, z, color, random.uniform(-.47, .4), random.random() < .31)
        if random.random() > .6:
            m.beam((x-.349, .836, z-.101), (x-.307, .836, z+.084), .016, .017, '#4d7087')
    a.block(x, .426, z + .285, width, .856, 1.184)
    if abs(x)<1.4:
        a.meta.setdefault('seats',[]).append(dict(x=sx,y=.517,z=sz+.601,yaw=0))


def trim(m, x, front, back, half_width, modern=False):
    """Painted lower walls, timber skirting and slim picture rails."""
    depth = front - back
    for y, h, c in ((.49,.87,'#acd0c3'),(.124,.14,'#886955'),(.939,.053,'#ebd5aa')):
        offset = .02 if h > .7 else .031
        m.box(x, y, back+offset, half_width*2, h, .019, c, shade=(.78,1.), omit='back base')
        for s in (-1,1):
            m.box(x + s*(half_width-offset), y, back+depth/2, .043, h, depth-.041,
                  c, shade=(.75,1.), omit='base')
            w = half_width - 1.03
            m.box(x + s*(half_width - w/2), y, front-offset, w, h, .027, c, shade=(.77,1.))
    # Cork boards on the side walls with pinned sheets, no identifying information.
    for s in ((-1,) if modern else (-1,1)):
        xx = x + s*(half_width-.048)
        at = back + depth * .498
        m.box(xx, 2.044, at, .064, 1.566, 3.39, '#a7744a')
        m.box(xx-s*.041, 2.044, at, .033, 1.441, 3.28, '#cda368')
        for k in range(6):
            z = at + (k-2.5)*.517
            y = 2.112 + sin(k*1.7)*.124
            c = ('#f6edcd','#ecbfb1','#c7e2d7')[k%3]
            m.box(xx-s*.07, y, z, .012, .72, .43, c)
            m.box(xx-s*.082, y+.31, z, .019, .036, .039, '#b25746')
            for j in range(4):
                m.box(xx-s*.079, y+.16-.09*j, z, .007, .023, .297 if j else .212, '#819691')


def classroom(a, x, front, back, half_width):
    m = a.interior
    green = '#245456'
    cream = '#fff1cb'
    span = half_width * 2
    random = Random(1256 + a.bays)
    modern = bool(a.b.get("academy"))
    trim(m, x, front, back, half_width, modern)
    m.box(x, a.floor / 2, back + .008, span, a.floor, .012, '#f6e6c8')
    m.box(x, 1.774, back + .029, span * .72, 1.696, .126, '#794833')
    m.box(x, 1.776, back + .094, span * .712, 1.56, .031, green)
    m.box(x, .967, back + .128, span * .728, .053, .184, '#c59964')
    for k in range(-2, 3):
        m.box(x + k * .158, 1.016, back + .167, .102, .028, .028, cream if k else '#fff599')
    if not modern:
        # A chalk geometry problem, triangle ABC and the altitude.
        left = x - span * .216
        z = back + .128
        for p, q in (((left, 1.355, z), (left + 1.612, 1.355, z)),
                     ((left + 1.612, 1.355, z), (left + .59, 2.252, z)),
                     ((left + .59, 2.252, z), (left, 1.355, z)),
                     ((left + .59, 2.252, z), (left + .59, 1.355, z))):
            m.beam(p, q, .009, .018, '#e6ebce')
        m.box(left + .652, 1.481, z, .124, .016, .009, '#f4d78f')
        m.box(left + .714, 1.418, z, .015, .124, .009, '#f4d78f')
    # Teaching platform, chalk tray and lectern.
    m.box(x, .097, back + .82, span * .81, .105, 1.601, '#c98d5d', shade=(.49,1.))
    m.box(x, .602, back + 1.037, 1.27, .908, .566, '#ae6c42', shade=(.46,.86))
    m.box(x, 1.078, back + 1.037, 1.47, .076, .681, '#db9f63', shade=(.54,1.))
    m.box(x, .609, back + 1.321, 1.073, .643, .027, '#774932')
    m.box(x, .607, back + 1.334, .984, .556, .029, '#b6794b', shade=(.69,1.))
    m.box(x, .195, back + 1.043, 1.374, .087, .617, '#764e3b')
    book(m, x-.22, 1.1165, back+1.08, '#518c94', -.073, True)
    m.box(x+.423, 1.175, back+1.136, .211, .119, .125, '#58a8b0')
    m.box(x+.423, 1.217, back+1.136, .22, .023, .135, cream)
    for k in range(7):
        m.box(x+.35+k*.024, 1.245+.01*sin(k), back+1.136, .014, .08, .014, cream)
    m.box(x-.961, 1.036, back+.145, .226, .083, .108, '#475b6c')
    m.box(x-.961, 1.088, back+.145, .225, .024, .109, '#b68964')
    a.block(x, .553, back + 1.037, 1.47, 1.1, .681)
    if half_width > 4.9:
        for s in (-1, 1):
            plant(a, x + s*(half_width-.665), back+.906, 1.032+s*.079, 109+s)
    rows = max(1, min(6, int((front - back - 3.6) / 1.52)))
    pairs = max(1, min(3, int((half_width - .92) / 1.05)))
    for i in range(rows):
        z = back + 2.632 + i * 1.52
        for s in (-1, 1):
            for k in range(pairs):
                desk(a, x + s * (1.182 + 1.018 * k), z, random)
    if modern:return
    for k in range(3):
        z = back + (front - back) * (.18 + .319 * k)
        for s in (-1, 1):
            m.box(x + s * half_width * .5, a.floor - .309, z, 1.486, .112, .278, '#c5c5bc')
            m.box(x + s * half_width * .5, a.floor - .37, z, 1.387, .031, .222, '#fffbed')
    if a.floor > 3.4:
        for fraction in (.294, .707):
            fan(m, x, back+(front-back)*fraction, a.floor, random.random()*tau)
