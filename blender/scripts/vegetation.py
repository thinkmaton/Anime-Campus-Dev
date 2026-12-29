"""A branching trunk prototype. Leaf clusters are GPU instances in the game."""
import math
import random
from architecture import Batch

def trunk(cfg):
    tree = Batch('ENV_trunk')
    rng = random.Random(cfg['seed'])
    r = cfg['trunkRadius']
    def stem(p, q, bottom, top):
        count = 7
        points = [(x+math.cos(i*math.tau/count)*radius,y,z+math.sin(i*math.tau/count)*radius)
                  for x,y,z,radius in [(*p,bottom), (*q,top)] for i in range(count)]
        faces = [(i,i+count,count+(i+1)%count,(i+1)%count) for i in range(count)]
        tree.shape(points, faces, '#78594a',[.8,.7,.65,.8,1.07,1.32,1.04]*2)
    stem((0,0,0),(.04,.42,0),r*1.55,r)
    stem((.04,.42,0),(-.1,2.33,.14),r,r*.81)
    stem((-.1,2.33,.14),(.21,5.6,-.23),r*.81,r*.29)
    for i in range(7):
        a = i*2.399
        x,z = math.cos(a),math.sin(a)
        y = 2.2 + i*.32
        tip = (1.03*x,y+.92,1.03*z)
        stem((-.065+(y-2.2)*.09,y,.14-(y-2.2)*.12),tip,.136,.094)
        stem(tip,(2.22*x,y+2.2+rng.random(),2.22*z),.094,.02)
        stem(tip,(x-z*.78,y+1.94,z+x*.78),.08,.016)
    tree.flush()
    return {'radius':r}
