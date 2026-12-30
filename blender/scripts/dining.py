"""First student canteen. Two floors per 2022-05-16 Zhongshan Daily.
The first-floor plan, shortened table rows and menu are interpretive.
Local +Z is the entrance. Dining decals are drawn by src/world/dining.ts.
"""
from math import cos, pi, sin
from architecture import tone
from windows import row

IVORY = '#fff3d9'
ENAMEL = '#f4f0e4'
JADE = '#a4c9bb'
TEAL = '#487e77'
METAL = '#758692'
TOP = '#d4e0df'
SILL = .48


def pane(a, x, y, z, w, h, c, glass=False):
    """Front-facing flush rectangle, shaded under the lintel."""
    l, r = x-w/2, x+w/2
    b, t = y-h/2, y+h/2
    a.shape([(l,b,z), (r,b,z), (r,t,z), (l,t,z)], [(0,1,2,3)], c,
            [.78,.78,1.,1.], glass=glass)


def disc(a, x, y, z, radius, c):
    pts = [(x+radius*cos(i*pi/7), y+radius*sin(i*pi/7), z) for i in range(14)]
    a.shape(pts, [tuple(range(14))], c)


def condenser(a, x, y, z):
    a.box(x,y,z+.21,.866,.598,.441,'#fff3d6',omit='back',shade=(.71,1.))
    disc(a,x-.096,y,z+.433,.251,'#a79f91')
    if a.lod == 0:
        disc(a,x-.096,y,z+.436,.221,'#576670')
        for j in range(-3,4):
            pane(a,x-.096,y+.058*j,z+.44,.439-.013*j*j,.016,'#a8a79c')
        pane(a,x+.302,y+.088,z+.44,.107,.058,TEAL)
        for s in [-1,1]:
            a.box(x+s*.31,y-.34,z+.187,.06,.074,.481,'#705447')


def front_trim(a, recess, f):
    """The signed entrance is recessed under a pale lintel. Keep the
    pre-existing open double door and the full width of the stone stair."""
    a.box(0,3.464,recess+.144,2.84,.547,.109,ENAMEL)
    a.sign(0,3.464,recess+.212,2.742,.477,'学生饭堂 1','#1d4160','#fff2bf')
    a.box(0,a.floor-.224,f+.127,a.width+.12,.132,.284,ENAMEL,shade=(.63,1.))
    # Slim green cap and flat coping above the second-storey white casements.
    y = a.floor*a.n+.288
    a.box(0,y,f+.077,a.width,.389,.169,'#39775e',shade=(.63,.98))
    a.box(0,y+.217,f+.115,a.width+.071,.061,.238,IVORY)
    if a.lod:
        return
    for i in range(-5, 6):
        x=i*a.bay
        a.box(x, a.floor-.243, f-1.119, 1.173, .097, .193, '#cbc9b8')
        a.box(x, a.floor-.303, f-1.119, 1.072, .042, .108, '#fff8da')
    for i in range(1, a.bays):
        x=(i-a.bays*.5)*a.bay
        # Two condensers share one downpipe. A small return joins each unit.
        a.box(x-.483,6.20,f+.086,.049,2.23,.054,'#ddd8c6')
        for h in (5.79,6.604):
            a.box(x-.438,h,f+.086,.121,.048,.05,'#ddd8c6')
    # The raised landing and wide stair have narrow light-grey stone joints.
    for k in range(-21,22):
        for i in range(3):
            a.box(k*1.24,SILL*(3-i)/3+.002,f+(i+.5)*.43,.013,.004,.40,
                  '#928c80',omit='left right front back base')


def front_bay(a, x, z, entrance):
    bay = a.bay
    lower, upper = SILL + .815, a.floor-.517
    gap = min(bay-.69, 3.72)
    bottom = SILL if entrance else lower
    # Open the facade between the sill and lintel. Exterior glass is single-sided
    # so from inside the real trees and sky are visible through the frames.
    if not entrance:
        a.box(x,(lower+SILL)/2,z,bay,lower-SILL,.21,a.wall)
        a.interior.box(x,(lower+SILL)/2,z-.111,bay,lower-SILL,.025,JADE)
        pane(a,x,(lower+upper)/2,z+.024,gap,upper-lower,'#82abba',True)
        a.block(x,a.floor/2,z,bay,a.floor,.245)
    for s in (-1,1):
        sx=x+s*(bay+gap)/4
        a.box(sx,(bottom+upper)/2,z,(bay-gap)/2,upper-bottom,.21,a.wall)
        a.interior.box(sx,(bottom+upper)/2,z-.111,(bay-gap)/2,upper-bottom,.025,IVORY)
        if entrance:
            a.block(sx,a.floor/2,z,(bay-gap)/2,a.floor,.24)
    a.box(x,(a.floor+upper)/2,z,bay,a.floor-upper,.21,a.wall)
    a.block(x,(a.floor+upper)/2,z,bay,a.floor-upper,.21)
    for k in range(5):
        if entrance and 0<k<4:
            continue
        a.box(x+(k-2)*gap*.25,(bottom+upper)/2,z,.061,upper-bottom,.177,ENAMEL)
    for y in ([upper-.48, upper] if entrance else [lower,upper-.63,upper]):
        a.box(x,y,z,gap+.13,.072,.224,ENAMEL)
    if entrance:
        pane(a,x,upper-.24,z+.071,gap,.449,'#6e9697',True)
        a.block(x,upper-.24,z,gap,.48,.21)
        for sign in [-1,1]:
            sx=x+sign*(gap/2-.115)
            a.box(sx,(bottom+upper-.48)/2,z-.46,.105,upper-.48-bottom,.348,'#357372')
            a.box(sx,(bottom+upper-.48)/2,z-.927,.097,upper-.48-bottom,.49,'#618982')
            a.block(sx,(bottom+upper-.48)/2,z-.604,.15,upper-.48-bottom,1.21)


def envelope(a):
    w,d,h = a.width,a.depth,a.floor
    f,b = d/2,-d/2
    height = h*a.n
    roof = a.b['roof']['height']
    # The two-storey wing carries a flat parapet. No claim about the tower
    # behind the balcony in the dining-first image.
    a.box(0,height+roof*.24,0,w+.29,roof*.5,d+.29,'#a7ad9a')
    for s in [-1,1]:
        a.box(0,height+roof*.5,s*(f-.085),w,roof,.17,a.wall)
        a.box(s*(w/2-.085),height+roof*.5,0,.17,roof,d-.34,a.wall)
        a.box(0,height+roof,s*(f-.085),w+.14,.094,.277,IVORY)
        a.box(s*(w/2-.085),height+roof,0,.277,.094,d-.29,IVORY)
    if a.lod>=2:
        a.box(0,height/2,0,w,height,d,a.wall)
        if a.lod==2:
            for j in range(a.n):
                for side,sgn in [('front',1),('rear',-1)]:
                    row(a,j,side,-w/2,w/2,a.bays,sgn*f,(a.bay*.67,1.9),h*.55)
        return

    a.box(0,(height+h)/2,0,w,height-h,d,a.wall)
    a.box(0,h-.081,0,w+.37,.211,d+.46,IVORY)
    a.box(0,SILL/2,0,w,SILL,d,'#eddbbc',omit='base')
    a.block(0,SILL/2,0,w,SILL,d)
    a.block(0,(height+h-.178)/2,0,w,height-h+.178,d)
    # Three broad entrance steps allow approaches from the front and sides.
    steps,run = 3,.43
    for i in range(steps):
        z=f+(i+.5)*run
        top=SILL*(steps-i)/steps
        a.box(0,top/2,z,w,top,run,'#d8b995',omit='base back')
        a.box(0,top-.016,z+run*.458,w,.034,.068,'#fff2ce')
        a.block(0,top/2,z,w,top,run)
    a.meta['ramps'].append({'x':0,'z':f+run*steps/2,'w':w,'d':run*steps,
                            'from':SILL,'to':0.,'axis':'z'})
    front=f-2.06
    for j in range(a.bays):
        x=(j-(a.bays-1)*.5)*a.bay
        entrance = j==a.bays//2 and a.b.get('open')
        front_bay(a,x,front,entrance)
        for level in range(1,a.n):
            y=level*h+h*.563
            pw=min(a.bay-.97,a.b['windows']['width']*1.19)
            ph=min(h*.51,a.b['windows']['height']*1.12)
            pane(a,x,y,f+.035,pw,ph,'#77a6b6',True)
            for k in range(7):
                pane(a,x+(k-3)*pw/6,y,f+.047,.075,ph+.06,ENAMEL)
            for off in [-.5,-.03,.239,.5]:
                pane(a,x,y+ph*off,f+.056,pw+.073,.078,ENAMEL)
        if j<a.bays-1:
            for y in (5.98,6.79):
                condenser(a,x+a.bay/2,y,f)
    for j in range(a.bays+1):
        x=(j-a.bays/2)*(w-.49)/a.bays
        a.box(x,(h+SILL)/2,f-.392,.389,h-SILL,.413,IVORY,shade=(.79,1.))
        a.box(x,SILL+.28,f-.392,.452,.56,.493,'#cfb998')
        a.block(x,(h+SILL)/2,f-.392,.455,h-SILL,.5)
    for k in range(1,4):
        a.box(0,SILL+k*.008,f-1.25+k*.136,w,.01,.013,'#a88968')
    front_trim(a, front, f)
    a.box(0,h+.073,f+.025,w+.14,.073,.114,'#bd9d77')
    # Exterior letters are a single transparent decal in Three. The remote LOD
    # keeps a simple fallback plaque beyond first-floor detail range.
    a.box(0,h*.5,b+.11,w,h,.22,a.wall)
    a.block(0,h*.5,b+.11,w,h,.226)
    for j in range(a.n):
        row(a,j,'rear',-w/2,w/2,a.bays,b,(a.bay*.68,1.89),h*.55)
    for sign in (-1,1):
        x=sign*(w/2-.11)
        a.box(x,h*.5,0,.22,h,d,a.wall)
        a.block(x,h*.5,0,.22,h,d)
        for j in range(a.n):
            row(a,j,'east' if sign>0 else 'west',b,f,5,sign*w/2,(2.88,1.86),h*.55)
        m=a.interior
        m.box(x-sign*.12,(SILL+h)/2,0,.04,h-SILL,d-.4,IVORY)
        m.box(x-sign*.146,SILL+.51,0,.042,1.02,d-.4,JADE)


def buffet(a):
    """A row of 20 serving bays and a short galley. The back of the line is solid."""
    m=a.interior
    z=-a.depth*.5+5.1
    span=a.width*.88
    bay=span/20
    top=SILL+.95
    m.box(0,SILL+.451,z,span,.902,1.16,'#ece4ce',shade=(.65,1.))
    m.box(0,SILL+.056,z,span+.08,.112,1.22,'#727573')
    m.box(0,top-.043,z,span+.2,.086,1.33,IVORY)
    m.box(0,top+.256,z-.468,span,.043,.316,'#9ba6a5')
    m.box(0,a.floor-.679,z+.054,span+.166,.792,.21,'#3e403e')
    for y in (a.floor-1.107,a.floor-.256):
        m.box(0,y,z+.049,span+.263,.074,.259,ENAMEL)
    a.block(0,a.floor/2,(-a.depth/2+z+.67)/2,a.width,a.floor,a.depth/2+z+.67)
    for s in (-1,1):
        gap=(a.width-span)/2-.21
        m.box(s*(span+gap)/2,a.floor*.5,z,gap,a.floor,.31,TEAL)
        m.box(s*(span+gap)/2,SILL+1.32,z+.182,gap*.75,2.64,.13,'#87a8a3')
        m.box(s*(span+gap)/2,SILL+1.79,z+.256,gap*.46,.56,.034,'#436565')
    for j in range(21):
        x=(j-10)*bay
        m.box(x,(a.floor+top)/2,z,.074,a.floor-top,.12,ENAMEL)
        if not j:continue
        at=x-bay*.5
        m.box(at,top+.61,z,bay,.058,.116,ENAMEL)
        m.box(at,a.floor-1.412,z,bay,.032,.108,ENAMEL)
        # Numbered, framed openings. Tint the back lightly; no copied photos.
        m.box(at,top+1.11,z-.121,bay-.095,.993,.039,'#bbe1d9',shade=(.75,1.12))
        m.box(at,top+.294,z-.932,bay-.046,.573,.132,'#587c80')
        for k,col in enumerate(('#c58245','#91bb56','#e7c367','#cd7544')):
            cx=at+bay*(k-1.5)*.188
            m.box(cx,top+.043,z+.21,.38,.087,.25,'#aab8ae')
            m.box(cx,top+.096,z+.21,.324,.029,.21,col)
        if j%2==1:
            # Small matching point-of-sale terminal and stack of colourful trays.
            m.box(at+.794,top+.122,z+.45,.16,.241,.084,METAL)
            m.box(at+.794,top+.264,z+.48,.315,.194,.089,'#324c53')
            m.box(at+.794,top+.27,z+.529,.234,.122,.019,'#a3e2df')
        else:
            for k in range(5):
                m.box(at+.73,top+.016+k*.036,z+.48,.46,.035,.236,
                      '#ec7338' if k%2 else '#fd964d')


def table(a,x,z,index,sill=SILL):
    """Six fixed seats, folded steel brackets and shared tabletop."""
    m=a.interior
    w=2.58
    m.box(x,sill+.755,z,w,.073,.798,TOP,shade=(.6,1.))
    m.box(x,sill+.704,z,w-.045,.043,.753,'#a89c84')
    shades=('#e67042','#efd086','#d45345','#ffca53')
    for side in (-1,1):
        m.box(x,sill+.194,z+.27*side,w-.139,.089,.088,METAL)
        for k in (-1,0,1):
            cx=x+.826*k
            cz=z+.705*side
            c=shades[(index+k*3+(side+1))%4]
            m.box(cx,sill+.384,cz,.423,.099,.414,c,shade=(.73,1.))
            # One curved-width shell and a tilt that catches the skylight.
            dx=.201
            a0,a1=cz+side*.182,cz+side*.279
            p=[(cx-dx,sill+.41,a0),(cx+dx,sill+.41,a0),
               (cx+.179,sill+.857,a1),(cx-.179,sill+.857,a1)]
            q=[(i,j,k+.036*side) for i,j,k in p]
            m.shape(p+q,[(0,1,2,3),(7,6,5,4),(0,4,5,1),(2,6,7,3),(1,5,6,2),(3,7,4,0)],
                    c,[.8,.8,1.,1.,.74,.74,1.,1.])
            m.beam((cx,sill+.203,z+.27*side),(cx,sill+.32,cz),.052,.054,METAL)
            m.box(cx,sill+.344,cz,.16,.066,.18,METAL)
        for k in (-1,1):
            cx=x+.927*k
            m.box(cx,sill+.345,z,.082,.665,.084,METAL) if side==1 else None
            m.box(cx,sill+.189,z+.37*side,.062,.367,.062,METAL)
            m.box(cx,sill+.042,z+.37*side,.154,.084,.157,'#87483e')
    a.block(x,sill+.427,z,w,.855,2.10)
    if abs(x)<4:
        a.meta['seats'].append(dict(x=x-(.826 if x>0 else -.826),y=sill+.433,z=z+.705,yaw=0.))


def fittings(a):
    m=a.interior
    h=a.floor
    for i in range(-4,5):
        x=i*a.bay
        m.box(x,h-.255,-.51,.31,.322,a.depth-2.16,'#ede5d0')
        for j in range(4):
            z=-3.85+3.68*j
            if i%2==0:
                m.box(x,h-.434,z,1.73,.103,.279,'#9baeaf')
                m.box(x,h-.494,z,1.623,.026,.239,'#fffedc')
            else:
                m.box(x,h-.609,z,.04,.361,.04,'#a3b6b6')
                m.box(x,h-.813,z,.218,.114,.219,'#a8b3a1')
                for blade in range(3):
                    angle=blade*2*pi/3
                    m.beam((x,h-.811,z),(x+.709*cos(angle),h-.77,z+.709*sin(angle)),.139,.027,'#dee0cd')
    for z in (-3.4,4.66):
        m.box(0,h-.215,z,a.width-.62,.229,.25,'#ede3c7')
        for k in (-4,-2,-1,1,2,4):
            x=k*a.bay
            m.box(x,(SILL+h)/2,z,.464,h-SILL,.464,ENAMEL)
            m.box(x,SILL+.585,z,.471,1.17,.471,'#c1d7ca',shade=(.79,1.))
            m.box(x,SILL+1.19,z,.474,.048,.474,TEAL)
            a.block(x,(SILL+h)/2,z,.474,h-SILL,.474)
    for s in [-1,1]:
        m.box(a.width*.31*s,h-.523,1.41,.345,.317,15.7,'#9aadae')
        for j in range(7):
            m.box(a.width*.31*s,h-.51,-5.8+2.4*j,.372,.342,.047,'#728889')


def dining(a):
    envelope(a)
    if a.lod or not a.b['open']:
        return
    if a.n<2 or a.depth<20 or a.width<45 or a.bays!=11:
        raise ValueError('Dining layout requires two floors, 11 bays and at least 45 × 20 m')
    a.meta['seats']=[]
    buffet(a)
    fittings(a)
    for s in (-1,1):
        for k in range(5):
            for j,z in enumerate((-1.49,1.59,4.66,7.73)):
                if j==2 and k in (0,1,3):continue
                table(a,s*a.bay*(k+.63),z,k+j+(s+1))
