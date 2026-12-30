"""Third student canteen. Local +Z faces east, towards the science courtyard.
The corner entrance follows the exterior photograph. The rise, floor plan
and serving line are interpretations for the walkable ground floor.
"""
from math import cos, pi, sin, tau
from dining import condenser, pane, table, ENAMEL, IVORY, METAL
from windows import row

STONE = '#e7d6bc'
STEEL = '#596b6b'
FRAME = '#487274'


def twin_lamp(a, x, z):
    """Curved bronze arms and two frosted-glass globes by the entry walk."""
    bronze = '#694737'
    a.box(x, 1.92, z, .113, 3.84, .113, bronze)
    a.box(x, .24, z, .22, .48, .22, bronze)
    a.block(x, 1.92, z, .22, 3.84, .22)
    for y in (.12, .51, 3.19, 3.79):
        a.box(x, y, z, .193, .073, .193, '#ab8253')
    for side in (-1, 1):
        cx = x+.55*side
        for k in range(6):
            def point(t):
                return (x+side*.55*sin(t*pi/12), 3.23+.53*(1-cos(t*pi/12)), z)
            a.beam(point(k), point(k+1), .069, .069, bronze)
        a.box(cx, 3.77, z, .26, .08, .26, bronze)
        for j in range(-3, 3):
            def ring(h):
                r = .307*cos(h*pi/6)
                return [(cx+r*cos(i*tau/10), 4.08+.307*sin(h*pi/6), z+r*sin(i*tau/10))
                        for i in range(10)]
            a.shape(ring(j)+ring(j+1), [(i, i+10, (i+1)%10+10, (i+1)%10) for i in range(10)],
                    '#fff4cc', [.84+j*.076]*10+[.84+(j+1)*.076]*10)


def stairs(a, x, f, entrance):
    count, rise, run = (entrance[k] for k in ('steps', 'rise', 'run'))
    y, length = count*rise, run*count
    width, landing = 5.98, 1.34
    top = f+landing
    a.box(x-.63, y/2, f+landing/2, 7.74, y, landing, STONE, omit='back base')
    a.block(x-.63, y/2, f+landing/2, 7.74, y, landing)
    # A single walkable incline follows the stone treads. Narrow cheek
    # walls stop a player entering the high end sideways from the grass.
    a.meta['ramps'].append({'x': x, 'z': top+length/2, 'w': width, 'd': length,
                            'axis': 'z', 'from': y, 'to': 0})
    for i in range(count):
        h = y-i*rise
        z = top+(i+.5)*run
        a.box(x, h/2, z, width, h, run, STONE, omit='back base', shade=(.64, 1.))
        a.box(x, h-.018, z+run*.445, width, .036, .054, IVORY)
        if not a.lod:
            for k in range(-2, 3):
                a.box(x+k*width/5, h/2, z+.003, .012, h+.003, run, '#aea28e',
                      omit='base left right back')
        for s in (-1, 1):
            edge = x+s*(width/2+.115)
            a.box(edge, (h+.19)/2, z, .23, h+.19, run, '#bfac96', omit='base')
            a.block(edge, (h+.19)/2, z, .23, h+.19, run)
            if not a.lod and i in (0, 3, 5):
                a.box(edge, h+.54, z, .049, .80, .049, STEEL)
    for s in (-1, 1):
        edge = x+s*(width/2+.115)
        for height in (.36, .91):
            a.beam((edge, y+height, top), (edge, height, top+length), .064, .065, STEEL)
        a.block(edge, y/2+.49, top+length/2, .09, .98+y, length)


CREAM = '#f6e7ca'
BRONZE = '#624631'
GLAZING = '#352e29'


def leaf(a, x, y, z, width, height, handedness, *, two_sided=False):
    """The open leaf also exposes its +X face to the washbasins."""
    a.box(x, y+height/2, z, .065, height, width, CREAM, shade=(.81, 1.))
    grip = z+handedness*(width/2-.086)
    for side in ((-1, 1) if two_sided else (-1,)):
        a.box(x+side*.037, y+1.49, z, .017, .576, .176, '#a99071')
        a.box(x+side*.048, y+1.49, z, .012, .525, .142, GLAZING)
        if a.lod:
            continue
        a.box(x+side*.056, y+1.49, z+.051, .006, .475, .009, '#897d6f')
        a.box(x+side*.042, y+.972, grip, .03, .188, .063, '#89745d')
        a.box(x+side*.078, y+1.013, grip, .054, .048, .051, BRONZE)
        a.box(x+side*.111, y+1.013, grip-.052*handedness, .033, .039, .142, '#664b35')
        a.box(x+side*.061, y+.917, grip, .009, .052, .022, '#372e23')
        # A worn kick plate and short join at the threshold.
        a.box(x+side*.036, y+.082, z, .016, .116, width-.034, '#d2c3ac', shade=(.78, 1.))
        a.box(x+side*.048, y+.017, z, .026, .027, width, '#816d54')
    if a.lod:
        return
    for level in (.24, 1.82):
        a.box(x-.032, y+level, z-handedness*(width/2-.016), .035, .144, .044, BRONZE)


def side_doors(a, wall, y, z):
    """The second pair faces across the sheltered landing, not into the hall."""
    x = wall-.06
    a.box(x+.035, y+1.556, z, .077, 3.112, 1.78, '#523829')
    for side in (-1, 1):
        a.box(x-.018, y+1.571, z+side*.89, .107, 3.142, .062, CREAM)
        leaf(a, x-.024, y, z+side*.431, .85, 2.069, -side)
        for cy in (2.354, 2.849):
            a.box(x-.039, y+cy, z+side*.443, .027, .454, .839, GLAZING)
            if not a.lod:
                a.box(x-.057, y+cy-.187, z+side*.443, .012, .024, .824, '#665c45')
    for cy in (2.097, 2.604, 3.105):
        a.box(x-.021, y+cy, z, .103, .053, 1.787, CREAM)
    a.box(x-.019, y+2.6, z, .101, 1.017, .052, CREAM)
    a.box(x-.064, y+1.034, z, .018, 2.068, .025, BRONZE)
    a.block(wall-.084, y+1.58, z, .168, 3.16, 1.84)
    if a.lod:
        return
    # Cream notice to the right of the transom.
    a.box(wall-.025, y+1.693, z+1.283, .036, .706, .522, '#f3d18f')
    for i in range(6):
        a.box(wall-.047, y+1.909-i*.079, z+1.283, .009, .017, .32 if not i else .409, '#b38b57')


def entrance_door(a, x, y, face, width):
    """Left-hand opening. One leaf folded outward into the porch, dark returns."""
    top = 2.24
    for s in (-1, 1):
        edge = x+s*width/2
        a.box(edge, y+1.314, face, .072, 2.628, .178, CREAM)
        a.box(edge, y+top/2, face-.607, .095, top, 1.136, '#423532', shade=(.87, .46))
        a.block(edge, y+top/2, face-.568, .095, top, 1.214)
    a.box(x, y+top+.176, face-.012, width, .344, .096, '#47402e')
    for level in (top, top+.359):
        a.box(x, y+level, face, width+.072, .066, .17, CREAM)
    a.box(x, y+top+.04, face-.633, width, .08, 1.085, '#3e3228')
    a.box(x, y+.016, face-.523, width, .022, 1.304, '#9c8d7c', shade=(.53, .79))
    # The outer edge of the leaf stops short of the main circulation strip.
    hinge = x+width/2-.056
    leaf(a, hinge, y, face+.683, 1.216, 2.205, 1, two_sided=True)
    a.block(hinge, y+1.12, face+.68, .135, 2.24, 1.24)
    sign = x-width/2-.613
    a.sign(sign, y+2.041, face+.051, .815, .271, '入口', '#347528', '#ffffcc')
    a.box(sign, y+1.47, face+.016, .544, .851, .035, '#31803b')
    if a.lod:
        return
    for j in range(8):
        pane(a, sign, y+1.771-j*.086, face+.04, .437 if j%3 else .274, .016, '#c2de8f')
    for k, color in enumerate(('#e2ead3', '#29568f')):
        xx = x+width/2+.49+k*.683
        a.box(xx, y+1.617, face+.022, .377, .631, .032, color)
        for j in range(5):
            pane(a, xx, y+1.797-j*.083, face+.045, .266 if j else .177, .017,
                 '#ece8ce' if k else '#679b9b')


def basin(a, x, y, z):
    """Rounded porcelain bowl on a flared plinth with a short chrome tap."""
    profile = ((.139, 0), (.143, .056), (.081, .512), (.112, .634),
               (.255, .703), (.294, .79), (.294, .832), (.256, .843),
               (.204, .751), (.055, .71))
    divisions = 12 if not a.lod else 7
    points = [(x+radius*cos(i*tau/divisions), y+level, z+.83*radius*sin(i*tau/divisions))
              for radius, level in profile for i in range(divisions)]
    faces = []
    for k in range(len(profile)-1):
        for i in range(divisions):
            p, q = k*divisions+i, k*divisions+(i+1)%divisions
            faces.append((p, p+divisions, q+divisions, q))
    a.shape(points, faces, ENAMEL, [shade for shade in (.78, .92, .97, .69, .79, .96, 1., 1., .79, .55)
                                    for _ in range(divisions)])
    a.box(x, y+.704, z, .105, .012, .102, STEEL)
    a.box(x, y+.927, z-.198, .036, .223, .039, STEEL)
    a.box(x, y+1.022, z-.126, .041, .038, .177, METAL)
    a.box(x, y+.993, z-.049, .036, .053, .038, STEEL)
    a.box(x, y+1.074, z-.184, .091, .032, .045, METAL)


def porch(a, f, y, face, start):
    wall, post, h = start-.98, -15.25, a.floor
    door = a.b['entrance']
    x, gap = door['doorX'], door['width']
    # The stair and door are offset. Fold the first-floor wall back to form
    # an L-shaped lobby with two perpendicular doorways and a basin row.
    def brick(cx, cz, width, depth, bottom=y):
        a.box(cx, (h+bottom)/2, cz, width, h-bottom, depth, a.wall, shade=(.84, .53))
        a.block(cx, (h+bottom)/2, cz, width, h-bottom, depth)
    for l, r in ((-a.width/2, x-gap/2), (x+gap/2, wall)):
        brick((l+r)/2, face-.12, r-l, .24)
    brick(x, face-.12, gap, .24, y+2.24)
    brick(wall+.12, (f+face)/2-.12, .24, f-face+.24)
    brick((wall+start)/2, f-.12, start-wall, .24)
    entrance_door(a, x, y, face, gap)
    side_doors(a, wall, y, (f+face)/2-.099)
    for i in range(4):
        basin(a, x+gap/2+.496+i*.722, y, face+.284)
    a.block(x+gap/2+1.571, y+.448, face+.282, 2.77, .896, .564)

    # Flat ivory overhang and bricked edge beams on a single central pier.
    a.box(-13.472, h+.01, f-.966, 8.707, .345, 4.888, ENAMEL, shade=(.72, 1.))
    a.block(-13.472, h+.01, f-.966, 8.707, .345, 4.888)
    a.box(-13.472, h+.202, f-.966, 8.79, .063, 4.938, IVORY)
    a.box(post, (h+y)/2, f-.008, .626, h-y, .625, a.wall, shade=(1., .65))
    a.block(post, (h+y)/2, f-.008, .626, h-y, .625)
    a.box((post+start)/2, h-.318, f, start-post+.62, .365, .599, a.wall, shade=(.52, .71))
    a.box(post, h-.318, (f+face)/2, .607, .365, f-face, a.wall, shade=(.52, .71))
    for dx in (1.12, 2.58, 4.01):
        a.box(post+dx, h-.251, (f+face)/2, .184, .241, f-face, '#efe7d7')
    if not a.lod:
        pane(a, post, y+2.228, f+.313, .143, .361, IVORY)
        for k in range(4):
            a.box(post, y+.091+k*.074, f-.008, .633, .025, .633, '#a8523e')


def casements(a, start, f, y):
    """Lower windows have a barred exterior and a clear view from inside."""
    end = a.width/2
    span = (end-start)/a.bays
    gap = a.b['windows']['width']
    lo, hi = y+.84, a.floor-.57
    for j in range(a.bays):
        x = start+span*(j+.5)
        for bottom, top in ((y, lo), (hi, a.floor)):
            a.box(x, (top+bottom)/2, f-.12, span, top-bottom, .24, a.wall)
        for s in (-1, 1):
            a.box(x+s*(span+gap)/4, (lo+hi)/2, f-.12, (span-gap)/2, hi-lo, .24, a.wall)
        pane(a, x, (lo+hi)/2, f-.114, gap, hi-lo, '#86b9c6', True)
        a.box(x, lo, f, gap+.21, .1, .35, IVORY)
        a.box(x, hi+.068, f+.166, gap+.28, .133, .61, STONE)
        for k in range(5):
            a.box(x+gap*(k/4-.5), (lo+hi)/2, f-.12, .055, hi-lo, .172, FRAME)
        if not a.lod:
            for k in range(-9, 10):
                a.box(x+k*gap/20, (lo+hi)/2, f+.06, .024, hi-lo, .027, STEEL, omit='base top')
            for h in (lo+.09, (hi+lo)/2, hi-.1):
                a.box(x, h, f+.06, gap+.08, .034, .042, STEEL)
        if j in (0, 2, 4):
            for s in (-1, 1):
                condenser(a, x+s*.48, a.floor+.24, f)
    a.block((start+end)/2, a.floor/2, f-.12, end-start, a.floor, .24)


def dining_room(a, y, face):
    m = a.interior
    w, f, ceiling = a.width, a.depth/2, a.floor-.064
    m.box(0, ceiling, 0, w-.42, .12, a.depth-.5, ENAMEL)
    m.box(0, y-.02, 0, w-.4, .054, a.depth-.51, '#f2e5cd')
    for i in range(-16, 17):
        m.box(i, y+.011, 0, .014, .012, a.depth-.52, '#c3b8a7', omit='base left right back front')
    for i in range(-7, 8):
        m.box(0, y+.011, i, w-.42, .012, .014, '#c3b8a7', omit='base left right back front')
    for side in (-1, 1):
        front = face if side < 0 else f
        m.box(side*(w/2-.24), (y+ceiling)/2, (front-f)/2, .06, ceiling-y, f+front-.50, '#f9e9ce')
        m.box(side*(w/2-.27), y+.49, (front-f)/2, .053, .98, f+front-.50, '#92b9ac')
    # Continuous counter, glazed serving slots and numbered menu boards.
    z = -f+1.93
    a.block(0, a.floor/2, -f+1.29, w, a.floor, 2.58)
    m.box(0, y+.44, z, w-.46, .88, 1.15, '#b4cfc3')
    m.box(0, y+.916, z, w-.46, .086, 1.25, IVORY)
    m.box(0, y+1.96, z-.32, w-.46, 2.1, .18, '#668783')
    menus = ('鲜汤粉面', '蒸点', '烧味饭', '小炒', '时蔬', '粥品', '糖水', '鲜果')
    for i, text in enumerate(menus):
        x = (i-3.5)*4
        m.box(x, y+2.54, z+.33, 3.97, .75, .31, IVORY)
        a.sign(x, y+2.54, z+.502, 3.74, .65, f'0{i+1} · {text}', '#25565a', '#ffe8ac')
        m.box(x, y+1.79, z+.33, 3.95, .049, .101, ENAMEL)
        for s in (-1, 1):
            m.box(x+s*1.926, y+1.55, z+.33, .074, 1.53, .11, ENAMEL)
        for k, color in enumerate(('#bb7145', '#c7d474', '#ebbd69', '#d87654')):
            xx = x+(k-1.5)*.68
            m.box(xx, y+.992, z+.08, .59, .072, .44, METAL)
            m.box(xx, y+1.042, z+.08, .53, .053, .39, color)
        for j in range(3):
            m.box(x, ceiling-.176, -3.35+j*4.37, 1.59, .13, .32, METAL)
            m.box(x, ceiling-.25, -3.35+j*4.37, 1.48, .058, .30, '#fffeda')
    a.meta['seats'] = []
    for i, x in enumerate((-7.63, -2.43, 2.43, 7.63, 12.83)):
        for j, z in enumerate((-2.44, 1.31, 5.06)):
            table(a, x, z, i+j, y)


def third_dining(a):
    w, f, h = a.width, a.depth/2, a.floor
    entrance = a.b['entrance']
    x = entrance['x']
    y = entrance['steps']*entrance['rise']
    height = h*a.n+a.b['roof']['height']
    # Recess the short wing to expose a broad return for the vertical lettering.
    corner, face = x-2.08, f-3.29
    for left, right, front in ((-w/2, corner, face), (corner, w/2, f)):
        cx, cz = (left+right)/2, (front-f)/2
        base = 0 if a.lod >= 2 else h
        a.box(cx, (height+base)/2, cz, right-left, height-base, front+f, a.wall)
        a.block(cx, (height+base)/2, cz, right-left, height-base, front+f)
        a.box(cx, height-.077, cz, right-left+.28, .154, front+f+.28, IVORY)
        a.box(cx, height-.001, cz, right-left, .013, front+f, a.tiles, omit='base')
    if a.lod == 3:
        return
    size = (a.b['windows']['width'], a.b['windows']['height'])
    start = x+2.71
    for j in range(a.n):
        if j or a.lod >= 2:
            row(a, j, 'front', start, w/2, a.bays, f, size, h*.53)
        row(a, j, 'rear', -w/2, w/2, a.bays+2, -f, size, h*.53)
        row(a, j, 'west', -f, face, 3, -w/2, size, h*.53)
        row(a, j, 'east', -f, f, 4, w/2, size, h*.53)
    if a.lod >= 2:
        return
    a.meta['signs'].append(dict(x=corner-.028, y=9.69, z=f-1.53, w=1.49, h=6.49,
                                text=a.b['name'], bg='', fg='#fff5da', yaw=-pi/2, vertical=True))
    a.box(0, y/2, 0, w, y, a.depth, STONE, omit='base')
    a.block(0, y/2, 0, w, y, a.depth)
    for side in (-1, 1):
        length = a.depth if side == 1 else face+f
        xx = side*(w/2-.11)
        a.box(xx, (h+y)/2, length/2-f, .22, h-y, length, a.wall)
        a.block(xx, h/2, length/2-f, .22, h, length)
    a.box(0, (h+y)/2, -f+.12, w, h-y, .24, a.wall)
    a.block(0, h/2, -f+.12, w, h, .24)
    stairs(a, x, f, entrance)
    porch(a, f, y, face, start)
    casements(a, start, f, y)
    twin_lamp(a, -w/2-4.22, f-.51)
    if not a.lod:
        dining_room(a, y, face)
