"""Shared classroom. The students look towards +Z. Window to the gallery at -X."""
from math import sin, pi
from architecture import Batch, tone

PLASTER, EDGE, BROWN = '#fff8eb', '#d3cfc6', '#513c38'


def curtain(m, x, z, s, k):
    # A cloth pulled into a narrow tie, retaining wavy folds at the hem.
    n = 36
    pts, faces, dark = [], [], []
    for j, (y, span, pull) in enumerate(((.75, .37, .06), (1.1, .30, .025),
            (1.56, .14, 0), (1.66, .16, 0), (2.3, .36, .02), (3.02, .49, .045))):
        for i in range(n + 1):
            u = i/n
            a = sin(u * 9 * pi)
            pts.append((x - s*(.16 + (.014 + span*.045)*a + sin(u*pi)*pull),
                        y + (.019*a if j == 0 else 0), z + k*(.19 - span*u)))
            dark.append((.83 + a*.24) * (1.12 if j in (1, 4) else .92))
            if j and i:
                p = len(pts) - 1
                face = (p, p-1, p-2-n, p-1-n)
                faces.append(face if k*s < 0 else face[::-1])
    m.shape(pts, faces, '#147259', dark)
    m.box(x - s*.16, 1.61, z + k*.114, .082, .07, .18, '#165443')


def side(m, cfg, s):
    b = m.box
    L, H, x = cfg['length']/2, cfg['height'], s*cfg['width']/2
    span, sill = cfg['opening'], cfg['sill']
    openings = [(z, span, sill) for z in cfg['windows']]
    for z in cfg['campus']['doorZ']:
        openings.append((z, cfg['campus']['doorWidth'] if s < 0 else 1.02, 0))
    edge = -L
    for z, w, base in sorted(openings):
        a, r = z-w/2, z+w/2
        b(x+s*.09, H/2, (a+edge)/2, .18, H, a-edge, PLASTER, shade=(.75,1.04))
        b(x-s*.012, .065, (a+edge)/2, .03,.13, a-edge, '#95938d')
        b(x+s*.09, (H+2.96)/2, z, .18, H-2.96, w, PLASTER, shade=(1,.88))
        edge = r
        if not base and s < 0:
            # Two propped-open leaves. Keep the walking line continuous from
            # the gallery instead of closing it off with a decorative door.
            end = 1 if z > 0 else -1
            span = w - .104
            hinge = z + end*(span/2-.015)
            for k in (-1, 1):
                b(x-.093, 1.48, z+k*(w/2-.026), .21, 2.96, .052, BROWN)
            b(x-.094, 2.35, z, .21, .065, span, BROWN)
            b(x-.094, 2.94, z, .21, .046, span, BROWN)
            b(x-.09, .009, z, .18, .018, span, '#b1a48f')
            b(x+span/2, 1.158, hinge, span, 2.27, .061, '#895540', shade=(.71,1.12))
            for k in (-1, 1):
                for y,h in ((.655, .98), (1.764, .78)):
                    b(x+span/2, y, hinge+.034*k, span-.17, h, .012, '#613830')
                    b(x+span/2, y, hinge+.042*k, span-.235, h-.074, .009, '#844d3a')
                b(x+span-.14, 1.01, hinge+.05*k, .056, .193, .027, '#cb9764')
                b(x+span-.18, 1.05, hinge+.093*k, .141, .029, .075, '#e2cd95')
            continue
        for k in [-1,1]:
            b(x, 1.48+base/2, z+k*(w/2-.026), .135, 2.96-base, .052, BROWN)
        for y in (2.35,2.925):
            b(x,y,z,.145,.065,w-.104,BROWN)
        if not base:
            b(x,1.16,z,.08,2.32,w-.105,'#734637',shade=(.59,1.12))
            for y,h in ((.61,.89),(1.725,.93)):
                b(x-s*.044,y,z,.014,h,w-.3,'#603934')
                b(x-s*.054,y,z,.01,h-.07,w-.37,'#77463b')
            b(x-s*.08,.96,z+.37,.033,.21,.055,'#c4ac85')
            b(x-s*.12,.99,z+.319,.048,.029,.144,'#f2d59a')
            continue
        b(x+s*.09, base/2, z, .18, base, w, PLASTER, shade=(.8,1.08))
        b(x-s*.01, .065,z,.034,.13,w,'#95938d')
        b(x,base,z,.32,.078,w+.1,EDGE)
        b(x,base+.065,z,.16,.055,w-.1,BROWN)
        for k in range(-1,2):
            b(x,1.98,z+k*w/4,.095,1.91,.055 if k else .078,BROWN)
        b(x,1.37,z,.091,.038,w-.1,BROWN)
        for y in (.99, 1.12, 1.25, 1.5, 1.63, 1.76):
            b(x+s*.11,y,z,.015,.014,w-.1,'#77635f')
        b(x-s*.18,3.04,z,.032,.032,w+.64,'#aba9a3')
        for k in [-1,1]:
            curtain(m,x,z+k*w/2,s,k)
    b(x+s*.09,H/2,(edge+L)/2,.18,H,L-edge,PLASTER,shade=(.76,1.04))
    b(x-s*.10,H/2,0,.21,H,.31,PLASTER,shade=(.87,1.08))
    b(x-s*.213,2.24,0,.025,.83,.30,'#634636')
    b(x-s*.23,2.24,0,.012,.775,.26,'#fff3c5')


def fixtures(m,cfg):
    b = m.box
    w, d, h = cfg['width'], cfg['length']/2,cfg['height']
    # Recess below the underside of the host roof's timber cornice.
    b(0,h-.01,0,w,.086,2*d,'#f6f0e8')
    for k in (-1,1):
        b(0,h/2,(d+.09)*k,w,h,.18,PLASTER,shade=(.79,1.05))
        b(0,.07,(d-.014)*k,w,.14,.03,'#aaa79c')
        b(0,1.69,(d-.04)*k,6.94,1.65,.08,'#715645',shade=(.64,1.04))
        b(0,1.69,(d-.083)*k,6.83,1.55,.014,'#24534b')
        b(0,.86,(d-.094)*k,6.92,.043,.11,'#c1b8ac')
        b(0,3.27,(d-.035)*k,w,.023,.046,'#bbb4aa')
        for x in (-3.78,3.78):
            b(x,2.99,(d-.114)*k,.24,.31,.23,'#635954')
            b(x,2.99,(d-.236)*k,.214,.28,.026,'#343542')
    for z in (-3.89,-1.3,1.3,3.89):
        b(0,h-.15,z,w,.30,.225,PLASTER,shade=(.9,1))
    for x in (-2.35,0,2.35):
        for z in (-3.32,-.73,1.87,4.44):
            b(x,h-.059,z,1.24,.12,.21,'#bfbcb6')
            for k in (-1,1):
                b(x,h-.14,z+k*.051,1.18,.052,.048,tone('#fffdf4',1.9))
    for z in cfg['fans']:
        for x in (-1.72,1.72):
            b(x,3.62,z,.071,.46,.071,EDGE)
            b(x,3.78,z,.211,.14,.211,'#bfbcbc')
    # Ceiling projector and roller screen above the front board.
    b(0,3.56,2.6,.07,.58,.07,'#8c8a88')
    b(0,3.24,2.6,.53,.19,.42,'#dcdad5')
    b(-.132,3.234,2.82,.12,.104,.033,'#364861')
    b(0,2.86,d-.18,3.82,.135,.157,'#c8c1b0')
    b(0,2.744,d-.21,3.68,.033,.025,'#675543')
    # Rear speaker and freestanding air conditioner.
    b(0,3.455,-d+.09,.42,.362,.18,'#dfd7b1')
    b(3.68,1.005,-d+.31,.64,2.01,.56,'#eee1bf',shade=(.8,1.06))
    for y in (1.79,.68):
        b(3.68,y,-d+.6,.57,.321,.02,'#64534a')
        for i in range(8):
            b(3.68,y-.16+i*.043,-d+.62,.59,.019,.037,'#e2ceaa')
    b(3.68,1.48,-d+.605,.28,.073,.025,'#7c7564')
    b(3.735,1.48,-d+.624,.086,.03,.015,'#94ecad')
    # Podium, controls, monitor and chalk rail.
    b(-.17,.497,4.54,1.88,.97,.65,'#c1c3bc',shade=(.7,1.12))
    b(-.17,1.014,4.54,1.98,.064,.774,'#eeede6')
    b(-.67,1.22,4.63,.085,.36,.081,'#515254')
    b(-.67,1.33,4.63,.54,.341,.072,'#424857')
    b(-.67,1.33,4.59,.50,.291,.011,'#899cae')
    b(.62,1.33,4.86,.222,.57,.03,'#aeafa9')
    b(.62,1.64,4.73,.22,.077,.295,'#e4e3dc')
    for j in range(6):
        b(j*.12-.29,.89,d-.127,.082,.014,.012,['#fffbd3','#fbb2a3','#ffffff'][j%3])


def desk():
    m = Batch('PROP_Desk14')
    b = m.box
    b(0,.743,.403,.716,.034,.467,'#f0bd6c')
    b(0,.72,.403,.701,.017,.445,'#9d6236')
    b(0,.623,.608,.644,.16,.025,'#b9b5ac')
    b(0,.546,.411,.643,.022,.412,'#aaa8a0')
    for s in (-1,1):
        x = .298*s
        b(x,.633,.403,.037,.152,.407,'#bcbdb9')
        b(x,.043,.403,.043,.046,.453,'#878e93')
        for z in (.237,.573):
            b(x,.315,z,.037,.535,.036,'#babbbc',shade=(.63,1))
            b(x,.026,z,.046,.052,.071,'#454650')
        x = .188*s
        m.beam((x,.018,.188),(x,.432,.118),.03,.03,'#898b87')
        m.beam((x,.018,-.188),(x,.835,-.188),.032,.031,'#8a8e91')
        b(x,.404,0,.038,.033,.41,'#858887')
    b(0,.43,0,.443,.026,.378,'#c48644')
    b(0,.766,-.204,.45,.181,.025,'#cf9650')
    m.flush()


def build(cfg):
    # The host's second-floor gallery and the campus are now seen through
    # real openings. Keep only interior detail and the reusable desk here.
    m = Batch('LOD0_Class14_Shell')
    fixtures(m, cfg)
    for s in (-1,1):
        side(m, cfg, s)
    m.flush()
    desk()
    return {'id':'class14','facing':'+Z','width':cfg['width'],'length':cfg['length'],
            'height':cfg['height'],'campus':cfg['campus']}
