"""新科学馆，按航拍 02:58 的偏置钟楼、折进的连廊和围合天井建模。
翼楼的进深、廊宽、庭院细部和四层塔楼下的通行方式是游戏尺度估计。
"""
from math import cos, sin, tau

from architecture import tone
from roofs import hip_roof
from teaching import plaque


CREAM = '#f7e8d2'
SAND = '#dad0bc'
OAK = '#6b4845'
GOLD = '#e8b257'
SHADOW = '#784841'
GLASS = '#5182a0'


class Elevation:
    """Local u points right, v up, depth towards the viewer on a cardinal elevation."""
    def __init__(self, a, x, z, nx, nz):
        self.a, self.x, self.z, self.nx, self.nz = a, x, z, nx, nz

    def point(self, u, y, k=0):
        return self.x + self.nz*u + self.nx*k, y, self.z - self.nx*u + self.nz*k

    def relief(self, u, y, k, w, h, d, color, shade=(.81, 1.), solid=False):
        args = (*self.point(u, y, k), w if self.nz else d, h, d if self.nz else w)
        self.a.box(*args, color, shade=shade)
        if solid:
            self.a.block(*args)

    def panel(self, u, y, k, w, h, color, glass=False, shade=(.84, 1.)):
        pts = [self.point(u+i*w*.5, y+j*h*.5, k) for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))]
        self.a.shape(pts, [(0,1,2,3)], color, [shade[0]]*2 + [shade[1]]*2, glass)

    def stroke(self, x0, y0, x1, y1, k, w, color):
        """Flat bars for small details; one visible plane per stroke."""
        dx, dy = x1-x0, y1-y0
        scale = .5*w / (dx*dx+dy*dy)**.5
        ox, oy = -dy*scale, dx*scale
        pts = [self.point(x0-ox, y0-oy, k), self.point(x1-ox, y1-oy, k),
               self.point(x1+ox, y1+oy, k), self.point(x0+ox, y0+oy, k)]
        self.a.shape(pts, [(0,1,2,3)], color)


def glazing(e, u, y, width, height, cols=4, rows=2, k=.037):
    e.panel(u,y,k,width,height,GLASS,True,(.60,1.22))
    if e.a.lod >= 2:
        return
    for s in (-1, 1):
        e.panel(u + s*width*.5, y, k+.018, .086, height, OAK)
        e.panel(u, y + s*height*.5, k+.024, width+.086, .074, OAK)
    for j in range(1, rows):
        e.panel(u, y+height*(j/rows-.5), k+.03, width, .055, OAK)
    for j in range(1, cols):
        if e.a.lod == 0 or j == cols//2:
            e.panel(u+width*(j/cols-.5), y, k+.04, .051, height, OAK)


def wall_run(e, length, bays, gallery=False, first=0):
    """Long ribbon windows on the street; circulation galleries face the court."""
    a = e.a
    if a.lod == 3:
        return
    bay = length / bays
    f = a.floor
    levels = a.n - first
    height = f * levels
    width = min(a.b['windows']['width'], bay-.55)
    if not first and a.lod < 2:
        e.relief(0,.41,.016,length,.81,.12,SAND)
    for j in range(first, a.n):
        y = j*f
        if a.lod < 2:
            e.panel(0,y+.176,.027,length,.132,CREAM)
        for i in range(bays):
            u = (i+.5)*bay - length/2
            if gallery and i in (1,bays-2) and a.lod < 2:
                e.panel(u, y+1.4, .021, 1.87,2.8,SHADOW)
                glazing(e,u,y+1.726,1.54,1.689,cols=2)
                e.panel(u, y+1.4, .112, .068, 2.8, '#d59a5a')
            else:
                h = min(a.b['windows']['height'], f*.545)
                glazing(e,u,y+f*.53,width,h)
                if not a.lod and not gallery:
                    e.relief(u, y+f*.53-h/2-.06, .076, width+.24,.092,.179,CREAM)
        if gallery and a.lod < 2:
            e.relief(0,y+f-.176,.95,length,.233,2.04,CREAM)
            if j > 0:
                e.relief(0,y+.41,1.83,length,.86,.153, tone(a.wall,.87))
                e.relief(0,y+.879,1.83,length,.083,.215,CREAM)
                e.relief(0,y+1.095,1.83,length,.066,.075,OAK)
    if a.lod < 2:
        if gallery and first:
            # Join the arcade to the soffit of the covered passage.
            e.relief(0, f*first-.176, .95, length, .233, 2.04, CREAM)
        for i in range(1,bays) if not gallery else range(bays+1):
            offset = (i-bays/2)*bay
            if gallery:
                offset = max(-length/2+.18,min(offset,length/2-.18))
                e.relief(offset, f*first+height*.5,1.812,.356,height,.407,a.wall,solid=True)
                if a.lod==0:
                    e.relief(offset, f*first+height*.5,2.021,.22,height,.036,CREAM)
            elif i%3==0:
                e.relief(offset,height/2,.081,.523,height,.211,SHADOW)
                e.relief(offset,.407,.099,.651,.813,.299,SAND)


def pitched(a, x, z, w, d, base, rise, side=False):
    """Tiled gables with overhanging cheeks and shaded soffits along a local ridge."""
    span, depth = (d, w) if side else (w, d)
    end = span*.5
    hw, hd = end+.94, depth*.5+1.18
    def point(u, y, v):
        return (x+v, base+y, z-u) if side else (x+u,base+y,z+v)
    def box(u, y, v, l, h, b, color):
        a.box(*point(u,y,v), b if side else l,h,l if side else b,color,shade=(.76,1.))
    box(0,-.163,0,hw*2,.205,hd*2,GOLD)
    box(0,rise+.041,0,hw*2,.174,.232,tone(a.tiles,.79))
    strips = (round(2*hw/.32), 10, 6, 1)[a.lod]
    for s in (-1,1):
        def roof_point(u,t):
            flare = max(0., 1.-(hw-abs(u))/2.45)**2 * .34
            return point(s*u, -.065+rise*t+flare*(1.-t), s*hd*(1.-t))
        for i in range(strips):
            u, v = -hw+2*i*hw/strips, -hw+2*(i+1)*hw/strips
            tint = (1.13,.86,1.,.89)[i%4] if not a.lod else 1.
            points = [roof_point(u,0),roof_point(v,0),roof_point(v,1),roof_point(u,1)]
            a.shape(points, [(0,1,2,3)], tone(a.tiles,tint), [.96,.81,.83,1.08])
            if a.lod<2 and max(abs(u),abs(v))>end-2.5:
                # The gable overhang is visible from below when approaching the tower.
                a.shape(points, [(3,2,1,0)], tone(GOLD,.71))
            if a.lod==0 and i%2==0:
                box(s*u,-.295,s*(hd-.64),.094,.108,1.135,'#ffce79')
            if max(abs(u),abs(v))>hw-2.45 and a.lod<2:
                a.shape([point(s*u,-.126,s*hd), point(s*v,-.126,s*hd), points[1], points[0]],
                        [(0,1,2,3)], GOLD)
        # Outward triangular end walls, flecked ridge finials and white verge boards.
        a.shape([point(s*end,-.12,s*hd),point(s*end,-.12,-s*hd),point(s*end,rise,0)],
                [(0,1,2)], SHADOW)
        if a.lod<2:
            for sign in (-1,1):
                a.beam(point(s*hw,.26,sign*hd),point(s*hw,rise-.065,0),.15,.192,a.tiles)
                a.beam(point(s*(end+.05),.02,sign*(hd-.45)),
                       point(s*(end+.05),rise-.25,0),.15,.245,CREAM)
            a.beam(point(s*(hw-.27),rise+.086,0),point(s*(hw+.09),rise+.332,0),.19,.16,a.tiles)


def clock(e, y, r):
    """Four white square clock faces with thin bronze rings and hand-painted Roman ticks."""
    dark='#393a4c'
    e.relief(0,y,.159,2.31*r,2.31*r,.25,CREAM)
    e.panel(0,y,.294,2.08*r,2.08*r,'#fff8de')
    if e.a.lod < 2:
        for s in (-1,1):
            e.panel(s*1.067*r,y,.299,.063,2.17*r,OAK)
            e.panel(0,y+s*1.067*r,.299,2.17*r,.063,OAK)
    n = (56,32,16)[e.a.lod]
    def p(angle, radius, k):
        return e.point(r*radius*sin(angle),y+r*radius*cos(angle),k)
    for i in range(n):
        a, b = tau*i/n, tau*(i+1)/n
        e.a.shape([e.point(0,y,.312),p(b,.486,.312),p(a,.486,.312)],[(0,1,2)],'#d69c48')
        for radius in ((.482,.954) if e.a.lod<2 else (.954,)):
            e.a.shape([p(a,radius,.325),p(b,radius,.325),p(b,radius+.036,.325),p(a,radius+.036,.325)],
                      [(0,1,2,3)],dark)
    if e.a.lod<2:
        for i,glyph in enumerate(('XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI')):
            angle=i*tau/12
            def at(dx,dy):
                return ((sin(angle)*dy+cos(angle)*dx)*r,y+(cos(angle)*dy-sin(angle)*dx)*r)
            if e.a.lod==1:
                e.stroke(*at(0,.73),*at(0,.92),.34,.066,dark)
                continue
            for j,ch in enumerate(glyph):
                x=(j-(len(glyph)-1)/2)*.109
                offsets = [(0,0)] if ch=='I' else [(-.049,.049),(.049,-.049)] if ch=='X' else [(0,.049),(0,-.049)]
                for lo,hi in offsets:
                    e.stroke(*at(x+lo,.64),*at(x+hi,.88),.34,.027,dark)
    for angle, radius, k in ((10.1667*tau/12,.575,.363),(tau/6,.872,.38)):
        e.stroke(0,y,sin(angle)*radius*r,y+cos(angle)*radius*r,k,.092,dark)
    e.panel(0,y,.401,.151,.151,'#a2503e')


def casements(e, width, base, height):
    """Three top-hinged lights stand proud of the bronze staircase glazing."""
    a = e.a
    col, row = width/4, height/12
    for ix, iy in ((1, 1), (0, 8), (2, 9)):
        x = (ix-1.5)*col
        top = base+row*(iy+1)
        left, right = x-col*.47, x+col*.47
        points = [e.point(u,y,k) for u,y,k in
                  ((left,top-row*.83,.532), (right,top-row*.83,.532),
                   (right,top,.261),(left,top,.261))]
        a.shape(points, [(0,1,2,3),(3,2,1,0)], '#8fa3a3', [.7,.7,1.,1.], True)
        for i in range(4):
            a.beam(points[i-1], points[i], .044, .043, '#3d3937', closed=False)


def tower(a, x, front, size):
    f, floor_count = a.floor, a.n
    h = f*(floor_count+1)+.57
    opening = min(size*.399,3.07)
    lintel = min(2.87,f*.69)
    center = front-size/2
    for s in (-1,1):
        pier = (size-opening)*.5
        wing = x+s*(size-pier)*.5, h/2, center, pier, h, size
        a.box(*wing,a.wall,omit='base')
        a.block(*wing)
    span = x, (lintel+h)/2, center, opening, h-lintel, size
    a.box(*span,a.wall,omit='left right')
    a.block(*span)
    hip_roof(a,x,h,center,size,size,a.b['roof']['height']*.736,a.tiles,eave=1.022,ridge=.025)
    if a.lod==3:
        return
    # White collar below the flared tile eaves, continuous around the clock.
    a.box(x,h-.421,center,size+.352,.328,size+.352,CREAM,shade=(.91,.67))
    a.box(x,h-.614,center,size+.261,.072,size+.261,OAK)
    for nx,nz in ((0,1), (1,0), (-1,0), (0,-1)):
        e = Elevation(a,x+size*.5*nx,center+size*.5*nz,nx,nz)
        clock(e,h-f*.615,min(f*.381,size*.228))
        if a.lod>=2 and nz!=1:
            continue
        for level in range(1,a.n+1):
            e.relief(0,f*level,.073,size+.096,.146,.162,CREAM)
        for side in (-1,1):
            e.relief(side*(size/2-.44),h*.5,.06,.56,h,.19,tone(a.wall,.84))
            e.relief(side*(size/2-.086),h*.5,.132,.158,h-.43,.083,CREAM)
            if not nz:
                e.relief(side*size*.172,f*a.n/2,.123,.14,f*a.n,.094,CREAM)
            if nz==1:
                e.relief(side*(opening/2+.125),f*a.n/2,.179,.242,f*a.n,.274,CREAM)
                w=(size-opening)/2
                e.relief(side*(opening+w)/2,.424,.14,w,.85,.523,SAND)
        if nz==1:
            glazing(e,0,f*(a.n+1)/2,opening-.112,f*(a.n-1)-.15,4,12,.21)
            if not a.lod:
                casements(e,opening-.112,f+.075,f*(a.n-1)-.15)
            plaque(a,x,(lintel+f)/2,front+.128,opening*.905)
    # Recessed ceiling and paving under the clock; free passage leads into the garden.
    if a.lod<2:
        a.box(x,lintel-.023,center,opening,.045,size-.051,CREAM)
        for sign in (-1,1):
            a.box(x,lintel-.087,center+size*.25*sign,1.217,.082,.271,'#fff9cd')
            xx = x+sign*(opening/2-.016)
            a.box(xx,.424,center,.086,.85,size,SAND)
            a.box(xx,.863,center,.09,.046,size,CREAM)
        for i in range(3):
            a.box(x,.056,center+(i-1)*size*.3,opening-.03,.013,.074,'#aa7462')


def garden(a, center_x, center_z, x0,x1,z0,z1):
    """Planted island, warm pavers and dark stone inlay around the inner court."""
    from planetarium import band
    w,d = x1-x0, z1-z0
    cx,cz=(x0+x1)/2,(z0+z1)/2
    a.box(cx,.025,cz,w,.05,d,'#e3cfaf',omit='base')
    if a.lod>1:
        return
    if not a.lod:
        for j in range(1, round(d/1.6)):
            a.box(cx,.053,cz+(j/round(d/1.6)-.5)*d,w,.006,.021,'#c8b596',omit='base')
        for i in range(1, round(w/1.6)):
            a.box(cx+(i/round(w/1.6)-.5)*w,.055,cz,.021,.006,d,'#c8b596',omit='base')
    for sign in (-1,1):
        a.box(cx,.056,cz+sign*(d*.5-2.61),w,.011,.123,'#bb9673')
        a.box(cx+sign*(w*.5-2.61),.056,cz,.123,.011,d,'#bb9673')
    count = 48 if not a.lod else 24
    origin = center_x,center_z
    ring = [((4.,.068),(3.73,.068),'#b3926c'),
            ((3.62,.068),(3.54,.068),'#bc956d'),
            ((2.86,.05),(2.86,.469), '#b18863'),
            ((2.93,.469),(2.93,.541), CREAM),
            ((2.93,.541),(2.42,.541), CREAM),
            ((2.42,.541),(2.42,.411), '#956449'),
            ((2.42,.411),(0,.411),'#82af54')]
    for first,last,color in ring:
        band(a,first,last,count,color,center=origin)
    for i in range(11):
        t = tau*i/11
        x,z = center_x+1.908*cos(t),center_z+1.908*sin(t)
        h=.821+.138*cos(i*1.15)
        for first,last in [((.59,.406),(.635,h*.82)),((.635,h*.82),(.413,h)),((.413,h),(0,h*1.087))]:
            band(a,first,last,8,'#76ac4c' if i%2 else '#9bc65a',center=(x,z),tint=(.63,1.17))
    for i in range(7):
        dx=(i-3)*.81
        a.block(center_x,.336,center_z+dx,2*(2.86**2-dx**2)**.5,.672,.81)


def science_court(a):
    settings=a.b['courtyard']
    xedge, zedge = a.width/2, a.depth/2
    h, rise = a.floor*a.n, a.b['roof']['height']
    wing = settings['wingDepth']
    tx = settings['towerX']
    size = wing*.78
    right = tx+size/2
    portal = tx-size/2
    south_end = portal-settings['opening']
    left = -xedge+wing
    rear = -zedge+wing
    south = zedge-wing
    east_front = zedge-size
    east_back = east_front-wing
    if not (left+12<south_end and right+4<xedge and rear+6<east_back and a.n>=2):
        raise ValueError('Invalid laboratory wing, clock tower or courtyard dimensions')

    def block(x0,x1,z0,z1,bottom=0,top=h):
        args=((x0+x1)/2,(top+bottom)/2,(z0+z1)/2,x1-x0,top-bottom,z1-z0)
        a.box(*args, a.wall, shade=(.87,1.),omit='base' if not bottom else '')
        a.block(*args)

    def wall(x0,x1,z,side,count,**kwargs):
        wall_run(Elevation(a,(x0+x1)/2,z,0,side),x1-x0,count,**kwargs)

    def end(x,z0,z1,side,count,**kwargs):
        wall_run(Elevation(a,x,(z0+z1)/2,side,0),z1-z0,count,**kwargs)

    # Four joined wings with a set-back eastern arcade above the garden entrance.
    block(-xedge, xedge, -zedge, rear)
    block(-xedge, left, rear, south)
    block(right, xedge, rear, east_front)
    block(-xedge, south_end, south, zedge)
    block(south_end, right, east_back, east_front, a.floor-.2)
    tower(a,tx,zedge,size)
    wall(-xedge,south_end,zedge,1,a.bays)
    wall(-xedge,xedge,-zedge,-1,round(a.bays*a.width/(south_end+xedge)))
    end(-xedge,-zedge,zedge,-1,round(a.depth/4))
    end(xedge,-zedge,east_front,1,round((east_front+zedge)/4))
    wall(right,xedge,east_front,1,2)
    wall(left,right,rear,1,10,gallery=True)
    wall(left,south_end,south,-1,7,gallery=True)
    end(left,rear,south,1,5,gallery=True)
    end(right,rear,east_back,-1,3,gallery=True)
    wall(south_end,right,east_back,-1,3,gallery=True,first=1)
    wall(south_end,portal,east_front,1,1,first=1)

    # Distinct eave elevations prevent coincident soffits where wings intersect.
    pitched(a,0,-zedge+wing/2,a.width,wing,h,rise)
    pitched(a,(south_end-xedge)/2,zedge-wing/2,south_end+xedge,wing,h,rise)
    pitched(a,-xedge+wing/2,0,wing,south-rear,h-.19,rise*.89,side=True)
    pitched(a,(xedge+right)/2,(rear+east_back)/2,xedge-right,east_back-rear,h-.28,rise*.9,side=True)
    pitched(a,(xedge+south_end)/2,(east_back+east_front)/2,xedge-south_end,wing,h-.095,rise)
    if a.lod<3:
        # The south opening is a bridge between the clock and the main laboratory.
        width=portal-south_end
        x=(portal+south_end)/2
        center=(east_front+zedge)*.5
        for j in range(1,a.n):
            y=a.floor*j
            a.box(x,y-.09,center,width,.23,size-.64,CREAM)
            a.box(x,y+.41,zedge-.421,width,.919,.17,a.wall)
            a.box(x,y+.92,zedge-.421,width,.116,.273,SAND)
        a.box(x,h-1.005,center,width,.139,size-.74,CREAM)
        for s in (-1,1):
            a.box(x+width*.44*s,h-2.132,zedge-.523,.188,2.205,.22,CREAM)
        a.box((right+south_end)/2,.025,(zedge+south)*.5,right-south_end,.05,wing,'#d9bfa5',omit='base')
        # Land at the road's height; the clock opening and the covered aisle can both be walked.
        if not a.lod:
            for i in range(1,9):
                a.box((right+south_end)/2,.055,south+i*wing/9,right-south_end,.01,.03,'#b8997a')
        tx, tz = a.b['position'][0], a.b['position'][2]
        tree = settings['tree']
        garden(a,tree[0]-tx,tree[1]-tz,left,right,rear,south)
