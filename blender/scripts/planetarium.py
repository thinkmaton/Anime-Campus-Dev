"""完美天象馆。参照 circular 和 circular-side，圆廊、采光鼓座和02:22 航拍可见的露台、三重琉璃檐。"""
from math import cos, sin, tau

from architecture import tone

IVORY, GOLD = '#f4ecd9', '#edb15a'
SASH, GLASS = '#72433e', '#396581'
BAYS = 16


def polar(angle, radius, y, center=(0., 0.)):
    return (center[0] + radius * sin(angle), y, center[1] + radius * cos(angle))


def band(a, start, end, count, color, *, center=(0., 0.), tint=(.84, 1.), flutes=False):
    """Revolve a section in (radius, elevation). Inward slopes face the sky."""
    def point(i, pair):
        r, y = pair
        if flutes and i % 2:
            y += min(.036, r * .011)
        return polar(tau * i / count, r, y, center)

    for i in range(count):
        p, q = point(i, start), point(i + 1, start)
        u, v = point(i + 1, end), point(i, end)
        shades = [tint[0], tint[0], tint[1], tint[1]]
        if flutes:
            # Glazed half-round tile highlights taper toward the finial.
            shades = [s * (.82 if (i + k) % 2 == 0 else 1.18)
                      for k, s in enumerate(shades)]
        if end[0] == 0:
            a.shape([p, q, u], [(0, 1, 2)], color, shades[:3])
        else:
            a.shape([p, q, u, v], [(0, 1, 2, 3)], color, shades)


def column(a, angle, radius, top):
    x, _, z = polar(angle, radius, 0.)
    a.block(x, top * .5, z, .48, top, .48)
    if a.lod >= 3:
        return
    if a.lod == 0:
        profile = [(.30, 0.), (.30, .13), (.242, .19), (.242, .25),
                   (.198, .29), (.18, top - .31), (.215, top - .26),
                   (.215, top - .21), (.254, top - .16), (.254, top - .10),
                   (.31, top - .055), (.31, top)]
    elif a.lod == 1:
        profile = [(.275, 0.), (.275, .19), (.20, .24),
                   (.18, top - .23), (.28, top - .12), (.28, top)]
    else:
        profile = [(.215, 0.), (.19, top)]
    for p, q in zip(profile, profile[1:]):
        band(a, p, q, (12, 8, 6)[a.lod], IVORY, center=(x, z),
             tint=(.90, .69) if q[1] - p[1] > 1 else (.73, .95))


def facade(a, r, h):
    # Split each bay into two chords, with the central doors facing local +Z.
    for i in range(BAYS * 2):
        left, right = i * tau / (2 * BAYS), (i + 1) * tau / (2 * BAYS)
        door = i in (0, BAYS * 2 - 1)
        pier_on_right = i % 2 == 0
        wide = i in (2, 3, 28, 29)   # red brick shoulders of the entry
        margin = (.41 if wide else .16) if not door else .055
        lo, hi = (0., 1 - margin) if pier_on_right else (margin, 1.)

        def panel(x0, x1, y0, y1, color, relief=0., glass=False, shade=(.89, 1.)):
            # Interpolate on the same chord for every layer to avoid z fighting.
            def corner(x, y):
                return ((r + relief) * ((1-x) * sin(left) + x * sin(right)),
                        h * y,
                        (r + relief) * ((1-x) * cos(left) + x * cos(right)))
            a.shape([corner(x0,y0), corner(x1,y0), corner(x1,y1), corner(x0,y1)],
                    [(0,1,2,3)], color, [shade[0]] * 2 + [shade[1]] * 2, glass)

        if a.lod == 3:
            panel(0, 1, 0, .5, a.wall)
            panel(0, 1, .5, .90, GLASS)
            panel(0, 1, .90, 1., a.wall)
            continue
        panel(0, 1, .429, .501, IVORY)
        panel(0, 1, .941, 1., a.wall, shade=(.76,.49))
        panel(0, 1, 0, .027, '#cbc0ae')
        for base, top in ((.027, .429), (.501, .941)):
            start = base if (door or base > .5) else .102
            if start > base:
                panel(0, 1, base, start, a.wall)
            u, v = (hi, 1.) if pier_on_right else (0., lo)
            panel(u, v, start, top, a.wall)
            panel(lo, hi, start, top, GLASS, glass=True, shade=(.53, .96))
            if a.lod >= 2:
                continue
            panel(lo, hi, top - .013, top, SASH, .024)
            panel(lo, hi, top - .112, top - .102, SASH, .024)
            panel(lo, hi, start, start + .012, SASH, .024)
            for t in (lo, (lo + hi) * .5, hi - .035):
                panel(t, t + .035, start, top, SASH, .04)
            if base < .5 and i in (0, 1, BAYS*2-2, BAYS*2-1):
                # The paired safety stripes continue from the doors across the sidelights.
                panel(lo, hi, .135, .146, '#ffe183', .057)
                panel(lo, hi, .171, .182, '#f6d56a', .057)
                if door:
                    u = .052 if i == 0 else .932
                    panel(u, u+.014, .19, .257, '#f6e7bd', .066)
        # Warm timber louvres along the side galleries, absent at the entrance.
        if 4 <= i < 2 * BAYS - 4 and a.lod < 2:
            panel(0, 1, .414, .572, '#80463c', .066)
            if not a.lod:
                for j in range(9):
                    y = .418 + j * .017
                    panel(0, 1, y, y + .012, '#b37456', .079, shade=(.62, 1.12))
            panel(.95, 1., .365, .955, SASH, .095)

    if a.lod < 2:
        a.box(0, .465*h, r + .10, 3.28, 1.04, .48, IVORY, shade=(.78,1.))
        a.box(0, .465*h + .53, r + .10, 3.54, .14, .61, '#d6cbbc')
        a.box(0, .465*h, r + .36, 2.73, .74, .10, '#806a50')
        a.sign(0, .465*h, r + .428, 2.65, .656, a.b['name'], '#51453f', '#ffda81')
        for sign in (-1, 1):
            a.box(1.505 * sign, .23*h, r + .023, .216, .46*h, .44, IVORY)
            a.box(1.505 * sign, .716*h, r + .023, .17, .354*h, .362, IVORY)
            a.box(1.505 * sign, .93*h, r + .031, .351, .298, .416, IVORY)
        a.box(0, .934*h, r+.083, 3.38, .39, .36, IVORY, shade=(.68,1.))


def canopy(a, inside, edge, y, rise, crown, top=False):
    """Painted soffit, exposed rafter ends and concave glazed tile courses."""
    n = (320, 96, 48, 24)[a.lod] // (2 if top else 1)
    band(a, (inside - .12, y), (edge, y), n, GOLD, tint=(.54, .92))
    lip = rise * .119
    band(a, (edge, y), (edge, y + lip), n, GOLD)
    if a.lod == 0:
        for i in range(n // 4):
            angle = i * tau * 4 / n
            a.beam(polar(angle, inside + .09, y - .052),
                   polar(angle, edge - .105, y - .052), .108, .117, '#ffe1a3')
    steps = (6, 4, 2, 2)[a.lod]
    def slope(t):
        return edge + (crown-edge)*t, y + lip + (rise-lip)*(.36*t + .64*t*t)
    for j in range(steps):
        band(a, slope(j/steps), slope((j+1)/steps), n, a.tiles,
             tint=(.94, 1.), flutes=a.lod == 0)
    if not a.lod:
        # Close the ridged leading edge where the tile courses meet the fascia.
        for i in range(n):
            p = polar(i * tau / n, edge, y + lip)
            q = polar((i+1) * tau / n, edge, y + lip)
            a.shape([p, q, polar((i + 1 - i % 2) * tau / n, edge, y + lip + .036)],
                    [(0, 1, 2)], tone(a.tiles, .77))


def drum(a, radius, base, height, count, masonry=False):
    """Alternating mullions and substantial piers on each clerestory."""
    sill = base + .135 * height
    band(a, (radius, base), (radius, sill), count, IVORY)
    band(a, (radius, sill), (radius, base + height), count, GLASS, tint=(.72,.36))
    if masonry:
        # Broad red-brick reveals between the windows of the lower drum.
        for i in range(8):
            angle = i*tau/8
            for j in (-1, 0):
                left, right = angle + j*.131, angle + (j+1)*.131
                bottom, top = sill, base+height
                a.shape([polar(left,radius+.035,bottom), polar(right,radius+.035,bottom),
                         polar(right,radius+.035,top), polar(left,radius+.035,top)],
                        [(0,1,2,3)], a.wall, [1.,1.,.62,.62])
    if a.lod >= 2:
        return
    band(a, (radius+.05,base+height-.088), (radius+.05,base+height), count, IVORY)
    for i in range(count):
        angle = i*tau/count
        main = i % (count // 8) == 0
        w = .20 if main else .049
        a.box(radius*sin(angle), base + height*.5, radius*cos(angle), w, height, w,
              IVORY if main else SASH, omit='top base')


def planetarium(a):
    r = min(a.width, a.depth) * .5
    h, rise = a.n * a.floor, a.b['roof']['height']
    wall = .876*r
    facade(a, wall, h)
    # Long horizontal strips in angle space approximate the curved wall.
    cuts = 25
    for i in range(cuts):
        t, u = (i / cuts - .5) * tau / 2, ((i + 1) / cuts - .5) * tau / 2
        z0, z1 = wall*sin(t), wall*sin(u)
        a.block(0., h*.5, (z0+z1)*.5, 2*wall*cos((t+u)*.5), h, z1-z0)
    for i in range(BAYS):
        column(a, (i+.5)*tau/BAYS, r-.27, h)
    # At 02:22 a flat terrace separates the lower tiled eave from two window drums.
    # Keep the podium aligned with the lower wall so the front door is on the walk.
    ring_count = (160, 96, 48, 24)[a.lod]
    if a.lod < 3:
        band(a, (1.118*r, .047), (1.077*r, .047), ring_count, '#edd7b1')
        band(a, (1.077*r, .047), (.858*r, .047), ring_count, '#cda78b')
        band(a, (1.118*r, 0), (1.118*r, .047), ring_count, '#b3886e')
        a.box(0, .11, wall+.244, 2.85, .13, .802, '#d6c4ae', omit='base')
        a.block(0, .11, wall+.244, 2.85, .13, .802)
    terrace = h + .112*rise
    intermediate = h + .336*rise
    clerestory = h + .446*rise
    crown = h + .614*rise
    canopy(a, wall, 1.103*r, h, terrace-h, .989*r)
    band(a, (.991*r, terrace), (.548*r, terrace), ring_count, '#bcaa92', tint=(1., .7))
    if a.lod < 2:
        # Slightly raised coping catches the sun above the outer eave.
        band(a, (.99*r, terrace), (.99*r, terrace+.061), ring_count, '#dbc5a6')
        band(a, (.99*r, terrace+.061), (.976*r, terrace+.061), ring_count, '#ead9be')
        band(a, (.976*r, terrace+.061), (.976*r, terrace), ring_count, '#9f795b')
        for radius in (.59, .905, .971):
            band(a, (radius*r, terrace+.012), (radius*r-.07, terrace+.012),
                 ring_count, '#e4cfa8' if radius == .59 else '#938274')
    drum(a, .55*r, terrace, intermediate-terrace, (80, 48, 32, 16)[a.lod], masonry=True)
    canopy(a, .55*r, .652*r, intermediate, clerestory-intermediate, .453*r, top=True)
    drum(a, .453*r, clerestory, crown-clerestory, (80, 48, 32, 16)[a.lod])
    canopy(a, .453*r, .527*r, crown, .272*rise, .142, top=True)
    cap = [(.142,.886), (.215,.908), (.125,.924), (.202,.94), (.233,.96), (.181,.984), (0.,1.)]
    for (rad, y), (rad2, y2) in zip(cap, cap[1:]):
        band(a, (rad, h + rise*y), (rad2, h + rise*y2), (16, 12, 8, 6)[a.lod],
             '#273f47' if y >= .924 else tone(a.tiles, .86))
