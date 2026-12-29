"""Small architectural mesh builder. Input is in metres in game coordinates.

Batch by purpose and material. Keep UVs in metres and bake dirt/occlusion tint
into the vertex colours. The Blender file and GLB use the same two materials.
"""
from functools import lru_cache
from math import sqrt

import bpy


@lru_cache(maxsize=512)
def linear(col):
    """Hex sRGB to linear RGBA."""
    rgb = [int(col[k:k + 2], 16) / 255 for k in (1, 3, 5)]
    return tuple((v / 12.92 if v < 0.04045 else ((v + .055) / 1.055) ** 2.4)
                 for v in rgb) + (1.,)


def tone(col, value):
    c = linear(col) if isinstance(col, str) else col
    return tuple(min(1., v * value) for v in c[:3]) + (1.,)


def blender(point):
    x, y, z = point
    return (x, -z, y)


def material(name):
    m = bpy.data.materials.get(name)
    if m is None:
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        m.use_backface_culling = True
        bsdf = m.node_tree.nodes.get('Principled BSDF')
        bsdf.inputs['Roughness'].default_value = .26 if name == 'Glass' else .85
        # Leave baseColorFactor white, glTF multiplies by COLOR_0.
        bsdf.inputs['Base Color'].default_value = (1., 1., 1., 1.)
        colour = m.node_tree.nodes.new('ShaderNodeVertexColor')
        colour.layer_name = 'Pigment'
        m.node_tree.links.new(colour.outputs['Color'], bsdf.inputs['Base Color'])
    return m


class Batch:
    def __init__(self, name, pivot=(0., 0., 0.)):
        self.name = name
        self.pivot = pivot
        self.verts, self.faces, self.rgba, self.glass = [], [], [], []

    def shape(self, points, polys, colour, shades=None, glass=False):
        start = len(self.verts)
        self.verts.extend(map(blender, points))
        self.faces.extend(tuple(start + k for k in f) for f in polys)
        self.glass.extend([glass] * len(polys))
        c = linear(colour) if isinstance(colour, str) else colour
        self.rgba.extend([c] * len(points) if shades is None else [tone(c, s) for s in shades])

    def box(self, x, y, z, w, h, d, c, *, glass=False, shade=None, omit=''):
        """shade = (bottom, top), omit any of front(+Z), back, left, right, top, base."""
        if min(w, h, d) <= 0:
            raise ValueError(f'Invalid dimensions {w,h,d} at {x,y,z}')
        a, b = x - w / 2, x + w / 2
        l, t = y - h / 2, y + h / 2
        f, r = z + d / 2, z - d / 2
        faces = ((0, 1, 2, 3), (5, 4, 7, 6), (4, 0, 3, 7),
                 (1, 5, 6, 2), (3, 2, 6, 7), (4, 5, 1, 0))
        if omit:
            names = ('front', 'back', 'left', 'right', 'top', 'base')
            faces = [face for face, name in zip(faces, names) if name not in omit]
        weights = (shade[0], shade[0], shade[1], shade[1]) * 2 if shade else None
        self.shape([(a,l,f), (b,l,f), (b,t,f), (a,t,f),
                    (a,l,r), (b,l,r), (b,t,r), (a,t,r)], faces, c, weights, glass)

    def beam(self, p, q, w, h, c, closed=True):
        """A rectangular section along p to q. w is horizontal, h normal to the slope."""
        a, b, d = (v - u for u, v in zip(p, q))
        length = sqrt(a * a + b * b + d * d)
        span = sqrt(a * a + d * d)
        if span < 1.e-7:
            self.box(p[0], (p[1] + q[1]) * .5, p[2], w, length, h, c)
            return
        side = (d / span, 0., -a / span)
        up = (-a * b / span / length, span / length, -d * b / span / length)
        corners = [tuple(u + v * i * w * .5 + k * j * h * .5
                         for u, v, k in zip(origin, side, up))
                   for origin in (q, p) for i, j in ((-1,-1), (1,-1), (1,1), (-1,1))]
        faces = [(4,0,3,7), (1,5,6,2), (3,2,6,7), (4,5,1,0)]
        if closed:
            faces.extend(((0,1,2,3), (5,4,7,6)))
        self.shape(corners, faces, c)

    def flush(self):
        if not self.faces:
            return
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.verts, [], self.faces)
        mesh.update()
        mesh.materials.append(material('Stone'))
        if any(self.glass):
            mesh.materials.append(material('Glass'))
            mesh.polygons.foreach_set('material_index', [int(g) for g in self.glass])
        colors = mesh.color_attributes.new(name='Pigment', type='FLOAT_COLOR', domain='POINT')
        colors.data.foreach_set('color', [v for rgba in self.rgba for v in rgba])
        mesh.color_attributes.active_color_index = 0
        uv_data = [0.] * (2 * len(mesh.loops))
        for face in mesh.polygons:
            normal = face.normal
            axis = max(range(3), key=lambda i: abs(normal[i]))
            u, v = ((1, 2), (0, 2), (0, 1))[axis]
            for corner in face.loop_indices:
                point = self.verts[mesh.loops[corner].vertex_index]
                uv_data[corner * 2] = point[u]
                uv_data[corner * 2 + 1] = point[v]
        uv = mesh.uv_layers.new(name='Metres', do_init=False)
        uv.data.foreach_set('uv', uv_data)
        ob = bpy.data.objects.new(self.name, mesh)
        ob.location = blender(self.pivot)
        bpy.context.collection.objects.link(ob)
        return ob


class Architecture(Batch):
    def __init__(self, config, lod):
        super().__init__(f"LOD{lod}_{config['id']}")
        self.b = config
        self.lod = lod
        self.width, self.depth = config['length'], config['width']
        self.floor, self.n = config['floorHeight'], config['floors']
        self.wall = config['wall']
        self.tiles = config['roof']['color']
        self.bays = config['windows']['bays']
        self.bay = self.width / self.bays
        self.meta = {k: [] for k in ('boxes', 'ramps', 'doors', 'signs')}
        self.interior = Batch(f"LOD{lod}_Interior_{config['id']}")
        self.extras = []

    def block(self, x, y, z, w, h, d):
        if self.lod == 0:
            if min(w, h, d) <= 0:
                raise ValueError(f'Bad collider {x,y,z,w,h,d}')
            self.meta['boxes'].append(dict(x=x, y=y, z=z, w=w, h=h, d=d))

    def sign(self, x, y, z, w, h, text, bg='#962e25', fg='#ffdc7a'):
        self.meta['signs'].append(dict(x=x, y=y, z=z, w=w, h=h, text=text, bg=bg, fg=fg))

    def finish(self):
        self.flush()
        self.interior.flush()
        for extra in self.extras:
            extra.flush()
        return self.meta
