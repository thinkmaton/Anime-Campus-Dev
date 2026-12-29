"""One flight up to the first gallery. Stairs render as treads, physics uses a ramp."""
from math import ceil


def stairs(a, x, front):
    run_top = -a.depth * .5 + 2.46
    run_base = front - .31
    run = run_base - run_top
    if run < 3.4:
        raise ValueError(f"Open building {a.b['id']} too shallow for stair flight")
    width = a.bay - .32
    rise = a.floor
    treads = ceil(rise / .177)
    a.meta['ramps'].append(dict(x=x, z=run_top + run / 2, w=width,
                                d=run, **{'from': rise + .045, 'to': .045, 'axis': 'z'}))
    m = a.interior
    for i in range(treads):
        height = (i + 1) * rise / treads
        center = run_base - (i + .5) * run / treads
        m.box(x, height / 2 + .045, center, width, height, run / treads, '#c9baa2',
              omit='back base left right')
        m.box(x, height + .037, center + run * .42 / treads, width, .022, .047,
              '#9c8773', omit='base')
    for side in (-1, 1):
        sx = x + side * (width / 2 - .088)
        m.beam((sx, .968 + rise, run_top), (sx, .968, run_base), .088, .079, '#96542f')
        for k in range(8):
            t = k / 7
            m.box(sx, (1 - t) * rise + .512, run_top + run * t, .063, .91, .064, '#526272')
        a.block(sx, rise, run_top + run * .5, .107, rise * 2, run)
    # Rail across the high end of the stair opening, above the foot of the flight.
    m.box(x, rise + .999, run_base, width, .09, .09, '#925537')
    for i in range(13):
        m.box(x - width / 2 + width * i / 12, rise + .53, run_base, .042, .952, .04, '#625b53')
    a.block(x, rise + .53, run_base, width, .99, .096)
    return run_top, run_base, width


def slab(a, y, left, right, back, front):
    region = (left + right) / 2, y - .078, (back + front) / 2, right - left, .246, front - back
    # Recess the slab inside the brick envelope. The collision surface still
    # reaches the walls, but coplanar end faces cannot flicker through the facade.
    left, right = max(left, -.5 * a.width + .034), min(right, .5 * a.width - .034)
    back, front = max(back, -.5 * a.depth + .034), min(front, .5 * a.depth - .034)
    a.box((left + right) / 2, y - .078, (back + front) / 2, right - left,
          .246, front - back, '#ead6b9', shade=(.76, 1.), omit='base' if y == 0 else '')
    if y <= a.floor:
        a.block(*region)


def floors(a, stair_x, front):
    left, right = -a.width / 2, a.width / 2
    back, edge = -a.depth / 2, a.depth / 2
    slab(a, 0, left, right, back, edge)
    top, base, width = stairs(a, stair_x, front)
    lo, hi = stair_x - width / 2, stair_x + width / 2
    slab(a, a.floor, left, lo, back, edge)
    slab(a, a.floor, hi, right, back, edge)
    slab(a, a.floor, lo, hi, back, top)
    slab(a, a.floor, lo, hi, base, edge)
    slab(a, a.floor * 2, left, right, back, edge)
    # Ceiling collider is useful if the upper gallery can be jumped in.
    a.block(0, a.floor * 2 - .078, 0, a.width, .246, a.depth)


def stairwell(a, center, front):
    stair_x = center + 2 * a.bay
    floors(a, stair_x, front)
    rear = -a.depth * .5 + .175
    span = front - rear
    for level, walls in enumerate(((-1.5, 1.5, 2.5), (.5, 2.5))):
        for wall in walls:
            x = center + a.bay * wall
            area = x, a.floor * (level + .5), (front + rear) / 2, .185, a.floor, span
            a.box(*area, '#f0dcb6')
            a.block(*area)
    divider_z = rear + 2.08
    area = stair_x - a.bay / 2, 1.5 * a.floor, (front + divider_z) / 2, .14, a.floor, front - divider_z
    a.box(*area, '#e2d3ba')
    a.block(*area)
