"""Walkable academic courtyards, based on the 2021 and 2025 school diagrams.
The second-floor Class 14 interior uses a separate runtime asset.
"""
from architecture import tone
from academy_entry import portico
from classroom import classroom, plant
from doors import portal_wall
from roofs import hip_roof
from senior import SHAFT_LEFT, senior_hall, senior_lobbies, stair_bay, gallery_edge
from stairs import stairs
from study_details import classroom_detail, tall_glazing, exhibit
from windows import window, row

CREAM = '#f7edd8'
PEARL = '#f6f5ec'
TERRACOTTA = '#b74539'
TILE = '#d8d7c6'
DARK = '#69504a'


def solid(a,x,y,z,w,h,d,color,shade=(.75,1.)):
    a.box(x,y,z,w,h,d,color,shade=shade)
    a.block(x,y,z,w,h,d)


def glazing(a,x,y,z,w,h,side='front',columns=3):
    """Thin shared ribbon panes with restrained metal frames instead of deep boxes."""
    nx,nz={'front':(0,1),'rear':(0,-1),'west':(-1,0),'east':(1,0)}[side]
    def part(dx,dy,dist,width,height,color,glass=False):
        pos=x+nz*dx+nx*dist,y+dy,z-nx*dx+nz*dist
        if glass or a.lod:
            ps=[(pos[0]+nz*i*width/2,pos[1]+j*height/2,pos[2]-nx*i*width/2)
                for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))]
            a.shape(ps,[(0,1,2,3)],color,[.6,.6,1.,1.],glass)
        else:
            a.box(*pos,width if nz else .062,height,.062 if nz else width,color)
    part(0,0,.035,w,h,'#6698ad',True)
    if a.lod>=2:return
    for sign in (-1,1):
        part(0,h*.5*sign,.063,w+.12,.088,CREAM)
    part(0,h*.24,.068,w,.049,'#504848')
    for i in range(columns+1):
        part((i/columns-.5)*w,0,.069,.056,h,'#5a5351')


def parapet(a,x,z,w,d,top):
    a.box(x,top+.026,z,w+.18,.13,d+.18,a.tiles)
    if a.lod>=3:return
    for s in (-1,1):
        a.box(x,top+.32,z+s*(d*.5-.098),w,.52,.2,a.wall)
        a.box(x,top+.6,z+s*(d*.5-.098),w+.04,.08,.259,CREAM)
        a.box(x+s*(w*.5-.098),top+.32,z,.2,.53,d-.4,a.wall)


def roofline(a,front,rear,side,second,science):
    top=a.n*a.floor
    half=a.width/2
    back,f=-a.depth/2,a.depth/2
    runs=[(0,(front+f)/2,a.width,f-front),(0,(back+rear)/2,a.width,rear-back)]
    for sign in (-1,1):
        if not (science and sign<0):
            runs.append((sign*(half-side/2),(front+rear)/2,side,front-rear))
    for i,(x,z,w,d) in enumerate(runs):
        if second:
            # Secondary wings use medium rafter detail even at street level.
            level=a.lod
            if i>0 and level==0:a.lod=1
            hip_roof(a,x,top-(.28 if i>=2 else 0),z,w,d,
                     a.b['roof']['height']*(1. if i<2 else .68),a.tiles,eave=.66)
            a.lod=level
        else:parapet(a,x,z,w,d,top+.012*i)
    if not second:
        for s in (-1,1):
            z=back+4 if s<0 else f-2.8
            a.box(s*(half-5),top+.64,z,5.4,1.31,4.71,a.wall)
            a.box(s*(half-5),top+1.37,z,5.65,.18,5.,'#a6b4ac')


def facade(a,front,gate,second):
    f=a.depth/2
    top=a.floor*a.n
    senior = a.b['id'] in ('senior3', 'humanities') and a.lod < 2
    if senior:
        senior_hall(a, front, gate)
    for s in (-1,1):
        size=(a.width-gate)*.5
        x=s*(gate+size)*.5
        if not senior:
            solid(a,x,top/2,(front+f)/2,size,top,f-front,a.wall)
        if a.lod<2:
            if second:
                a.box(s*(a.width+20.4)/4,.56,f,(a.width-20.4)/2,1.12,.22,'#c4c1b9')
            else:
                a.box(x,.423,f,size+.04,.82,.22,'#c4c1b9')
    solid(a,0,(top+a.floor)/2,(front+f)/2,a.width if senior else gate,top-a.floor,f-front,a.wall)
    if a.lod==3:return
    if second:
        portico(a, front, gate)
    else:
        # Two masonry jambs leave the entry and line to the classroom clear.
        for s in (-1,1):
            for i in range(2):
                x=s*(gate/2+.54+i*2.04)
                solid(a,x,top*.5,f+.232,.61,top,.65,'#f6e0c7')
                a.box(x,.406,f+.232,.737,.805,.766,'#b1ab9f')
                if a.lod==0:
                    for j in range(1,8):a.box(x,top*j/8,f+.57,.59,.035,.018,'#b5ab9e')
    for i in range(a.n):
        y=a.floor*i
        for j in range(a.bays):
            x=-a.width/2+a.bay*(j+.5)
            if abs(x)<gate/2+1.5:continue
            if not second or abs(x)>10.2:glazing(a,x,y+2.06,f,a.bay*.61,1.97)
            if senior and abs(abs(x) - (a.width/2-a.b['academy']['sideWidth']-1.68)) < 2.05:continue
            if i or abs(x)>11:glazing(a,x,y+2.08,front,a.bay*.56,1.82,'rear')
        if i and not second:
            a.box(0,y,f+.059,a.width,.15,.18,CREAM)
    if second:return
    a.box(0,a.floor+1.2,f+.21,gate+1,.96,.37,'#a23025')
    a.sign(0,a.floor+1.21,f+.407,gate+.57,.739,a.b['name'])
    if a.lod<2:
        a.box(0,a.floor+.167,f+.385,gate+2.51,.227,1.24,'#e7dcc3')
        for i in (-1,1):
            glazing(a,i*gate*.31,a.floor*1.72,f,1.46,1.54)
        # The public hall has cross beams with suspended linear lights.
        if senior:return
        for i in range(3):
            z=front+(i+.5)*(f-front)/3
            a.box(0,a.floor-.176,z,gate,.321,.203,PEARL)
            a.box(0,a.floor-.37,z,1.58,.083,.11,'#fffadd')


def gallery(a,front,rear,side,science):
    half=a.width/2
    top=a.n*a.floor
    # Recessed window bands and the shaded side corridors.
    for s in (-1,1):
        inside=s*(half-side)
        if not (s<0 and science):
            if a.b['id']=='senior2' and s<0:
                # The lecture theatre spans 12 m, with its entrance in the east wall.
                ax,_,az=a.b['academy']['auditorium']
                for dz in (-6.,6.):solid(a,ax,2.1,az+dz,12.,4.2,.16,CREAM)
                solid(a,ax-6.,2.1,az,.17,4.2,12.,CREAM)
                solid(a,ax+6.,2.1,az-2.22,.17,4.2,7.56,CREAM)
                solid(a,ax+6.,2.1,az+5.22,.17,4.2,1.56,CREAM)
                solid(a,ax+6.,3.75,az+3,.17,.89,2.76,a.wall)
                solid(a,ax,4.18,az,12,.2,12,CREAM)
                solid(a,ax-7.5,top/2,az,3.,top,12.,a.wall)
                solid(a,ax,top*.75,az,12.,top*.5,12.,a.wall)
                hip_roof(a,ax+2.,top+.08,az,8.6,12.3,2.03,a.tiles,eave=.48)
                for dz in (-4,-1,2,5):glazing(a,ax+6.,6.26,az+dz,2.22,1.71,'east')
                for lo,hi in [(rear,az-6.05),(az+6.05,front)]:
                    if hi>lo:solid(a,-half+side/2,top/2,(lo+hi)/2,side,top,hi-lo,a.wall)
            else:
                solid(a,s*(half-side/2),top/2,(rear+front)/2,side,top,front-rear,a.wall)
        if a.lod>=3:continue
        for j in range(a.n):
            y=j*a.floor
            for left,right in ((-a.depth/2,rear),(rear,front),(front,a.depth/2)):
                if s<0 and science and left==rear:continue
                count=max(1,round((right-left)/3.9))
                for k in range(count):
                    z=left+(k+.5)*(right-left)/count
                    glazing(a,s*half,y+2.06,z,(right-left)/count*.62,1.86,'east' if s>0 else 'west')
                    if left==rear and not (s<0 and a.b['id']=='senior2'):
                        glazing(a,inside,y+2.03,z,(right-left)/count*.56,1.82,'west' if s>0 else 'east')
        if a.lod>=2:continue
        for j in range(1,a.n):
            y=j*a.floor
            x=inside-s*1.24
            a.box(x,y-.083,(front+rear)/2,2.54,.2,front-rear,PEARL)
            # Keep the gallery corners open over the front and rear slabs.
            rail_length = front-rear-(4.96 if a.b['id'] in ('senior3','humanities') else 0)
            # The elevated science garden replaces a section of the east parapet.
            if not (science and s>0 and j==1):
                a.box(x-s*1.19,y+.5,(front+rear)/2,.16,.993,rail_length,a.wall)
                a.box(x-s*1.19,y+1.025,(front+rear)/2,.223,.075,rail_length,PEARL)
            if j==1 or a.b['id'] in ('senior3','humanities'):
                a.block(x,y-.083,(front+rear)/2,2.54,.2,front-rear)
                if not (science and s>0 and j==1):a.block(x-s*1.19,y+.515,(front+rear)/2,.19,1.07,rail_length)
        for z in (rear+.29,front-.29):
            solid(a,inside-s*2.4,top*.5,z,.32,top,.32,a.wall)


def balconies(a,rear,front,gate,science):
    # Accessible first upper gallery. Install guards along every drop, leaving the garden approach.
    half=a.width*.5
    c=a.b['academy']
    for i in range(1,a.n):
        y=i*a.floor
        for inner,direction in ((rear,1),(front,-1)):
            z=inner+direction*1.29
            w=a.width-2*c['sideWidth']
            a.box(0,y-.083,z,w,.256,2.58,PEARL)
            if i==1 or a.b['id'] in ('senior3','humanities'):a.block(0,y-.083,z,w,.256,2.58)
            railZ=z+direction*1.19
            spans=[(-w/2+2.42,w/2-2.42)]
            if science and i==1:
                spans=[(-w/2+2.42,8)] if direction>0 else [(-w/2+2.42,w/2-2.42)]
            for l,r in spans:
                a.box((l+r)/2,y+.47,railZ,r-l,.94,.18,a.wall)
                a.box((l+r)/2,y+.988,railZ,r-l+.03,.09,.231,PEARL)
                a.block((l+r)/2,y+.52,railZ,r-l,1.04,.217)
                if a.b['id'] in ('senior3','humanities'):
                    gallery_edge(a, l, r, y, railZ, direction)
        if science:
            # The exterior edge of the open U is a covered passage.
            x=-half+c['sideWidth']
            a.box(x,y+.46,(rear+front)*.5,.17,.93,front-rear,CREAM)
            a.block(x,y+.52,(rear+front)*.5,.2,1.04,front-rear)
    if science:
        px,py,pz=c['platform']
        height=a.floor
        low,high=rear+2.56,front-2.56
        # A flat, step-free landing from the inner balcony into the garden.
        solid(a,px,height-.082,(low+high)*.5,12.,.25,high-low,CREAM)
        solid(a,px-6,py+.52,(low+high)*.5,.14,1.03,high-low,CREAM)
        solid(a,px,py+.52,high-.06,12.,1.04,.18,a.wall)
    if a.lod==0:
        for x in (-16,-10.85,10.85,16):
            if abs(x)>half-c['sideWidth']-2.3:continue
            for z in (front-2.34,rear+2.34):
                solid(a,x,a.floor*(a.n-1)*.5,z,.302,a.floor*(a.n-1),.302,a.wall)
                a.box(x,.293,z,.43,.586,.43,'#c2b2a2')


def class14_gallery(a, rear, site):
    """Cues along the turning stair corridor, visible at walking eye level."""
    y = a.floor + .045
    # A hanging blade marked 14, readable before turning towards the doors.
    m = a.interior
    x, z = site['offset'][0] + site['doorZ'][0]-.94, rear+.53
    m.box(x, y+3.03, rear+.44, .065, .068, .88, '#6c5e4a')
    for side in (-1,1):
        m.box(x, y+2.90, z+side*.201, .026, .213, .025, '#846c51')
    m.box(x, y+2.56, z, .087, .581, .697, '#efc779')
    for side in (-1,1):
        m.box(x+side*.047, y+2.56, z, .017, .529, .645, '#225364')
        # Mirror the digits on opposite sides of the sign.
        def stroke(u,v,p,q):
            m.beam((x+side*.059, y+2.56+v, z-u*side),
                   (x+side*.059, y+2.56+q, z-p*side), .044, .035, '#ffe8af')
        stroke(-.143,-.16,-.143,.15)
        stroke(-.215,.078,-.132,.155)
        stroke(-.205,-.16,-.084,-.16)
        stroke(.155,-.16,.155,.151)
        stroke(-.018,-.05,.123,.153)
        stroke(-.024,-.048,.218,-.048)
    # Subtle floor tile joints help convey distance on the long landing.
    for i in range(21):
        m.box(-12.15+i*.956, y+.001, rear+1.17, .016, .002, 2.33, '#bcb8ae')
    for j in range(3):
        m.box(-2.59, y+.001, rear+.026+1.153*j, 19.12, .002, .016, '#bcb8ae')
    # Glazed notice boards, dado rail and paired fluorescent fixtures.
    for side in (-1, 1):
        x = -12.15 + side*1.745
        m.box(x, y+.29, -12.44, .045, .58, 9., '#ccc5b6')
        m.box(x, y+.59, -12.44, .074, .047, 9., '#9a795c')
        for index, z in enumerate((-14.64,-10.68)):
            m.box(x, y+1.63, z, .08, 1.21, 2.64, '#907352')
            m.box(x-side*.047, y+1.63, z, .025, 1.124, 2.549, '#437876')
            for j in range(5):
                center = z-1.01+j*.507
                m.box(x-side*.066, y+1.596, center, .012, .78, .41, '#fff8eb')
                m.box(x-side*.075, y+1.714, center, .01, .308, .33,
                      ('#d6b177', '#d78d72', '#86b5c7')[(j+index)%3])
                for k in range(3):
                    m.box(x-side*.076, y+1.465-k*.066, center, .012, .017, .28, '#839da2')
    m.box(-12.15, y+3.762, -12.48, 3.515, .064, 9.05, PEARL)
    for z in (-15.37,-12.54,-9.51):
        m.box(-12.16, y+3.68, z, 1.25, .11, .24, '#a6afa9')
        for s in (-1,1):m.box(-12.16, y+3.611, z+s*.065, 1.19, .043, .051, '#fffbe8')


def memory_class(a, back, rear):
    """Cut a real upper classroom bay. Room-local -X opens south into the gallery."""
    cfg = a.b['class14']
    site = cfg['campus']
    cx, y, cz = site['offset']
    width, length, height = cfg['width'], cfg['length'], cfg['height']
    f, half = a.floor, a.width/2
    depth = width+.36
    left, right = cx-length/2-.18, cx+length/2+.18
    outside = cz-depth/2
    # 8 mm between the structural slab and the runtime painted tile layer.
    if (site['rotation'] != 90 or abs(cz+depth/2-rear)>.001 or
            abs(y-f-.053)>.001 or left < -6.01 or right > 10.74 or outside < back+.5):
        raise ValueError("Class 14 must meet the second-floor north gallery and clear the stairs")

    # Preserve the adjacent classroom, the stair shaft and the exterior wall
    # below this bay. The upper transoms overlook a recessed flower balcony.
    for l, r in [(-6.01, left), (right, 10.74)]:
        if r-l > .01:
            solid(a, (l+r)/2, 1.5*f, (rear+back+.18)/2, r-l, f, rear-back-.18, a.wall)
    glazing(a, (right+10.74)/2, f+2.08, rear, 2.83, 1.94)
    solid(a, 0, f/2, back+.093, a.width, f, .18, a.wall)
    for l,r in [(-half,left), (right,half)]:
        solid(a, (l+r)/2, f*1.5, back+.093, r-l, f, .18, a.wall)
    solid(a, cx, f+.495, back+.095, right-left, .99, .19, a.wall)
    a.box(cx, f+1.01, back+.085, right-left, .066, .287, CREAM)
    a.box(cx, f+3.89, back+.1, right-left, .62, .214, a.wall)
    for dx in (-4.05,0,4.05):
        a.box(cx+dx, 1.5*f, back+.116, .17, f, .256, CREAM)
    for dx in (-2.22,2.22):
        a.box(cx+dx, f+.76, back+.414, 3.58, .47, .426, '#cc704d')
        for i in range(18):
            x, z = cx+dx-1.65+.194*i, back+.42
            h = f+1.19+.055*(i%3)
            a.beam((x, f+.979, z), (x+.03, h, z), .022, .022, '#629755')
            for s in (-1,1):
                a.beam((x, f+1.028, z), (x+s*.142, h-.037, z+s*.083),
                       .089, .05, ('#80be63', '#569055', '#628d3b')[i%3])
            a.box(x+.025, h, z, .109, .078, .087,
                  ('#fff0be', '#ffb38c', '#f48079')[i%3])

    # Wall and leaf colliders live in the host even before the room has loaded.
    for sign in (-1,1):
        a.block(cx+sign*(length/2+.09), y+height/2, cz, .18, height, depth)
    a.block(cx, y+height/2, outside+.09, length, height, .18)
    edge = cx-length/2
    span = site['doorWidth']-.104
    for dz in sorted(site['doorZ']):
        x = cx+dz
        start = x-span/2
        a.block((edge+start)/2, y+height/2, rear-.09, start-edge, height, .18)
        a.block(x, y+(height+2.31)/2, rear-.09, span, height-2.31, .18)
        a.block(x+(span/2-.015)*(1 if dz>0 else -1), y+1.16, rear-.18-span/2,
                .096, 2.29, span)
        edge = x+span/2
        # Framed teal sign above each door with warm highlights.
        a.box(x, y+3.293, rear+.055, 1.986, .494, .113, '#705341')
        a.box(x, y+3.293, rear+.119, 1.922, .443, .024, '#f0cf83')
        a.sign(x, y+3.293, rear+.137, 1.854, .397, '高二（14）班', '#215264', '#fff4ca')
    a.block((edge+cx+length/2)/2, y+height/2, rear-.09, cx+length/2-edge, height, .18)

    # Bridge the shallow soffit between the room ceiling and roof deck.
    for z in (rear-.09, outside+.09):
        a.box(cx, (y+height+2*f)/2, z, right-left, 2*f-y-height, .195, PEARL)
    class14_gallery(a, rear, site)
    # Wayfinding on the stair landing; the second turn points back to the courtyard.
    a.sign(-8.2, f+2.02, back+.199, 2.96, .594, '← 高二 14 班', '#245367', '#fff4cf')
    for x, z, dx, dz in ((-11.93, -16, 0, 1), (-11.93,-6.56,1,0), (-7.8,-6.56,1,0)):
        a.beam((x-dx*.44, f+.05, z-dz*.44), (x+dx*.4, f+.05, z+dz*.4), .111, .009, '#488687')
        for s in (-1,1):
            a.beam((x+dx*.445, f+.052, z+dz*.445),
                   (x+dx*.083+s*dz*.299, f+.052, z+dz*.083+s*dx*.299), .101, .01, '#488687')


def rear_wing(a,rear,half_room,open_room):
    back,half=-a.depth/2,a.width/2
    f=a.floor
    shared_room=open_room and 'class14' in a.b
    upper_stairs = open_room and a.b['id'] in ('senior3', 'humanities')
    # Stair on the left of the centre classroom; turn left at the top.
    sx=-8.2
    if open_room:
        top,base,width=stairs(a,sx,rear)
        for left,right,b,z in [(-half,sx-width/2,back,rear),(sx+width/2,half,back,rear),
                              (sx-width/2,sx+width/2,back,top),(sx-width/2,sx+width/2,base,rear)]:
            solid(a,(left+right)/2,f-.082,(b+z)*.5,right-left,.254,z-b,PEARL)
        for x in (sx-2.1,sx+2.1):
            solid(a,x,f/2,(rear+back)/2,.18,f,rear-back,CREAM)
        solid(a,-14,1.5*f,(rear+back)/2,.2,f,rear-back,CREAM)
        solid(a,sx+2.1,1.5*f,(rear+back)/2,.2,f,rear-back,CREAM)
        solid(a,sx-2.1,1.5*f,(rear+top)/2,.18,f,rear-top,CREAM)
        solid(a,-half_room,2.1,(rear+back)*.5,.16,4.2,rear-back,PEARL)
        portal_wall(a,0,rear,4.,CREAM,True)
        for s in (-1,1):
            w=half_room-2
            solid(a,s*(w*.5+2),f*.5,rear,w,f,.2,CREAM)
            if s>0:
                window(a,s*(w*.5+2),2.08,rear+.1,2.81,1.9)
                window(a,s*(w*.5+2),2.08,rear-.1,2.81,1.9,side='rear')
        tall_glazing(a,half_room,back,rear)
        classroom(a,0,rear-.1,back+.194,half_room-.085)
        classroom_detail(a,rear,back,half_room)
        # A small light court behind the side windows, visible from the desks.
        for x,z in ((8.3,back+3.2),(8.55,back+8.3)):
            plant(a,x,z,2.25,71+int(x*10+z))
        solid(a,8.35,f/2,back+.11,5.1,f,.21,a.wall)
        solid(a,8.3,1.42,rear,4.95,2.84,.19,a.wall)
        solid(a,8.3,3.55,rear,4.95,1.43,.19,a.wall)
    for j in range(a.n):
        y=j*f
        for s in (-1,1):
            l,r=((-half,-10.32 if not j else -14.1) if s<0 else (10.74,half))
            if upper_stairs and j==1 and s<0:r=SHAFT_LEFT
            if open_room and j<=1:solid(a,(l+r)*.5,y+f*.5,(rear+back)*.5,r-l,f,rear-back,a.wall)
        if a.lod<2:
            for k in range(a.bays):
                x=-half+(k+.5)*a.bay
                if upper_stairs and j>=1 and SHAFT_LEFT-1.5<x<-12.6:continue
                if upper_stairs and abs(abs(x) - (half-a.b['academy']['sideWidth']-1.68)) < 2.23:continue
                if not open_room or j>=2 or (abs(x)>11.8 and not (j==1 and x<0 and x>-15)):
                    glazing(a,x,y+2.08,rear,a.bay*.68,1.88)
            if open_room and j==1 and not shared_room:
                solid(a,2.24,1.5*f,rear,16.96,f,.19,a.wall)
                for x in (-4,0,4,8):glazing(a,x,y+2.08,rear+.1,2.83,1.94)
        if open_room and j==1 and not upper_stairs:
            solid(a,0,2*f-.11,(rear+back)/2,a.width,.212,rear-back,PEARL)
    if open_room:
        if shared_room:memory_class(a,back,rear)
        else:solid(a,0,f,back+.093,a.width,2*f,.18,a.wall)
        if upper_stairs:
            stair_bay(a, back, rear)
        elif a.n>2:a.box(0,(a.n+2)*f*.5,(back+rear)*.5,a.width,(a.n-2)*f,rear-back,a.wall)
    else:a.box(0,a.n*f/2,(back+rear)/2,a.width,a.n*f,rear-back,a.wall)
    if a.lod<3:
        for y in range(a.n):
            omit = (a.bays//2-1, a.bays//2, a.bays//2+1) if shared_room and y==1 else ()
            row(a,y,'rear',-half,half,a.bays,back,(2.68,1.81),f*.49,omit)


def academy(a):
    c=a.b['academy']
    science=c['subject']=='science'
    second=c['subject']=='senior2'
    front=a.depth/2-c['frontDepth']
    rear=-a.depth/2+c['rearDepth']
    gate=c['gateway']
    solid(a,0,-.079,0,a.width,.248,a.depth,TILE)
    facade(a,front,gate,second)
    gallery(a,front,rear,c['sideWidth'],science)
    if a.lod<2:balconies(a,rear,front,gate,science)
    rear_wing(a,rear,c['roomHalf'],a.lod==0)
    if science:
        from senior import north_eaves
        north_eaves(a)
    roofline(a,front,rear,c['sideWidth'],second,science)
    if a.lod<2:
        a.sign(0,3.27,rear+.26,3.58,.58,{'senior2':'高二 · 多媒体教室','science':'高三 · 物理','arts':'高三 · 语文'}[c['subject']])
        a.box(-8.2,3.57,rear,3.61,.94,.165,CREAM)
        a.sign(-8.2,3.49,rear+.112,2.94 if second else 2.6,.52,
               '二楼 · 14 班  ↑' if second else '二楼  ↑','#284c50','#f9f3da')
        for s in (-1,1):
            # Two planted islands leave a straight axis and two paths along the galleries.
            x=s*8.65; z=2.37
            for y,w,d,clr in [(.11,6.71,4.95,'#ddd4bd'),(.197,6.4,4.76,'#79b154')]:
                a.box(x,y,z,w,.11,d,clr)
            a.block(x,.125,z,6.72,.25,4.95)
        if a.b['id'] in ('senior3', 'humanities'):
            senior_lobbies(a, front, rear)
        else:
            exhibit(a,front)
