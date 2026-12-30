"""Campus on the lake. Curves, shadow lines and terraces inferred from aerial views.
All faces use local +Z as their front. World orientation comes from buildings.json.
"""
from math import cos, pi
from architecture import tone
from windows import row, window
from roofs import hip_roof

STONE = '#ece3cd'
ALUMINIUM = '#c2c8c8'
BRONZE = '#684839'
BLUE = '#458397'


def ribbon(a, x0, x1, z0, z1, y0, y1, col, offset=0., glass=False):
    pts = [(x0, y0, z0+offset), (x1, y0, z1+offset),
           (x1, y1, z1+offset), (x0, y1, z0+offset)]
    a.shape(pts, [(0, 1, 2, 3)], col, [.78, .78, 1., 1.], glass=glass)


def ledge(a, x0, x1, z0, z1, y, depth, thickness, col):
    """A continuous shelf along a curved wall with no visible gaps at the corners."""
    ribbon(a,x0,x1,z0,z1,y-thickness,y,col,depth)
    points=[(x0,y,z0+depth),(x1,y,z1+depth),(x1,y,z1),(x0,y,z0)]
    a.shape(points,[(0,1,2,3)],col)
    a.shape([(x,y-thickness,z) for x,y,z in points],[(3,2,1,0)],tone(col,.59))


def shell(a, front, h, color):
    half, back = a.width/2, -a.depth/2
    count = a.bays
    for k in range(count):
        x0, x1 = k*a.bay-half, (k+1)*a.bay-half
        z0, z1 = front(x0), front(x1)
        ribbon(a,x0,x1,z0,z1,0,h,color)
        a.shape([(x0,h,z0),(x1,h,z1),(x1,h,back),(x0,h,back)],[(0,1,2,3)],a.tiles)
        for j in range(4):
            z = z0+(z1-z0)*(j+.5)/4
            a.block(x0+(j+.5)*a.bay/4,h/2,(z+back)/2,a.bay/4,h,z-back)
    ribbon(a,half,-half,back,back,0,h,color)
    ribbon(a,-half,-half,back,front(-half),0,h,color)
    ribbon(a,half,half,front(half),back,0,h,color)
    if a.lod < 3:
        for level in range(a.n):
            row(a,level,'rear',-half,half,a.bays,back,(a.bay*.73,1.62),a.floor*.5)
            for sign,side in ((-1,'west'),(1,'east')):
                row(a,level,side,back+1,front(half*sign)-1,6,half*sign,
                    (min(1.75,(front(half*sign)-back)*.11),1.78),a.floor*.5)


def arts(a):
    """Pink-brick performance hall with a light curved sign and a lakeside boardwalk."""
    r, f, h = a.width/2, a.depth/2, a.n*a.floor
    def front(x):
        return f - 1.7 - 3.55*(x/r)**2
    shell(a,front,h,a.wall)
    # The main stage volume has a green roof set back from the light fascia.
    hip_roof(a,-r*.18,h+.12,-2.8,a.width*.63,a.depth*.54,a.b['roof']['height'],a.tiles,
             wood=STONE,eave=.47)
    for i in range(a.bays):
        x0, x1 = i*a.bay-r,(i+1)*a.bay-r
        z0,z1 = front(x0),front(x1)
        le = x0 + a.bay*.32
        ri = x1 - a.bay*.32
        zl = z0+(z1-z0)*.32
        zr = z0+(z1-z0)*.68
        ledge(a,x0,x1,z0,z1,h,.47,.37,STONE)
        if a.lod==3:
            continue
        ribbon(a,le,ri,zl,zr,6.1,11.14,BLUE,.055,True)
        ledge(a,le-.08,ri+.08,zl,zr,11.34,.21,.18,STONE)
        ribbon(a,x0,x1,z0,z1,.41,3.87,BLUE if i>7 else '#793d38',.043,i>7)
        ledge(a,x0,x1,z0,z1,4.13,1.4,.25,'#a69a83')
        if a.lod<2:
            a.box(x0,2.06,z0+1.04,.25,4.12,.25,STONE,shade=(.71,1.))
            for j in range(3):
                a.box(x0+j*a.bay/3,2.15,z0+(z1-z0)*j/3+.088,.054,3.52,.086,BRONZE)
            for y in [7.34,9.14]:
                ribbon(a,le,ri,zl,zr,y,y+.055,BRONZE,.07)
        if i<=8:
            # A stepped aluminium veil. A level central panel carries the name.
            top=lambda x: 8.5-x*.16
            a.shape([(x0,1.4,z0+1.64),(x1,1.4,z1+1.64),(x1,top(x1),z1+1.64),
                     (x0,top(x0),z0+1.64)],[(0,1,2,3)],'#d2d3ce',[.77,.77,1.,1.])
            if a.lod<2:
                a.box(x0,(top(x0)+1.4)/2,z0+1.65,.031,top(x0)-1.4,.035,'#928980')
                for y in [2.85,4.32,5.79,7.26]:
                    if top(x1)>y:
                        ribbon(a,x0,x1,z0,z1,y,y+.033,'#a4a398',1.66)
                a.block((x0+x1)*.5,2.,(z0+z1)*.5+1.5,a.bay,4,.39)
    a.sign(-1.6,3.57,f+.067,6.4,1.08,'藝術宮   ART PALACE','#d2d3ce','#216997')
    # Walkable decking, including a flush landing facing the east end of the cross bridge.
    count=(68,34,17,8)[a.lod]
    for i in range(count):
        x0,x1=i*a.width/count-r,(i+1)*a.width/count-r
        end=f+6.01
        col=('#bd825a','#b87551','#ae704c','#c48961')[i%4]
        a.shape([(x0,.142,end),(x1,.142,end),(x1,.142,front(x1)-.01),(x0,.142,front(x0)-.01)],
                [(0,1,2,3)],col)
        ribbon(a,x0,x1,end,end,0,.142,tone(col,.69))
    a.block(0,.071,(6.01+f+front(r))/2,a.width,.142,6.01+f-front(r))
    if a.lod<2:
        for x in (-12.6,4.7,11.6):
            a.box(x,.41,14,.52,.54,2.2,'#986345',shade=(.67,1.))
            a.box(x,.69,14,.58,.1,2.29,'#dca475')
            a.block(x,.43,14,.61,.86,2.3)


def curved_wing(a):
    """Unidentified red waterfront wing. No claim about present building use."""
    r, f, h = a.width/2, a.depth/2, a.floor*a.n
    def front(x):
        return f-3.6+1.84*cos(x*pi/r)
    shell(a,front,h,a.wall)
    for i in range(a.bays):
        x0, x1 = i*a.bay-r,(i+1)*a.bay-r
        z0, z1 = front(x0),front(x1)
        ledge(a,x0,x1,z0,z1,h+.12,.38,.22,STONE)
        if a.lod==3:
            continue
        for k in range(a.n):
            y=k*a.floor
            ribbon(a,x0,x1,z0,z1,y+1.28,y+2.85,BLUE,.049,True)
            ledge(a,x0,x1,z0,z1,y+1.28,.22,.31,STONE)
            ledge(a,x0,x1,z0,z1,y+3.02,.25,.18,STONE)
            if a.lod<2:
                a.box(x0,y+2.02,z0+.073,.072,1.64,.098,'#583f3d')
                ribbon(a,x0,x1,z0,z1,y+2.4,y+2.46,'#5f5146',.089)
                if i%4==0:
                    a.box(x0,y+.73,z0+.16,.84,.57,.4,'#efebdf')
                    a.box(x0-.083,y+.73,z0+.375,.51,.39,.06,'#867d77')
    # Curved rooftop floor set back behind the parapet.
    for k in range(14):
        x0,x1=(k-7)*1.53,(k-6)*1.53
        z0,z1=front(x0)-3.6,front(x1)-3.6
        ribbon(a,x0,x1,z0,z1,h,h+2.72,a.wall)
        if a.lod<3:
            ribbon(a,x0,x1,z0,z1,h+.5,h+2.28,BLUE,.04,True)
            a.box(x0,h+1.45,z0+.09,.14,2.66,.13,STONE)
        ledge(a,x0,x1,z0,z1,h+2.89,.35,.18,STONE)
        a.shape([(x0,h+2.89,z0),(x1,h+2.89,z1),(x1,h+2.89,-6),(x0,h+2.89,-6)],
                [(0,1,2,3)],'#ab9e88')
    ribbon(a,10.71,-10.71,-6,-6,h,h+2.89,a.wall)
    for s in (-1,1):
        a.box(10.71*s,h+1.43,(front(10.71)-9.6)/2,.14,2.87,front(10.71)+2.4,a.wall)
    # Open-sided return stair and covered gallery cantilevered towards the water.
    x0=r-5.9
    for x in (x0,r-.27):
        for z in (f-.24,f-5.25):
            a.box(x,h*.5,z,.39,h,.39,'#a33a31')
    for j in range(a.n+1):
        y=j*a.floor
        a.box(r-3.08,y+.115,f-2.68,6.16,.24,5.36,STONE,shade=(.65,1.))
        if a.lod<2 and j<a.n:
            for side in (-1,1):
                for step in range(10):
                    d = step*.425
                    x=x0+.8+(d if side==1 else 4.25-d)
                    sy=y+(.21+.19*step)+(0 if side==1 else a.floor*.5)
                    a.box(x,sy,f-(1.09 if side==1 else 3.15),.439,.204,1.56,'#c7bca8')
            for i in range(12):
                a.box(x0+i*.51,y+.72,f-.09,.049,1.,.05,'#534b44')
        if j<a.n and a.lod<2:
            a.box(r-3.08,y+1.21,f-.09,6.16,.1,.09,'#514740')
    hip_roof(a,r-3.08,h+.28,f-2.69,6.5,5.62,1.44,'#428575',wood='#b65337',eave=.4)
    a.block(r-3.08,h*.5,f-2.68,6.16,h,5.36)


def gym(a):
    """Wide, shallow metal gable as seen beside the outdoor swimming pools."""
    h, w, d = a.floor*a.n,a.width,a.depth
    opened = a.b['id'] == 'gym' and a.b.get('open') and a.lod == 0
    if opened:
        from gymInterior import shell as gym_shell, furnish
        gym_shell(a)
        furnish(a)
    else:
        a.box(0,h/2,0,w,h,d,a.wall,shade=(.79,1.))
        a.block(0,h/2,0,w,h,d)
        a.box(0,h-.136,0,w+2,.271,d+2,'#95a89f')
    a.box(0,.375,0,w+.16,.75,d+.16,'#c2baae')
    for s in (-1,1):
        a.beam((-w/2-1,h,s*(d/2+1)),(w/2+1,h,s*(d/2+1)),.17,.43,'#697f78')
        a.shape([(-w/2-1,h,s*(d/2+1)),(w/2+1,h,s*(d/2+1)),
                 (w/2+1,h+1.6,0),(-w/2-1,h+1.6,0)],
                [(0,1,2,3) if s>0 else (3,2,1,0)],a.tiles)
        a.shape([(s*(w/2+1),h,-d/2-1),(s*(w/2+1),h+1.6,0),(s*(w/2+1),h,d/2+1)],
                [(0,1,2) if s>0 else (2,1,0)],'#9cafaf')
        if a.lod<2:
            for i in range(-15,16):
                x=i*w/31
                a.beam((x,h+.026,s*(d/2+1)),(x,h+1.626,0),.066,.07,'#cddbd3')
    if a.lod==3:
        return
    for i in range(a.bays):
        x=(i+.5)*a.bay-w/2
        a.box(x,h*.55,-d/2-.04,.68,3.8,.14,'#5a8897',glass=True)
        if i==a.bays//2:
            a.box(x,2.1,d/2+.086,a.bay*.84,4.2,.185,'#774830')
            continue
        window(a,x,h*.54,d/2,a.bay*.73,h*.48,variant=i)
        a.box(x-a.bay*.5,h*.48,d/2+.22,.53,h*.96,.5,'#e9daca')
    a.box(0,4.26,d/2+.75,7.46,.32,2.14,STONE)
    a.box(0,5.28,d/2+.07,5.3,1.43,.17,'#9a3934')
    a.sign(0,5.28,d/2+.16,5.18,1.3,a.b['name'])
