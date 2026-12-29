"""Collision proxies are easy to inspect in Blender and excluded from exported GLBs."""
from architecture import Batch


def proxies(a):
    boxes = Batch(f"COL_{a.b['id']}")
    for box in a.meta['boxes']:
        boxes.box(**box, c='#ee8772')
    for ramp in a.meta['ramps']:
        x, z, w, d = (ramp[k] for k in ('x', 'z', 'w', 'd'))
        dx, dz, width = (w / 2, 0., d) if ramp['axis'] == 'x' else (0., d / 2, w)
        boxes.beam((x - dx, ramp['from'] - .04, z - dz),
                   (x + dx, ramp['to'] - .04, z + dz), width, .08, '#66eeee')
    ob = boxes.flush()
    if ob is not None:
        ob.display_type = 'WIRE'
        ob.hide_render = True
        ob.hide_set(True)
