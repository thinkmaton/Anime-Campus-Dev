"""Qingling Hall. Reconstructed for exploration, not a seating or survey plan.
The east stair landing in outdoorsAquatics.ts is twelve 186 mm risers high.
The west stage, three banks of seats and the wood court share this datum.
"""
from math import sin, cos, pi, tau

from architecture import tone

DECK = 12 * .186
BALCONY = DECK + 3.10
STAGE = DECK + 1.14
IVORY = '#f4e6cd'
TRIM = '#fff4d9'
IRON = '#676f76'
DARK = '#263246'
OAK = '#b46f45'
RED = '#8e2430'
NAVY = '#29436a'


def solid(a, x, y, z, w, h, d, color, omit='base'):
    a.interior.box(x,y,z,w,h,d,color,shade=(.78,1.),omit=omit)
    a.block(x,y,z,w,h,d)


def shell(a):
    """Keep the street walls and divide the east end around the real stairs."""
    w, d, h = a.width, a.depth, a.floor*a.n
    x, z = w/2, d/2
    def wall(px,py,pz,b,h,t):
        a.box(px,py,pz,b,h,t,a.wall,shade=(.79,1.))
        a.block(px,py,pz,b,h,t)
    wall(-x+.12,h/2,0,.24,h,d)
    for s in (-1,1):
        wall(0,h/2,s*(z-.12),w-.48,h,.24)
        wall(x-.12,h/2,s*(z+.94)/2,.24,h,z-.94)
    wall(x-.12,(4.85+h)/2,0,.24,h-4.85,1.88)
    # Recess the deck edges behind the brick skin, with a flush stone threshold.
    a.interior.box(0,DECK/2,0,w-.49,DECK,d-.49,'#b4a693',omit='base')
    a.interior.box(x-.13,DECK-.061,0,.26,.122,1.88,IVORY)
    a.block(0,DECK/2,0,w,DECK,d)
    # The warm wall lining faces inwards. The wide entrance remains flush.
    m = a.interior
    for s in (-1,1):
        m.box(0,7.21,s*(z-.257),w-.48,9.96,.032,IVORY,omit='base top')
        m.box(x-.258,7.21,s*(z+.94)/2,.034,9.96,z-.94,IVORY,omit='base top')
        m.box(x-.242,3.54,s*1.012,.162,2.636,.143,DARK)
        m.box(x-.27,3.57,s*5.56,.044,2.65,2.2,'#763e32')
        m.box(x-.31,3.57,s*5.56,.042,2.65,.041,OAK)
    m.box(x-.226,4.924,0,.216,.144,2.15,IRON)
    m.box(x-.268,8.522,0,.035,7.02,2.07,IVORY)
    m.box(-x+.26,7.21,0,.035,9.96,d-.47,IVORY)
    # Warm acoustic lining and paired high ribbon windows around the court.
    for s in (-1,1):
        for level, y in enumerate((3.68,8.49,10.67)):
            for i in range(10):
                cx=(i-4.5)*4.18
                m.box(cx,y,s*15.68,3.615,1.51,.056,'#425966' if level else '#4a3a39',omit='top base')
                for j in (-1,0,1):
                    m.box(cx+j*.896,y,s*15.623,.048,1.54,.053,'#a4b3ab',omit='top base')
                m.box(cx,y-.768,s*15.59,3.69,.087,.143,TRIM)
        for i in range(-5,6):
            m.box(i*4.18,8.66,s*15.589,.326,6.68,.239,'#e2c59d')
        for y in (7.47,9.51):
            m.box(0,y,s*15.476,48,.214,.557,IVORY)
    for j in range(-3,4):
        m.box(27.693,9.482,j*3.831,.07,2.32,3.13,'#526a79')
        m.box(27.624,9.482,j*3.831,.07,2.32,.073,TRIM)
        m.box(27.619,9.039,j*3.831,.07,.08,3.17,TRIM)


def floor_patch(m, x, z, width, depth, y, color):
    m.shape([(x+sx*width/2,y,z+sz*depth/2) for sx,sz in
             ((-1,1),(1,1),(1,-1),(-1,-1))],[(0,1,2,3)],color)


def arc(m, x, z, y, radius, start, sweep, color, n=44):
    for i in range(n):
        pts = [(x+r*cos(t),y,z+r*sin(t)) for t,r in
               ((start+i*sweep/n,radius), (start+(i+1)*sweep/n,radius),
                (start+(i+1)*sweep/n,radius+.057), (start+i*sweep/n,radius+.057))]
        m.shape(pts,[(0,1,2,3)],color)


def court(a):
    m=a.interior
    # Stagger maple boards, without projecting an image on the walk surface.
    for j in range(120):
        z=(j-59.5)*.262
        for i in range(10):
            start=max(-27.72,-27.72+i*6.35-(j%4)*1.535)
            end=min(27.72,-27.72+(i+1)*6.35-(j%4)*1.535)
            if end<=start:continue
            col=('#d18e4c','#d99452','#da9b55','#ce8a49','#df9d59')[(i*3+j*7+j//3)%5]
            floor_patch(m,(start+end)/2,z,end-start-.008,.256,DECK+.005,col)
    y=DECK+.013
    line='#fff5d7'
    floor_patch(m,0,0,.062,15,y,line)
    arc(m,0,0,y+.003,1.8,0,tau,line)
    for s in (-1,1):
        floor_patch(m,0,7.5*s,28.07,.064,y,line)
        floor_patch(m,s*14,0,.064,15,y,line)
        floor_patch(m,s*8.2,0,.056,4.88,y,line)
        for v in (-1,1):
            floor_patch(m,s*11.11,v*2.45,5.82,.064,y,line)
            floor_patch(m,s*13.211,v*6.61,1.58,.059,y,line)
        arc(m,s*8.2,0,y+.005,1.8,0,tau,line)
        arc(m,s*12.422,0,y,6.58,pi/2 if s>0 else -pi/2,pi,line)
        # In assembly layout the mobile baskets stand along the sidelines,
        # clear of the central walk from the east stairs to the west stage.
        z=s*10.164
        solid(a,0,DECK+.318,z,1.35,.632,1.53,NAVY)
        m.box(0,DECK+1.145,z,.76,1.341,.412,DARK)
        for side in (-1,1):
            m.beam((side*.346,DECK+1.456,z),(side*.346,DECK+3.54,s*7.417),.102,.159,TRIM)
            m.beam((side*.346,DECK+1.958,z),(side*.346,DECK+2.835,s*8.344),.079,.104,IRON)
        m.box(0,DECK+3.54,s*7.384,1.826,1.135,.093,'#d1e1da')
        for off in (-1,1):
            m.box(off*.296,DECK+3.292,s*7.318,.041,.476,.054,RED)
            m.box(0,DECK+3.292+off*.22,s*7.318,.61,.04,.054,RED)
        m.box(0,DECK+3.04,s*7.215,.134,.063,.272,'#bc4530')
        for j in range(16):
            def rim(u,drop=0):
                r=.231-drop*.165
                t=tau*u/16
                return r*sin(t),DECK+3.05-drop,s*6.89+r*cos(t)
            m.beam(rim(j),rim(j+1),.028,.028,'#e75b37',closed=False)
            for k in (-1,1):m.beam(rim(j),rim(j+k,.397),.008,.008,TRIM,closed=False)


def projection(m):
    """An original abstract red-and-gold curtain call, with no event lettering."""
    m.box(-25.872,6.381,0,.283,5.822,11.454,'#4c3330')
    m.box(-25.701,6.381,0,.09,5.46,11.08,'#f8e0ae')
    for j in range(40):
        t,u=tau*j/40,tau*(j+1)/40
        m.shape([(-25.64,6.73,0),(-25.64,6.73+1.284*cos(t),1.284*sin(t)),
                 (-25.64,6.73+1.284*cos(u),1.284*sin(u))],[(0,1,2)],'#e99849',
                [1.,.75+.23*cos(t),.75+.23*cos(u)])
    for band,color in enumerate(('#edb14f','#d45132','#ad2831')):
        x=-25.627+band*.014
        for i in range(36):
            left,right=[11.08*(j/36-.5) for j in (i,i+1)]
            def ridge(z):
                return 4.93-.258*band+.38*cos(z*1.03+band*.87)+.18*sin(z*1.98+band)
            m.shape([(x,3.66,left),(x,ridge(left),left),(x,ridge(right),right),(x,3.66,right)],
                    [(0,1,2,3)],color,[.66,1.,1.,.66])


def stage(a):
    m=a.interior
    solid(a,-24.06,DECK+.57,0,7.32,1.14,21.4,OAK)
    m.box(-24.06,STAGE+.009,0,7.32,.018,21.4,'#c98245')
    for k in range(-6,7):
        m.box(-20.388,DECK+.562,k*1.611,.024,.982,1.568,'#99502e',shade=(.57,.98))
    for s in (-1,1):
        for i in range(6):
            rise=.19*(i+1)
            solid(a,-18.42-(i+.5)*.33,DECK+rise/2,s*8.85,.33,rise,2.158,'#bb8155')
        m.box(-23.73,STAGE+3.359,s*9.77,6.19,6.7,1.82,'#a5633e')
        m.box(-20.72,STAGE+3.502,s*9.471,.48,7.01,1.412,'#cd8450')
        m.box(-27.656,7.005,s*12.307,.091,3.43,4.981,'#53433b')
        # Stacked dark speaker cabinets just inside the curtain.
        for y in (.471,1.38):
            solid(a,-21.162,STAGE+y,s*7.98,.728,.894,.746,DARK)
            m.box(-20.78,STAGE+y,s*7.98,.049,.796,.69,'#3e464c')
        # Folded velvet wings flank an unbranded projection screen.
        for j in range(15):
            z=s*(5.59+j*.23)
            m.box(-25.22+.11*cos(j*pi),6.171,z,.414,5.63,.246,
                  '#a52431' if j%2 else '#711e30',shade=(.68,1.))
        m.box(-25.27,6.183,s*8.6,3.122,5.633,.32,'#561c25')
    projection(m)
    m.box(-21.963,9.893,0,3.051,1.417,20.233,'#a6613c')
    m.box(-20.381,10.556,0,.472,.24,20.76,'#bd7d43')
    m.box(-25.002,8.847,0,.424,.451,17.67,RED)
    for i in range(-24,25):
        m.box(-24.754,8.81+.039*cos(i),i*.348,.176,.537,.273,'#8d1926')
    # Suspended lighting truss, hanging cables and warm light boxes.
    for z in (-8,-4,0,4,8):
        m.box(-19.25,10.022,z,.022,2.743,.022,IRON)
    for y in (8.367,8.702):
        m.box(-19.25,y,0,.142,.067,23.7,IRON)
    for i in range(40):
        z=(i-20)*.59
        m.beam((-19.25,8.38,z),(-19.25,8.687,z+.59),.036,.035,IRON,closed=False)
        if not i%3:
            m.box(-19.25,8.257,z,.274,.237,.32,DARK)
            m.box(-19.378,8.181,z,.064,.129,.247,'#fff7c7')


def roof_frame(a):
    """Shallow steel web trusses and two strips of clerestory glazing."""
    m,h=a.interior,a.floor*a.n
    for s in (-1,1):
        # The inner lining sits beneath the two existing metal gable faces.
        m.shape([(-27.83,h-.06,s*15.84),(27.83,h-.06,s*15.84),
                 (27.83,h+1.49,0),(-27.83,h+1.49,0)],
                [(3,2,1,0) if s>0 else (0,1,2,3)],'#626573')
        m.shape([(s*27.79,h,-15.86),(s*27.79,h+1.56,0),(s*27.79,h,15.86)],
                [(2,1,0) if s>0 else (0,1,2)],'#7e8390')
        m.box(0,h+1.341,s*.548,55.62,.052,.694,'#e5eff3')
        m.box(0,10.91,s*11.47,54.96,.45,.648,'#cec5a9')
        for i in range(-9,10):
            m.box(i*2.82,10.68,s*11.47,.246,.113,.245,'#fff6ce')
        for j in range(1,8):
            m.box(0,h+1.426-.203*j,s*2*j,55.62,.068,.078,IRON)
    for i in range(-6,7):
        x=4.28*i
        m.box(x,h-.732,0,.089,.104,31.61,'#7b848b')
        for j in range(16):
            z=1.966*(j-8)
            top=h+1.359-.098*abs(z)
            end=h+1.359-.098*abs(z+1.966)
            m.beam((x,top,z),(x,end,z+1.966),.085,.086,IRON,closed=False)
            m.beam((x,top if j%2 else h-.73,z),(x,h-.73 if j%2 else end,z+1.966),.058,.052,
                   '#a2a4a1',closed=False)
        for z in (-7.5,0,7.5):
            m.box(x,11.236,z,.51,.196,.405,'#7e7c74')
            m.box(x,11.12,z,.435,.049,.335,'#fff5c9')


def bleachers(a):
    """Open undercrofts. Two east stair runs serve all three banks of seats.
    Local u follows a row and v increases from the court toward its back.
    """
    m=a.interior
    a.meta['seats']=[]
    for s in (-1,1):
        z=9.8*s
        for i in range(18):
            rise=(BALCONY-DECK)*(i+1)/18
            x=12.08+(i+.5)*.34
            solid(a,x,DECK+rise/2,z,.34,rise,1.72,IVORY)
            m.box(x-.147,DECK+rise+.004,z,.029,.008,1.71,'#a38762',omit='base')
        for side in (-1,1):
            line=z+side*.83
            m.beam((12.08,DECK+1,line),(18.2,BALCONY+1,line),.047,.053,IRON)
            for i in range(6):
                x=12.59+i*1.02
                level=DECK+(i+.5)*(BALCONY-DECK)/6
                m.box(x,level+.486,line,.059,1.02,.056,IRON)
                a.block(x,(level+1)/2,line,1.02,level+1,.072)

    def bank(side,start,span,rows,parts,aisles):
        # side=0 faces west. The two long banks face into the centre court.
        east=side==0
        def p(u,v,y):
            return (v,y,u) if east else (u,y,v*side)
        def box(u,v,y,w,h,d,color,block=False):
            xyz=(*p(u,v,y),d if east else w,h,w if east else d)
            m.box(*xyz,color,shade=(.76,1.))
            if block:a.block(*xyz)
        depth=27.73-start if east else 15.718-start
        box(0,start+depth/2,BALCONY-.137,span,.274,depth,IVORY,True)
        # A narrow aisle along the front rail joins the end and side banks.
        rail_spans=[(-11.2,-10.66),(-8.94,8.94),(10.66,11.2)] if east else [(-span/2,span/2)]
        for lo,hi in rail_spans:
            u=(lo+hi)/2
            for y in (.495,.977):
                box(u,start+.055,BALCONY+y,hi-lo,.054,.061,IRON)
            n=max(1,round((hi-lo)/1.46))
            for j in range(n+1):
                box(lo+(hi-lo)*j/n,start+.055,BALCONY+.49,.049,1,.046,IRON)
            a.block(*p(u,start+.055,BALCONY+.51),.097 if east else hi-lo,1.02,hi-lo if east else .097)
        for u in (-12.,-4.,4.,12.) if not east else (-7.73,7.73):
            box(u,start+1.24,(DECK+BALCONY)/2,.46,BALCONY-DECK,.44,'#b8896a',True)
        pitch=.8
        front=20.18 if east else 12.49
        for row in range(rows):
            v=front+(row+.5)*pitch
            level=BALCONY+row*.34
            # Every aisle has two half-risers per seating tier.
            if row:
                for lo,hi in aisles:
                    for j in (0,1):
                        rise=.34*row-(1-j)*.17
                        box((lo+hi)/2,v+(j-.5)*pitch*.5,BALCONY+rise*.5,hi-lo,rise,pitch*.5,IVORY,True)
            for lo,hi in parts:
                width=hi-lo
                mid=(lo+hi)/2
                if row:box(mid,v,BALCONY+row*.17,width,row*.34,pitch,'#ded3ba',True)
                box(mid,v+.072,level+.26,width-.086,.277,.24,'#724f45')
                a.block(*p(mid,v,level+.363),.488 if east else width,.726,width if east else .488)
                count=round(width/.591)
                for j in range(count):
                    u=lo+width*(j+.5)/count
                    tint=['#b93a26','#d6532f','#c94a29','#bc3725','#dc6133'][(row//2+j//6)%5]
                    # A continuous moulded seat and backrest. Separate folds
                    # keep the chair profile legible without a box per slat.
                    profile=[(-.216,.363),(-.206,.443),(.136,.407),(.195,.748),(.231,.788)]
                    # Oppositely wound duplicates are dropped during export.
                    # Give the moulded shell a distinct back skin and a rounded lip.
                    points=[p(u+dx,v+dz+shift,level+y-drop)
                            for shift,drop in ((0,0),(.013,.021))
                            for dz,y in profile for dx in (-.25,.25)]
                    front_faces=[(i,i+1,i+3,i+2) for i in (0,2,4,6)]
                    back_faces=[tuple(j+10 for j in f[::-1]) for f in front_faces]
                    faces=front_faces+back_faces+[(8,9,19,18)]
                    if side>0:
                        faces=[f[::-1] for f in faces]
                    shade=[.57,.57,1.05,1.05,.68,.68,.97,.97,1.15,1.15]
                    m.shape(points,faces,tint,shade+[v*.81 for v in shade])
                    if not row and j%4==1:
                        x,y,z=p(u,v,level+.443)
                        a.meta['seats'].append(dict(x=x,y=y,z=z,yaw=pi/2 if east else (0 if side>0 else pi)))
        end=front+rows*pitch
        rear=27.73 if east else 15.718
        box(0,(rear+end)/2,BALCONY+(rows-1)*.17,span,(rows-1)*.34,rear-end,IVORY,True)
        for sign in (-1,1):
            # Enclose the unseen side of each tier with a narrow cheek wall.
            box(sign*(span*.5-.052),(rear+front)/2,BALCONY+rows*.17,
                .104,rows*.34,rear-front,IVORY,True)
    bank(0,18.2,31.42,8,[(-15.61,-6.33),(-4.67,4.67),(6.33,15.61)],
         [(-6.33,-4.67),(4.67,6.33)])
    for s in (-1,1):
        bank(s,11.19,36.4,4,[(-18.1,-9.34),(-7.66,7.66),(9.34,18.1)],
             [(-9.34,-7.66),(7.66,9.34)])


def furnish(a):
    court(a)
    stage(a)
    bleachers(a)
    roof_frame(a)
