"""Second-year academy. Six stone piers frame three raised window heads.
The widths and risers are fitted to the existing 6 m traversable gateway.
"""
from senior import fixed, strip

STONE = '#d9dcda'
EDGE = '#f1eee4'
JOINT = '#9ca3a3'
DARK = '#3e4247'
DECK = .36


def pane(a, x, y, z, width, height, count):
    """A recessed steel casement in the stone face, with a narrow upper light."""
    a.box(x, y, z+.157, width+.14, height+.15, .087, DARK, omit='back base')
    a.box(x, y, z+.205, width, height, .016, '#405967', glass=True,
          omit='left right back top base')
    if a.lod >= 2:
        return
    for j in range(1, count):
        a.box(x+width*(j/count-.5), y, z+.223, .05, height, .039, DARK, omit='back top base')
    a.box(x, y+.255*height, z+.223, width, .042, .039, DARK, omit='back left right')
    a.box(x, y-height/2-.081, z+.169, width+.24, .062, .25, EDGE, omit='back')
    if not a.lod:
        for s in (-1, 1):
            for j in range(7):
                # Narrow gathered blind visible just inside the frame.
                a.box(x+s*(width/2-.044-.052*j), y, z+.221, .05, height, .013,
                      '#939a96' if j%2 else '#bdc3b7', omit='back top base left right')


def stepped_head(a, x, z, span, rise_width):
    """The three lintels are five straight stones each, not curved arches."""
    low, high = 6.86, 7.31
    path = [(-span/2,low), (-rise_width-.47,low), (-rise_width,high),
            (rise_width,high), (rise_width+.47,low), (span/2,low)]
    for (u,h), (v,k) in zip(path, path[1:]):
        a.beam((x+u,h,z+.347), (x+v,k,z+.347), .345, .36, STONE)
        if a.lod == 0:
            a.beam((x+u,h+.15,z+.522), (x+v,k+.15,z+.522), .021, .024, EDGE, closed=False)


def portico(a, front, gate):
    f, top = a.depth/2, a.floor*a.n
    # Gray stone cladding wraps around the aperture. Brickwork remains on the wings.
    width = 20.4
    span = (width-gate)/2
    for s in (-1, 1):
        a.box(s*(span+gate)/2, top/2, f+.055, span, top, .11, STONE, omit='back')
    a.box(0, (3.56+top)/2, f+.055, gate, top-3.56, .11, STONE, omit='back')
    a.block(0, 3.88, f-.08, gate, .64, .38)
    for s in (-1, 1):
        for y in (2.406, 6.205):
            pane(a, s*7.095, y, f, 3.49, 1.79 if y<3 else 1.52, 5)
    pane(a, 0, 6.205, f, 5.53, 1.52, 6)
    for x in (-7.095, 0, 7.095):
        stepped_head(a, x, f, 4.57 if x else 7.28, 1.035 if x else 2.31)
    for s in (-1, 1):
        for px in (3.625, 4.84, 9.35):
            x = s*px
            fixed(a, x, top/2, f+.42, .77, top, .62, STONE)
            a.box(x, .764, f+.42, .91, .78, .718, '#bdc2bf', omit='base')
            a.box(x, 1.125, f+.42, .982, .12, .79, EDGE)
            a.box(x, top-.59, f+.42, .943, .165, .74, EDGE)
            if not a.lod:
                for j in range(1, 8):
                    a.box(x, 1.125+j*.835, f+.735, .77, .018, .016, JOINT,
                          omit='top back base left right')
                a.box(x, .447, f+.42, 1.04, .145, .816, EDGE)
        x = s*(gate/2+.145)
        fixed(a, x, 1.977, f+.201, .285, 3.234, .273, EDGE)
        a.box(x, 1.95, f+.351, .236, 3.18, .025, '#bfc2c0')
    a.box(0, 3.646, f+.208, gate+.60, .27, .31, EDGE)
    a.box(0, top-.393, f+.34, 20.58, .334, .912, '#f0dbb2')
    # Long, burnished timber plaque. Align the rendered lettering with the frame.
    a.box(0, 4.516, f+.31, 3.96, .977, .29, '#663c27', shade=(.7,1.))
    a.sign(0, 4.516, f+.465, 3.62, .835, '高二學堂', '#77442c', '#ffdc81')
    if a.lod >= 2:
        return
    for s in (-1,1):
        a.box(s*1.874, 4.516, f+.464, .106, .95, .07, '#532c20')
        # A continuous masonry course below the windows of the red-brick wings.
        x = s*(a.width+width)/4
        w = (a.width-width)/2
        a.box(x, 1.137, f+.074, w, .113, .308, EDGE)
        a.box(x, 4.21, f+.046, w, .186, .142, '#9f493d')
    # The broad three-riser approach is clear of the original door test spawn.
    fixed(a, 0, DECK/2, (f+front)/2, gate, DECK, f-front, EDGE)
    for i in range(3):
        level, w = DECK-i*.12, 24.24+i*.59
        fixed(a, 0, level/2, f+.232+i*.46, w, level, .46, '#bcbdb4')
        strip(a, 0, level+.003, f+.43+i*.46, w, .04, '#ebe6db')
        if i:
            level = DECK-(DECK-.045)*i/3
            fixed(a, 0, level/2, front-(i-.5)*.417, gate, level, .417, STONE)
    if a.lod:
        return
    # Horizontal and vertical reveals only run on the cladding, behind window frames.
    for j in range(1, 10):
        y = .361+j*.835
        for side in (-1,1):
            a.box(side*(span+gate)/2, y, f+.116, span, .015, .012, JOINT,
                  omit='base top left right back')
        if y>3.67:
            a.box(0, y, f+.116, gate, .015, .012, JOINT, omit='base top left right back')
    for j in range(-7, 8):
        base = 3.76 if abs(j)<3 else .35
        a.box(j*1.355, (base+7.86)/2, f+.115, .014, 7.86-base, .013, JOINT,
              omit='base top left right back')
    # Ceiling and side returns in the entry tunnel. Keep the lane to Class 14 clear.
    m, mid = a.interior, (f+front)/2
    m.box(0, 4.114, mid, gate, .163, f-front, EDGE, omit='top')
    for x in (-1.335,1.335):
        m.box(x, 3.887, mid, .238, .344, f-front, EDGE, omit='top')
    for k in range(4):
        z = front+.31+k*1.969
        m.box(0, 3.886, z, gate, .361, .232, EDGE, omit='top')
        if k<3:
            m.box(0, 3.988, z+.989, 1.66, .071, .146, '#85897c')
            m.box(0, 3.936, z+.989, 1.58, .048, .114, '#fffce9')
        for s in (-1,1):
            m.box(s*2.954, 2.063, z, .105, 3.4, .457, EDGE, omit='base top')
    for i in range(-3,4):
        strip(m, i*.806, DECK+.003, mid, .011, f-front, JOINT)
    for i in range(8):
        strip(m, 0, DECK+.003, front+.406+i*.823, gate, .014, JOINT)
