"""Interior details inspired by the classroom, corridor and lesson references."""
from math import cos,sin,tau
from architecture import tone

WHITE='#fbf8e8'
STEEL='#9faeaf'
FRAME='#546269'


def tall_glazing(a,x,back,front):
    m=a.interior
    span=front-back
    a.block(x,2.1,(front+back)*.5,.16,4.2,span)
    for y,h in [(.52,1.04),(3.83,.74)]:
        m.box(x,y,(front+back)/2,.16,h,span,'#f4ecd8')
    m.box(x-.057,1.036,(back+front)/2,.366,.074,span,'#ded4bd')
    for i in range(5):
        z=back+span*i/4
        m.box(x,2.17,z,.19,2.65,.087,FRAME)
        if not i:continue
        for y in (1.06,2.79,3.45):
            m.box(x,y,z-span/8,.12,.081,span/4,FRAME)
        m.box(x,1.9,z-span/8,.13,1.77,.053,FRAME)
        if i in (1,2,4):
            # Folded forest-green curtains, drawn to the sides of the windows.
            for j in range(10):
                u=z-.085*j-.055
                dx=.128+(.043 if j%2 else 0)
                bottom=.934+.026*sin(j*2.3)
                m.shape([(x-dx,bottom,u),(x-(.30-dx),bottom,u-.086),
                         (x-(.30-dx),3.58,u-.086),(x-dx,3.58,u)],[(3,2,1,0),(0,1,2,3)],
                        ['#216456','#398775','#2f7464'][j%3],[.6,.91,1.,.79])


def wall_fan(m,x,y,z):
    # A tilted safety cage and translucent blue metal blades.
    def at(r,t,depth=0):
        return (x+r*cos(t),y+.62*r*sin(t)-.72*depth,z+.78*r*sin(t)+depth*.64)
    m.box(x,y+.24,z-.19,.076,.48,.09,'#74776d')
    for j in range(16):
        t=j*tau/16
        m.beam(at(.33,t),at(.33,t+tau/16),.018,.016,'#909897')
        if j%2==0:m.beam(at(.326,t),at(.06,t,.083),.009,.012,'#788388')
    for k in range(3):
        t=k*tau/3
        m.shape([at(.024,t),at(.256,t+.16),at(.282,t+.43),at(.182,t+.72)],
                [(0,1,2,3),(3,2,1,0)],'#35719e')
    m.box(x,y-.064,z+.05,.086,.108,.101,'#ebe3c5')


def classroom_detail(a,front,back,half):
    m=a.interior
    subject=a.b['academy']['subject']
    z=back+.194
    depth=front-back
    # Paired suspended battens, white acoustic beams and enclosed ceiling fans.
    for k in range(3):
        p=back+depth*(.24+.294*k)
        m.box(0,3.928,p,half*2,.14,.24,'#fdf8ec')
        for side in (-1,1):
            x=side*half*.515
            m.box(x,3.526,p,2.33,.126,.264,'#d6d6cc')
            m.box(x,3.451,p,2.295,.044,.212,'#fffef6')
            for sign in (-1,1):m.box(x+.76*sign,3.74,p,.022,.33,.022,STEEL)
            wall_fan(m,side*1.36,3.53,p+1.0)
    for s in (-1,1):
        m.box(s*4.39,3.04,z+.11,.39,.62,.32,'#6d6b60')
        m.box(s*4.39,3.04,z+.279,.312,.56,.017,'#38424c')
        m.box(s*3.92,1.85,z+.15,.47,1.74,.16,'#513b32')
    if subject=='senior2':
        # Projector screen centred in front of the chalkboard.
        for side in (-1,1):
            for k in range(8):
                m.box(side*(4.02+k*.226),1.96,z+.091,.213,3.8,.019,
                      '#784138' if k%2 else '#834838')
        m.box(-.48,3.033,z+.465,4.05,.141,.157,'#483935')
        m.box(-.48,1.984,z+.485,3.9,2.04,.054,'#3c4240')
        m.box(-.48,3.27,z+2.98,.074,1.29,.062,'#777269')
        m.box(-.48,2.83,z+2.98,.54,.193,.38,'#dbd6c7')
        m.box(-.48,2.81,z+2.78,.11,.09,.028,FRAME)
    else:
        m.box(0,1.79,z+.15,3.74,1.92,.13,'#2d383d')
        m.box(0,2.786,z+.2,4.25,.086,.11,STEEL)
        m.box(0,.811,z+.2,4.25,.086,.11,STEEL)
    # Free-standing air conditioning unit with adjustable vanes.
    ax=half-.35
    m.box(ax,1.128,z+1.89,.61,2.156,.47,'#e0d8b9',shade=(.8,1.))
    for i in range(9):
        m.box(ax,1.77+i*.042,z+2.14,.523,.026,.044,'#7e8078')
        m.box(ax,.193+i*.034,z+2.14,.52,.015,.044,'#9d9984')
    a.block(ax,1.128,z+1.89,.61,2.156,.53)
    # Rear storage and the class wall. A separate procedural decal supplies lettering.
    m.box(-3.81,1.59,front-.306,2.77,1.57,.12,'#9c643b')
    m.box(-3.81,1.59,front-.374,2.62,1.43,.027,'#edd39a')


def exhibit(a,front):
    """Two framed displays along the inside of the entrance hall."""
    for s in (-1,1):
        x=s*6.9
        a.box(x,1.87,front-.144,5.37,1.68,.21,'#90502a')
        a.box(x,1.87,front-.26,5.24,1.56,.054,WHITE)
    if a.lod==0:
        for s in (-1,1):
            x=s*3.8
            a.box(x,1.98,front-.142,.393,3.965,.31,a.wall)
            a.block(x,1.98,front-.142,.393,3.965,.31)


def reading_room(a):
    """A two-storey annex beside the humanities wing. The ground floor is accessible."""
    w,d,h=a.width,a.depth,a.floor
    a.block(0,h+2.04,0,w,4.31,d)
    a.box(0,h-.064,0,w,.154,d,WHITE)
    a.box(0,h*1.5,0,w,h,d,a.wall,shade=(.75,1.))
    for y in (h,h*2):
        a.box(0,y,0,w+.46,.17,d+.46,'#f2e7cd')
    a.box(0,h*2+.237,0,w+.2,.38,d+.2,a.tiles)
    # West wall entry looks onto a short paved link to the classroom block.
    m=a
    f=d/2
    for s in (-1,1):
        a.block(0,2.1,s*f,w,4.2,.2)
        m.box(0,.318,s*f,w,.636,.2,a.wall)
        m.box(0,3.82,s*f,w,.76,.2,WHITE)
        for j in range(13):
            x=-w/2+j*w/12
            m.box(x,2.02,s*f,.093,3.16,.184,FRAME)
            if j==12:continue
            pts=[(x,.62,s*f),(x+1,.62,s*f),(x+1,3.45,s*f),(x,3.45,s*f)]
            m.shape(pts,[(0,1,2,3) if s>0 else (3,2,1,0)],'#639bb6',glass=True)
            if a.lod<3:
                m.box(x+.50,h+2.,s*(f+.04),.91,1.98,.084,'#6fa9ba',glass=True)
    a.box(w/2,2.1,0,.18,4.2,d,a.wall)
    a.block(w/2,2.1,0,.18,4.2,d)
    for s in (-1,1):
        size=f-1.92
        a.box(-w/2,2.1,s*(f-size/2),.21,4.2,size,'#ae7542')
        a.block(-w/2,2.1,s*(f-size/2),.21,4.2,size)
        if a.lod<2:
            for i in range(10):
                a.box(-w/2-.11,1.91,s*(f-.11-i*.26),.18,3.84,.078,'#805032')
    a.box(-w/2,3.63,0,.251,1.13,3.9,'#ac7145')
    a.block(-w/2,3.63,0,.252,1.13,3.9)
    a.box(-w/2-.063,3.57,0,.187,.93,3.49,'#735032')
    a.box(0,3.76,f+.137,4.9,.995,.204,'#845539')
    a.sign(0,3.76,f+.245,4.7,.87,a.b['name'],'#815634','#fff0cd')
