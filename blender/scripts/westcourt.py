"""Paired teaching courts at the west entrance. Walkable ground-level passages."""
from roofs import hip_roof
from academy import glazing

CREAM = '#f6edda'
FRAME = '#53403a'
SLATE = '#858b8f'
TILE = '#e9e4d5'


def wall(a, x, y, z, w, h, d, color):
    a.box(x, y, z, w, h, d, color, shade=(.71,1.))
    a.block(x,y,z,w,h,d)


def window_bay(a,x,y,z,w,side):
    if a.lod < 2:
        glazing(a,x,y,z,w,1.86,side,3)
    elif a.lod == 2:
        dx = 1 if side=='east' else -1 if side=='west' else 0
        dz = 1 if side=='front' else -1 if side=='rear' else 0
        a.box(x+.03*dx,y,z+.03*dz,.04 if dx else w,1.85,w if dx else .04,'#587f91',
              glass=True,omit='base top '+('front back' if dx else 'left right'))


def pergola(a, x, z, sign):
    # Covered wicket opening from the lane, with upturned jade tiles.
    for s in [-1,1]:
        wall(a,x,1.9,z+s*2.52,3.56,3.8,.54,a.wall)
        a.box(x+sign*1.81,1.89,z+s*2.52,.17,3.82,.79,CREAM)
    a.box(x,3.77,z,4,.42,5.85,CREAM)
    a.box(x+sign*1.95,3.60,z,.16,.14,5.48,FRAME)
    if a.lod < 3:
        # A short ridged entrance roof, oriented along the alley.
        for k in range(2):
            x0=x+sign*(k*1.12)
            x1=x+sign*((k+1)*1.12)
            y0=5.51-k*1.04
            y1=5.51-(k+1)*1.04
            if k==1:y1=4.12
            for side in [-1,1]:
                a.beam((x0,y0,z+3.01*side),(x1,y1,z+3.21*side),.24,.24,a.tiles)
            a.beam((x0,y0,z),(x1,y1,z),6.19,.16,a.tiles)
        a.box(x+sign*2.2,4,z,.21,.14,6.5,'#ddad68')
        a.box(x-sign*.9,4.32,z,2.04,.72,5.65,a.tiles)
        if a.lod==0:
            for i in range(-14,15):
                a.beam((x,5.58,z+i*.21),(x+sign*1.12,4.55,z+i*.21),.07,.08,'#448b6b')
                a.beam((x+sign*1.12,4.55,z+i*.21),(x+sign*2.24,4.2,z+i*.21),.07,.08,'#448b6b')



def east_gate(a, x, z):
    # Recess the tiled entrance between the brick wings, leaving the
    # double-height court and the upper storeys visible from the lane.
    for side in (-1, 1):
        wall(a, x, 2.01, z+side*4.625, 2.7, 4.02, 4.75, a.wall)
        wall(a, x+4.17,.33,z+side*4.625,.72,.66,4.75,CREAM)
        a.box(x+4.17,.7,z+side*4.625,.65,.36,4.73,'#58933f')
        wall(a, x+2.36, .21, z+side*4.6, 2.0, .42, 4.35, '#ac9b80')
        a.box(x+2.36, .46, z+side*4.6, 1.92, .15, 4.19, '#57833f')
        if a.lod == 0:
            for j in range(7):
                a.box(x+2.55-.22*(j%2), .56, z+side*(2.96+j*.54), 1.12, .42+.12*(j%4), .49,
                      ('#4a8541','#73a548','#9baa39')[j%3], shade=(.55,1.))
            a.box(x+1.37, 2.07, z+side*3.79, .075, 2.82, 1.43, '#963e2f')
            for i in (-1,1):
                a.box(x+1.413, 2.07, z+side*3.79+i*.714, .14, 3.03, .15, a.wall)
    for i in range(3):
        # From the street ascend to the threshold, then descend into the court.
        for side in (-1,1):
            y=.17*(i+1)
            wall(a, x+side*(2.42-i*.43), y/2, z, .43, y, 4.63, TILE if i%2 else '#ccc9bc')
    wall(a, x, .255, z, 2.7, .51, 4.64, TILE)
    wall(a, x, 3.775, z, 2.7, 1.05, 4.51, CREAM)
    for side in (-1,1):
        a.box(x+1.375, 1.97, z+side*2.44, .14, 3.94, .39, CREAM)
    a.box(x, 4.18, z, 3.12, .42, 10.05, '#983a2a')
    if a.lod == 3:
        a.box(x, 4.65, z, 4.52, .58, 11.3, a.tiles)
        return
    # Tile courses run out on both sides of the ridge. The eaves
    # broaden and rise towards all four corners.
    a.box(x, 6.53, z, .22, .28, 8.57, a.tiles)
    for side in (-1,1):
        for k in range(3):
            dx1, dx2 = (.0,.93,1.88,2.87)[k:k+2]
            y1, y2 = (6.49,5.31,4.77,4.59)[k:k+2]
            half1, half2 = (4.21,4.61,5.08,6.22)[k:k+2]
            for edge in (-1,1):
                a.beam((x+side*dx1,y1+.08,z+edge*half1),
                       (x+side*dx2,y2+.11+.19*(k==2),z+edge*half2),.22,.26,a.tiles)
            steps=(12,6,2)[a.lod]
            strip=[]
            for i in range(-steps,steps+1):
                u=i/steps
                rise=max(0.,abs(u)-.7)**2
                p=(x+side*dx1,y1+rise*k,z+half1*u)
                q=(x+side*dx2,y2+rise*(k+1),z+half2*u)
                strip.extend([p,q])
                if not a.lod and side==1:
                    a.beam(p,q,.074,.083,'#549374',False)
            faces=[(j,j+2,j+3,j+1) if side>0 else (j,j+1,j+3,j+2) for j in range(0,steps*4,2)]
            a.shape(strip,faces,a.tiles)
            a.shape([(u,v-.112,w) for u,v,w in strip],[f[::-1] for f in faces],CREAM)
        a.box(x+side*2.76,4.44,z,.26,.18,10.35,CREAM)


def stair_tower(a, x, z, h):
    # The seven narrow bays follow the changing height of the landings.
    wall(a, x+.7, h/2, z, 1.45, h+.98, 5.21, a.wall)
    a.box(x+.74,h+.58,z,1.58,.19,5.42,'#973d34')
    for j in range(-3,4):
        u=z+j*.672
        a.box(x+1.45,h*.49,u,.09,h-.88,.485,'#9c422e')
        for level in range(a.n):
            y=(level+.5)*a.floor-.48*j/3
            a.box(x+1.51,y,u,.05,2.19,.44,'#41535e',glass=True)
            if not a.lod:
                a.box(x+1.55,y+.76,u,.04,.061,.48,FRAME)
    if a.lod: return
    # Paired stair flights up to the covered landings flank a stepped planter.
    for side in (-1,1):
        u=z+side*3.88
        for j in range(19):
            y=(j+1)*a.floor/19
            wall(a,x+7.13-j*.308,y/2,u,.309,y,2.44,SLATE)
            a.box(x+7.281-j*.308,y,u,.046,.042,2.44,'#c4c4bd')
            if j%3==0:
                a.box(x+7.13-j*.308,y+.435,u,.045,.87,.045,'#555158')
        a.beam((x+7.13,1.07,u),(x+1.586,a.floor+.87,u),.068,.063,'#555158')
        wall(a,x+.733,a.floor/2,u,1.452,a.floor,2.47,SLATE)
        a.beam((x+7.13,.48,u+side*1.18),(x+1.586,a.floor+.28,u+side*1.18),.18,.76,a.wall)
        a.block(x+4.43,2.04,u+side*1.18,5.73,4.08,.19)
    for j in range(8):
        y=(j+1)*.24
        wall(a,x+7.09-j*.7,y/2,z,.702,y,5.34,'#aa9e92')
        if j in (2,5,7):
            u=z+(1 if j==5 else -1)*1.12
            wall(a,x+7.09-j*.7,y+.235,u,.83,.47,2.63,'#c8c3ae')
            for k in range(5):
                a.box(x+7.09-j*.7,y+.56,u+(k-2)*.49,.68,.47+.1*(k%3),.53,
                      ('#578135','#83a942','#788338')[k%3],shade=(.5,1.))


def westcourt(a):
    w,d=a.width,a.depth
    h=a.n*a.floor
    cfg=a.b['west']
    s=cfg['facing']
    modern=s==1
    span=cfg['wingDepth']
    pitch=d/2-span/2
    # The two blocks share three parallel pitched roofs. The older one has
    # white gallery bands; the new one has deep brick fins and a grey plinth.
    rim=a.wall if modern else CREAM
    wall(a,0,-.07,0,w,.23,d,TILE)
    for axis in [-1,0,1]:
        z=axis*pitch
        # Under the middle wing the two courtyards connect at ground level.
        if axis==0:
            for side in (-1,1):
                length=w/2-2.44
                wall(a,side*(2.44+length/2),a.floor/2,z,length,a.floor,span,a.wall)
            wall(a,0,(h+a.floor)/2,z,w,h-a.floor,span,a.wall)
            a.box(0,a.floor-.12,z,4.89,.23,span+.1,CREAM)
        else:
            wall(a,0,h/2,z,w,h,span,a.wall)
        hip_roof(a,0,h,z,w,span,a.b['roof']['height'],a.tiles,eave=.68)
        if a.lod==3:continue
        for level in range(a.n):
            y=a.floor*level
            for sign in [-1,1]:
                edge=z+sign*span/2
                inside=axis*sign!=1
                for j in range(-3,4):
                    x=j*(w/8)
                    if not axis and not level and abs(x)<3.8:continue
                    if inside and abs(x)>w/2-5.3:continue
                    window_bay(a,x,y+2,edge,2.23,'front' if sign==1 else 'rear')
                if inside and a.lod<2:
                    a.box(0,y+a.floor-.16,edge+sign*.88,w-1.5,.28,1.93,CREAM)
                    if level>0:
                        wall(a,0,y+.48,edge+sign*1.73,w-7.15,.93,.18,rim)
                        a.box(0,y+1.,edge+sign*1.73,w-7.12,.072,.238,SLATE)
                    for j in (-1,1):
                        wall(a,j*w*.25,y+a.floor/2,edge+sign*1.7,.41,a.floor,.41,a.wall)
                    a.box(0,y+a.floor-.38,edge+sign*.92,1.5,.09,.14,'#ffffeb')
                elif not inside:
                    a.box(0,y+a.floor-.15,edge,w+.08,.14,.19,rim)
                if not a.lod and level==0 and axis==0:
                    # Lit panels along the through-passage.
                    x=sign*2.44
                    for j in (-1,1):
                        window_bay(a,x,1.9,j*1.64,2.29,'west' if sign==1 else 'east')
                        a.box(sign*2.38,.32,j*1.97,.14,.61,3.94,SLATE)
                for j in [-1,1]:
                    window_bay(a,sign*w/2,y+2,z+j*1.66,1.71,'east' if sign==1 else 'west')
                if not a.lod:
                    a.box(sign*w/2,y+a.floor-.12,z,.21,.14,span,CREAM)
        if axis==1:
            a.sign(0,3.53,z+span/2+.12,4.35,.75,a.b['name'],'#673522','#ffe19c')
    for axis in [-1,1]:
        z=axis*cfg['axis']
        x=-s*(w/2-2.09)
        wall(a,x,h/2,z,4.18,h,pitch-span,a.wall)
        a.box(x,h+.2,z,4.65,.39,pitch-span+.3,CREAM)
        if modern and a.lod<2:
            stair_tower(a,x+2.09,z,h)
        if not a.lod and not modern:
            # Three low treads to the foot of the open-air stair tower.
            for j in range(3):
                height=.15*(j+1)
                wall(a,x+s*(4.16-j*.82),height/2,z,.82,height,7.8,SLATE)
            wall(a,x+s*2.54,.225,z,.96,.45,7.8,TILE)
            for j in [-1,1]:
                a.box(x+s*2.67,.71,z+j*3.25,.97,.56,1.11,CREAM)
                a.box(x+s*2.67,1.06,z+j*3.25,.91,.22,1.06,'#769350')
        if modern:
            east_gate(a,w/2-4.53,z)
        for side in [-1,1]:
            if not modern:
                wall(a,s*(w/2-1.7),h/2,z+side*4.625,3.4,h,4.75,a.wall)
                if a.lod<2:
                    a.box(s*(w/2-1.72),.3,z+side*2.225,3.65,.58,.13,SLATE)
                    window_bay(a,s*(w/2-1.67),1.94,z+side*2.25,2.13,'rear' if side>0 else 'front')
        if not modern:wall(a,s*(w/2-1.7),h*.5+2.05,z,3.4,h-4.1,4.5,a.wall)
        if a.lod<2:
            for side in [-1,1]:
                edge=x+side*2.09
                for level in range(a.n):
                    y=level*a.floor
                    for j in [-1,0,1]:
                        if modern and side>0 and j==0:continue
                        window_bay(a,edge,y+1.95,z+3.78*j,2.66,'east' if side>0 else 'west')
                if modern and side<0:
                    for j in range(-5,6):
                        a.box(edge+side*.235,h/2,z+j*.94,.46,h+.26,.225,a.wall)
            for i in range(1, a.n) if not modern else ():
                y=i*a.floor
                a.box(s*(w/2-1.78),y,z,3.82,.29,13.95,CREAM)
                for j in (-1,0,1):
                    window_bay(a,s*w/2,y+1.92,z+j*4,2.86,'east' if s>0 else 'west')
            if not modern and axis==-1:pergola(a,s*(w/2-.77),z,s)
            if not a.lod:
                # Geometric paving and planting leave two continuous axes.
                for j in range(-4,5):
                    for k in range(-4,5):
                        color=TILE if (j-k)%3 else '#b5b5b0'
                        a.box(j*1.64,.046,z+k*1.39,1.625,.009,1.375,color,
                              omit='base left right front back')
                for j in [-1,1]:
                    wall(a,s*4.83,.19,z+j*3.77,3.8,.38,2.42,'#c6b99d')
                    a.box(s*4.83,.41,z+j*3.77,3.6,.16,2.23,'#8bb362')
            else:
                a.box(0,.05,z,13.3,.025,11.3,'#dfd8c7')
