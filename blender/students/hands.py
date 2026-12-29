"""Retarget the CC0 adrix89 Mesh.000 left hand. All authoring is in mm."""
from math import cos, sin, sqrt

# Original wrist loop and successive cross sections distal to the knuckles.
_WRIST = (770, 772, 768, 766, 764, 762, 760, 1168)
_DIGITS = (
    ((996, 986, 988, 994), (1044, 1046, 1038, 1040), (1048, 1042, 1036, 1056),
     (1000, 1050, 1054, 998), (992, 1052, 1058, 990)),
    ((1028, 1032, 980, 978), (1128, 1130, 1122, 1120), (1064, 1126, 1124, 1070),
     (974, 1062, 1066, 970), (976, 1060, 1068, 972)),
    ((1110, 1112, 1118, 1114), (1074, 1108, 1116, 1082),
     (968, 1072, 1078, 966), (956, 1076, 1080, 958)),
    ((1100, 1096, 1104, 1106), (1088, 1098, 1102, 1094),
     (936, 1084, 1092, 930), (934, 1086, 1090, 932)),
)
_THUMB = (1154, 1152, 1156, 1148, 1146, 1150, 1158, 916, 1022, 1144, 1024, 918, 1200, 1026, 1206, 920,
          1136, 1202, 1138, 1132, 1142, 1208, 1204, 914, 1140, 1134, 898, 1016, 900, 1018, 1020)


def _dot(a, b):
    return sum(i * j for i, j in zip(a, b))


def _cross(a, b):
    return (a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0])


def _sub(a, b):
    return tuple(i - j for i, j in zip(a, b))


def _unit(a):
    r = sqrt(_dot(a, a))
    return tuple(i / r for i in a)


def _mean(vertices, ids):
    return tuple(sum(vertices[i][j] for i in ids) / len(ids) for j in range(3))


def _extract(vertices, faces):
    # Flood from the fingertips up to, but never across, the wrist ring.
    neighbors = {}
    for face in faces:
        for i, a in enumerate(face):
            neighbors.setdefault(a, set()).update((face[i-1], face[(i+1) % len(face)]))
    found, stack = set(_WRIST), [992]
    while stack:
        i = stack.pop()
        if i in found:
            continue
        found.add(i)
        stack.extend(neighbors[i] - found)
    if len(found) != 153:
        raise ValueError('Unexpected adrix89 male mesh topology at the wrist')
    ids = sorted(found)
    lookup = {i: j for j, i in enumerate(ids)}
    triangles = []
    for face in faces:
        if found.issuperset(face):
            for j in range(2, len(face)):
                triangles.append([lookup[a] for a in (face[0], face[j-1], face[j])])
    # Close the back of the wrist using the opposite winding of each boundary edge.
    boundary = {(i, j) for tri in triangles for i, j in zip(tri, tri[1:]+tri[:1])}
    cap = [lookup[i] for i in _WRIST]
    if (cap[0], cap[1]) in boundary:
        cap.reverse()
    triangles.extend([[cap[0], cap[i-1], cap[i]] for i in range(2, len(cap))])
    origin = _mean(vertices, _WRIST)
    forward = _unit(_sub(_mean(vertices, (988, 1034, 1032, 1030, 1028, 994)), origin))
    across = _sub(_mean(vertices, (940, 938, 946, 948)), _mean(vertices, (986, 988, 994, 996)))
    up = _unit(_cross(forward, across))
    right = _cross(up, forward)
    points = {}
    for i in ids:
        p = _sub(vertices[i], origin)
        x, y, z = (_dot(p, axis) for axis in (right, up, forward))
        points[i] = (84*(x-.151*z), 78*(y+.02), 74*z-47)
    return points, triangles


def _pose(points, mode, neighbors):
    out = dict(points)
    # Rotate the thumb towards the palm around the first metacarpal.
    origin = (-31, -13, -17)
    axis = _unit(_sub(_mean(points, (1016, 898, 900, 1020, 1018, 1134)), origin))
    thumb = {'relaxed':(-47, -11, 39), 'hold':(-46, -15, 39), 'grip':(-12, -34, 36)}[mode]
    direction = _unit(_sub(thumb, origin))
    cross = _cross(axis, direction)
    divisor = 1 + _dot(axis, direction)
    for i in _THUMB:
        p = _sub(points[i], origin)
        q = _cross(cross, p)
        t = _cross(cross, q)
        weight = min(1, max(0, (_dot(axis, p)-20)/28))
        out[i] = tuple(v + weight * (-.17*a + .83*(b+c/divisor))
                       for v, a, b, c in zip(points[i], p, q, t))

    # Articulate the original knuckle loops around a new curved centreline.
    # Phalanx lengths and fingertip taper are inherited from the source mesh.
    for finger, rings in enumerate(_DIGITS):
        centers = [_mean(points, r) for r in rings]
        xc, yc, zc = centers[0]
        for j, ring in enumerate(rings):
            phase = j/(len(rings)-1)
            a = {'relaxed':.035+phase*(.30+.054*finger),
                 'hold':.12+phase*(.55+.08*finger),
                 'grip':.76+phase*(2.1+.045*finger)}[mode]
            if j:
                step = sqrt(sum(d*d for d in _sub(centers[j], centers[j-1])))
                bend = (prev+a)/2
                yc -= step*sin(bend)
                zc += step*cos(bend)
            prev = a
            _, sy, sz = centers[j]
            spacing = .17 + .002 * (sz - centers[0][2])
            depth = min(1, 7.25 / max(abs(points[k][1] - sy) for k in ring))
            for i in ring:
                x, y, z = _sub(points[i], centers[j])
                # Reorient the cross-section, compensating for the original curled fingers.
                dy = y * depth
                dz = z*.38
                out[i] = (xc - spacing * (xc - 3) + 1.19 * x,
                          yc + dy*cos(a) - dz*sin(a),
                          zc + dy*sin(a) + dz*cos(a))
    # Relax the finger webs and distal joints while keeping the cuff fixed.
    for _ in range(2):
        out = {
            i: pos if i in _WRIST else tuple(.76*d + .24*e for d, e in zip(pos, _mean(out, neighbors[i])))
            for i, pos in out.items()
        }
    if mode == 'hold':
        # The left wrist rests just under the +Y bowl. Follow the base under the fingers.
        for i, (x, y, z) in out.items():
            out[i] = (x, y+max(0, min(1, (z+47)/54))*(10.4+.265*x), z)
    if mode == 'grip':
        # Bring the curled fingers around the pair of chopsticks. No wrist shift.
        for i, (x, y, z) in out.items():
            f = max(0, min(1, (z+47)/60))
            out[i] = (x+f*19, y+f*21, z-f*6)
    return [[round(k*.001, 7) for k in out[i]] for i in sorted(out)]


def hands(vertices, faces):
    """Three baked poses sharing one wrist-cut mesh. Game-space metres, fingers +Z."""
    points, triangles = _extract(vertices, faces)
    neighbors = {i: set() for i in points}
    ids = sorted(points)
    for t in triangles:
        for i, j in zip(t, t[1:]+t[:1]):
            neighbors[ids[i]].add(ids[j])
    return {mode: {'v': _pose(points, mode, neighbors), 'f': triangles}
            for mode in ('relaxed', 'hold', 'grip')}
