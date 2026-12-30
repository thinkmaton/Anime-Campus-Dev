"""Senior entrance halls and return stair, in local metres. The southeast
screen is deliberately off-axis to preserve the old central classroom route.
Unsurveyed bays are kept closed. See src/world/seniorHall.ts for the writing.
"""

from math import sin, cos, tau

IVORY = '#fff9e9'
STONE = '#e4decf'
PALE = '#f4f0e7'
GROUT = '#ada99d'
STEEL = '#586e76'
WOOD = '#5a3427'
GOLD = '#efc374'
HALL = 5.15
DECK = .45
SHAFT_LEFT, SHAFT_RIGHT = -19.46, -14.10


def fixed(a, x, y, z, w, h, d, colour):
    a.box(x, y, z, w, h, d, colour, shade=(.79, 1.))
    a.block(x, y, z, w, h, d)


def strip(a, x, y, z, w, d, colour):
    """Only the top surface of a stone joint is visible."""
    a.shape([(x+dx*w, y, z+dz*d) for dx,dz in
             ((-.5,.5),(.5,.5),(.5,-.5),(-.5,-.5))], [(0,1,2,3)], colour)


def battens(a, x, y, z, width=1.42):
    m = a.interior
    m.box(x, y, z, width+.08, .072, .232, '#abb3ad', omit='top')
    for s in (-1, 1):
        m.box(x+s*(width*.5-.08), y+.125, z, .022, .23, .021, STEEL)
        m.box(x, y-.063, z+s*.057, width, .055, .05, '#fffff4', omit='top')


def senior_hall(a, front, gate):
    f, height = a.depth/2, a.floor
    jamb = HALL - gate/2
    side = a.width/2 - HALL
    # Preserve the exterior aperture and open a wider columned space behind it.
    for s in (-1, 1):
        fixed(a, s*(HALL+side/2), height/2, (front+f)/2, side, height, f-front, a.wall)
        fixed(a, s*(HALL-jamb/2), height/2, f-.31, jamb, height, .62, a.wall)
    fixed(a, 0, height-.59, f-.29, gate, 1.18, .58, PALE)
    fixed(a, 0, DECK/2, (f+front)/2, HALL*2, DECK, f-front, '#f5e9cf')

    # Each flight has three risers including the deck edge. The main campus
    # paving at the south end is 45 mm lower than the courtyard paving.
    for edge, direction, width, base in ((f, 1, gate+.27, 0), (front, -1, HALL*2, .045)):
        for i in (1, 2):
            top = DECK - i*(DECK-base)/3
            z = edge + direction*(i-.5)*.47
            fixed(a, 0, top/2, z, width, top, .47, STONE)
            strip(a, 0, top+.004, z+direction*.216, width, .028, '#a09685')
            if not a.lod:
                for j in range(-3, 4):
                    strip(a, j*width/7, top+.004, z-.025*direction, .012, .401, GROUT)
    # Stone screen with a shadow joint, dark timber frame and a gold fillet.
    sx, sz = 2.03, front+1.10
    fixed(a, sx, (DECK+height)/2, sz, 2.98, height-DECK, .32, STONE)
    a.box(sx, DECK+.104, sz, 3.04, .208, .378, '#9d9689')
    a.box(sx, 2.38, sz+.197, 2.75, .916, .14, WOOD)
    a.box(sx, 2.38, sz+.272, 2.61, .793, .024, GOLD)
    a.sign(sx, 2.38, sz+.291, 2.56, .751, '高三學堂', '#45251e', '#ffd772')
    if a.lod:
        return

    m = a.interior
    # Large ivory slabs, grooved skirting and a restrained double inlay border.
    for i in range(-5, 6):
        strip(m, i*.89, DECK+.005, (f+front)/2, .012, f-front, '#c3b8a8')
    for i in range(8):
        strip(m, 0, DECK+.005, front+.18+i*.887, HALL*2, .013, '#c3b8a8')
    for s in (-1, 1):
        for x,w in ((4.71,.08), (4.57,.024)):
            strip(m, s*x, DECK+.009, (f+front)/2, w, f-front, '#97826b')
        m.box(s*(HALL-.028), DECK+.121, (f+front)/2, .06, .242, f-front, '#918e87')
        for z in (front+.53, f-.92):
            fixed(a, s*4.90, height/2, z, .46, height, .51, IVORY)
            m.box(s*4.90, DECK+.109, z, .495, .218, .545, GROUT)
            m.box(s*4.90, 3.727, z, .58, .27, .62, STONE)
    for i in range(5):
        m.box(sx, .69+i*.69, sz, 2.99, .016, .33, GROUT, omit='top base')
    for dx in (-.76, 0, .76):
        m.box(sx+dx, 2.375, sz, .014, 3.466, .331, GROUT, omit='left right top base')
    for s in (-1, 1):
        m.box(sx+1.345*s, 2.38, sz+.265, .077, .93, .106, '#75412b')
        m.box(sx, 2.38+.445*s, sz+.265, 2.64, .058, .103, '#75412b')
        for t in (-1, 1):
            m.box(sx+1.347*s, 2.38+.352*t, sz+.323, .039, .039, .017, GOLD)
    # White ceiling coffers on one continuous soffit, each batten hangs
    # between beams so there is clearance above the landing.
    m.box(0, height-.048, (front+f)/2, 2*HALL, .092, f-front, PALE, omit='top')
    for i in range(-2, 3):
        m.box(i*2.09, height-.217, (front+f)/2, .207, .258, f-front, IVORY, omit='top')
    for i in range(4):
        m.box(0, height-.231, front+.21+1.915*i, HALL*2, .277, .215, IVORY, omit='top')
    for x in (-3.135,-1.045,1.045,3.135):
        for j in (0, 1):
            battens(a, x, height-.333, front+2.98+1.915*j)
    # The left side is a row of bright, high windows between white piers.
    x, mid = -HALL, (front+f)/2-.2
    m.box(x+.04, 2.1, mid, .085, 3.44, 4.92, IVORY)
    m.box(x+.092, 2.265, mid, .022, 2.38, 4.6, '#a1cdd3', glass=True, omit='left front back top base')
    for i in range(-3,4):
        m.box(x+.117, 2.265, mid+i*.763, .074, 2.46, .056, PALE)
    for y in (1.081, 2.892, 3.45):
        m.box(x+.144, y, mid, .098, .076, 4.68, PALE)
    m.box(x+.224, 1.021, mid, .37, .081, 4.87, STONE)
    # Right wall and frame align with the procedural calligraphy panel.
    m.box(HALL-.061, 2.28, mid, .134, 1.24, 4.29, WOOD)
    m.box(HALL-.138, 2.28, mid, .034, 1.13, 4.17, '#b68a58')


def return_flight(a, x, low, z0, z1, width):
    """Half-storey flight. Use one slope and closed treads for each leg."""
    rise = a.floor/2
    high = low+rise
    start, end = (low, high) if z0<z1 else (high, low)
    a.meta['ramps'].append(dict(x=x, w=width, z=(z0+z1)/2, d=abs(z1-z0),
                                axis='z', **{'from':start, 'to':end}))
    m = a.interior
    count = 12
    for i in range(count):
        y = low+(i+1)*rise/count
        z = z0+(i+.5)*(z1-z0)/count
        m.box(x, y-.117, z, width, .234, abs(z1-z0)/count, STONE,
              omit='left right base')
        strip(m, x, y+.005, z-.415*(z1-z0)/count, width, .028, '#998774')
    m.beam((x,low-.123,z0), (x,high-.123,z1), width, .22, PALE, closed=False)
    for s in (-1, 1):
        rail = x+s*(width/2-.092)
        m.beam((rail,low+.935,z0), (rail,high+.935,z1), .072, .059, WOOD)
        for i in range(5):
            t = (i+.22)/5
            m.box(rail, low+rise*t+.502, z0+(z1-z0)*t, .045, .83, .045, STEEL)


def stair_bay(a, back, rear):
    """West return stair continues from the existing first-floor gallery.
    Its shaft replaces only a closed bay beside the old landing.
    """
    f, half = a.floor, a.width/2
    left, right = SHAFT_LEFT, SHAFT_RIGHT
    mid, width = (left+right)/2, right-left
    near, far, end = rear-2.15, rear-6.47, rear-8.7
    # Split both the massive upper wing and the classroom roof slab at the cut.
    for lo, hi in ((-half,left),(right,half)):
        fixed(a, (lo+hi)/2, 2*f-.11, (rear+back)/2, hi-lo, .212, rear-back, PALE)
        fixed(a, (lo+hi)/2, (a.n+2)*f/2, (rear+back)/2, hi-lo, (a.n-2)*f, rear-back, a.wall)
    fixed(a, mid, 1.5*f, (end+back+.18)/2, width, f, end-back-.18, a.wall)
    fixed(a, mid, (a.n+2)*f/2, (end+back)/2, width, (a.n-2)*f, end-back, a.wall)
    height = (a.n-1)*f
    for x in (left+.08,right-.08):
        fixed(a, x, f+height/2, (rear+end)/2, .16, height, rear-end, IVORY)
    fixed(a, mid, f+height/2, end+.08, width-.32, height, .16, IVORY)
    fixed(a, mid, f+height/2, (near+far)/2, .16, height, near-far, STONE)
    east, west = mid+1.24,mid-1.24
    leg = 2.4
    for level in range(1, a.n-1):
        y = f*level+.045
        return_flight(a, east, y, near, far, leg)
        return_flight(a, west, y+f/2, far, near, leg)
        fixed(a, mid, y+f/2-.125, (end+far)/2, width, .25, far-end, PALE)
        fixed(a, mid, y+f-.125, (near+rear)/2, width, .25, rear-near, PALE)
        battens(a, mid, y+f/2+3.47, far-.99)
    # Enclose the space under the first descending leg and guard the final drop.
    fixed(a, west, 1.5*f, near-.06, leg, f-.28, .12, PALE)
    fixed(a, east, (a.n-1)*f+.55, near-.07, leg, 1.04, .14, STONE)
    a.box(east, (a.n-1)*f+1.08, near-.07, leg, .085, .192, WOOD)
    for level in range(1, a.n):
        y = f*level
        a.box(mid, y+3.618, rear, width, .984, .265, IVORY)
        a.sign(mid, y+3.59, rear+.147, 2.56, .48, f'楼梯   ·   {level+1}F', '#245367', '#fff4cf')
        battens(a, mid, y+3.52, near+1.04)


def gallery_edge(a, left, right, floor, z, direction):
    """White fascias and a thin steel rail on top of the red-brick parapet."""
    x, span = (left+right)/2, right-left
    a.box(x, floor-.134, z+.085*direction, span, .182, .136, IVORY)
    a.box(x, floor+1.17, z, span, .04, .047, '#a1b1b9')
    if a.lod:
        return
    n = round(span/2.82)
    for i in range(n+1):
        a.box(left+.039+(span-.078)*i/n, floor+1.103, z,
              .028, .156, .032, STEEL, omit='top base')
    # White cantilever beams sit below the slab and above the walking line.
    for i in range(1, n, 2):
        a.box(left+span*i/n, floor-.347, z-direction*1.21, .186, .206, 2.51,
              PALE, omit='top')


def courtyard_tree(a):
    """White tree well and stepping-stone path on the existing grass island."""
    x, z, _ = a.b['academy']['trees'][0]
    for i in range(24):
        alpha, beta = i*tau/24, (i+1)*tau/24
        def at(angle, radius, y):
            return (x+radius*cos(angle),y,z+radius*sin(angle))
        rim = [at(t,r,y) for t in (alpha,beta) for r,y in
               ((1.23,.25),(1.23,.422),(1.057,.422),(1.057,.25))]
        a.shape(rim, [(0,1,5,4), (1,2,6,5), (2,3,7,6)], IVORY,
                [.59,1.,1.,.56,.59,1.,1.,.56])
    a.block(x, .328, z, 2.30, .17, 2.30)
    for i in range(6):
        strip(a, x+1.7+i*.425, .257, z-.365-i*.229, .4, .75, '#e6d6b7')


def senior_lobbies(a, front, rear):
    for s in (-1,1):
        x = 8.1*s
        a.box(x, 1.87, front-.144, 5.37, 1.68, .21, '#90502a')
        a.box(x, 1.87, front-.26, 5.24, 1.56, .054, IVORY)
    if a.lod:
        return
    if a.b['academy']['subject']=='science':
        courtyard_tree(a)
        # Paired uprights and a high crossbeam frame the banner bay.
        # They lie within the existing railing, clear of each walkway.
        for side in (-1,1):
            x = side*6.5
            a.box(x, (a.n+1)*a.floor/2, rear+2.535, .395,
                  (a.n-1)*a.floor, .27, a.wall)
            a.box(x, a.n*a.floor+.36, rear+1.45, .41, .721, 2.46, a.wall)
        a.box(0, a.n*a.floor+.644, rear+2.535, 13.35, .181, .334, IVORY)
    # Repeated bays along the north and south galleries. Keep the entrance
    # axis, glazed side court and existing teacher's door free.
    extent = a.width/2-a.b['academy']['sideWidth']
    for level in range(a.n):
        y = level*a.floor
        for z, direction in ((front,-1),(rear,1)):
            for sign in (-1,1):
                x = sign*(extent-1.68)
                if direction>0 and sign<0 and level>0:continue
                a.box(x, y+1.312, z+direction*.102, 1.62, 2.57, .212, WOOD)
                for dx in (-.382,.382):
                    a.box(x+dx, y+1.312, z+direction*.215, .733, 2.49, .044, '#925d43')
                    a.box(x+dx, y+1.812, z+direction*.244, .583, 1.093, .022, '#77a8ac',
                          glass=True)
                    a.box(x+dx*.24, y+1.146, z+direction*.282, .046, .225, .05, GOLD)
                a.block(x, y+1.312, z+direction*.143, 1.62, 2.57, .286)
            if level<a.n-1:
                for x in (-13,-6.5,0,6.5,13):
                    battens(a, x, y+3.67, z+direction*1.25)


def north_eaves(a):
    """Green tile eaves along the elevation facing the inscription wall.
    The canopy spans the central part of the passage, with a clear route below.
    """
    if a.lod > 1:
        return
    z = -a.depth/2
    for sign in (-1,1):
        x = sign*11.86
        fixed(a, x, 3.98, z-2.85, .58, 7.96, .56, a.wall)
        a.box(x, 7.98, z-1.50, .71, .18, 3, IVORY)
    for i in range(-3, 3):
        x = (i+.5)*3.55
        fixed(a, x, 3.92, z-2.96, .29, 7.84, .28, a.wall)
        a.box(x, 7.57, z-2.95, .52, .35, .5, IVORY)
        a.box(x, .44, z-2.95, .35, .88, .35, STONE)
    for y in (4.16, 7.86):
        a.box(0, y, z-1.63, 24.07, .27, 3.28, IVORY)
    a.box(0, 4.76, z-2.98, 23.48, 1.06, .2, a.wall)
    a.box(0, 5.33, z-2.98, 23.55, .11, .31, PALE)
    a.box(0, 7.62, z-3.06, 23.92, .32, .29, STONE)
    a.beam((0, 8.54, z), (0, 8.04, z-3.5), 24.68, .12, '#286e53')
    if not a.lod:
        for i in range(-81, 82):
            a.beam((i*.15, 8.62, z), (i*.15, 8.11, z-3.5), .061, .082, '#43906e',closed=False)
