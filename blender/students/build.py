"""Adapt two CC0 anime bases in Blender. The client loads the resulting
quantized point lists directly into its shared, articulated uniform meshes."""
import hashlib
import json
import math
from pathlib import Path
import sys
import bpy
import bmesh

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(HERE))
SOURCES = json.loads((HERE / 'sources.json').read_text())
DIRECTORY = ROOT / 'references/others/anime-bases'
OUT = ROOT / 'data/students'


def load(record):
    source = DIRECTORY / record['file']
    if hashlib.sha256(source.read_bytes()).hexdigest() != record['sha256']:
        raise ValueError('Unexpected source contents: ' + source.name)
    # Read only a Mesh datablock. No imported logic, objects, rig or materials.
    with bpy.data.libraries.load(str(source), link=False) as (src, dst):
        dst.meshes = [record['mesh']['object']]
    m = dst.meshes[0]
    assert len(m.vertices) == record['mesh']['vertices']
    return [list(v.co) for v in m.vertices], [list(p.vertices) for p in m.polygons]


def display(name, vertices, faces, x, src):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.validate()
    mesh.update()
    ob = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(ob)
    ob['source'] = src
    ob.location.x = x
    for f in mesh.polygons:
        f.use_smooth = True
    return ob


def rounded(v):
    return [round(n, 5) for n in v]


def clamp(n):
    return max(0., min(1., n))


def reshape(v, female):
    # Mesh space in the 2010/11 models is X right, -Y front, Z up.
    # Align the two eye lines and the chin to the shared head socket.
    x, side, h = v
    y = (h - 4.91) * .098
    if h > 6.05:
        y = .11172 + (h - 6.05) * .074
    x *= .105 if female else .108
    z = -.088 * side - .011
    # These models have open sockets and a modeled mouth. Blend the facial
    # plane into the curved animated eye and lip surfaces without flattening
    # the cheek, ear, chin or temporal silhouettes.
    rim = .121 - 3.64 * x*x - 129 * x**4
    edge = clamp((-side - .38) / .37) * clamp((.111 - abs(x)) / .024)
    # Preserve the side profile between the eye and lip overlays. A shorter
    # falloff underneath leaves a visible alar plane after decimation. The
    # two source meshes sample different points near the centre of the tip.
    rise = y - .078
    tip = math.exp(-((x/.0125)**2 + (rise/(.011 if rise > 0 else .007))**2))
    bridge = math.exp(-((x/.008)**2 + ((y-.095)/.017)**2))
    cheek = rim - max(0., .048-y)**2 * 9 - max(0., y-.137)**2 * 2.8
    cheek += (.016 if female else .022) * tip + .0072 * bridge
    edge *= clamp((.207 - y) / .044) * clamp((y + .001) / .032)
    z = z * (1 - edge) + cheek * edge
    # Behind the mandible, blend the cut neck loop into the uniform collar.
    throat=clamp((.038-y)/.026)*clamp((.052-z)/.044)
    x*=1-.59*throat
    z*=1-.48*throat
    # The cut neck loop retains several pointed vertices below the jaw.
    # Fair its underside from chin to nape, keeping the chin and ears intact.
    blend = clamp((.065 - abs(x)) / .013) * clamp((.06 - z) / .033)
    blend *= clamp((.060 + z) / .013) * clamp((.045 - y) / .012)
    jaw = .011 - .205*z + .014*(x/.048)**2
    y += blend * (jaw-y)
    # Keep room under the shortest fringe even where the coarse crown has
    # straight edges. The brow and eye landmarks stay fixed.
    if y>.144:
        r=math.sqrt(max(.0001,1-((y-.15)/.128)**2))
        factor=min(1,r/math.hypot(x/.115,(z+.007)/.124))
        f=1-(1-factor)*clamp((y-.144)/.033)
        x*=f
        z=(z+.007)*f-.007
    return (x, -z, y)


def head(verts, faces, female):
    keep = [i for i, (_,_,h) in enumerate(verts) if h >= 4.902]
    idx = {old:i for i,old in enumerate(keep)}
    coords = [reshape(verts[i], female) for i in keep]
    polys = [[idx[k] for k in f] for f in faces if all(k in idx for k in f)]
    m = bpy.data.meshes.new('cut')
    m.from_pydata(coords, [], polys)
    bm = bmesh.new()
    bm.from_mesh(m)
    bpy.data.meshes.remove(m)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary])
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=.00018)
    bmesh.ops.triangulate(bm, faces=list(bm.faces), quad_method='BEAUTY',ngon_method='BEAUTY')
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.verts.index_update()
    result = [list(v.co) for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces]
    bm.free()
    return result


def leg_profile(verts, faces, female):
    # Sample the right leg across the actual model. Use the same 10-section
    # trouser pattern on both builds, adding room at knees and ankles.
    widths = []
    for h in [-8.12,-7.67,-7.1,-6.03,-5.08,-4.36,-3.58,-2.5,-1.72,-1.23]:
        if female:
            h *= 1.092
        cut = []
        for poly in faces:
            for a, b in zip(poly, poly[1:]+poly[:1]):
                x,y,z = verts[a]
                xx,yy,zz = verts[b]
                if x>0 and z<=h<zz:
                    t=(h-z)/(zz-z)
                    cut.append((x+(xx-x)*t, y+(yy-y)*t))
        raw = [(max(q)-min(q))*.05 for q in zip(*cut)]
        widths.append(rounded([min(.091, max(.053, r+.017)) for r in raw]))
    return widths


def pack(verts, faces):
    # 0.01 mm signed coordinates, followed by triangle indices. Pure rotation
    # from Blender to Y-up retains face winding.
    return {'p':[int(round(n*100000)) for x,y,z in verts for n in (x,z,-y)],
            'i':[i for f in faces for i in f]}


def reduced(ob, ratio, name, x, src):
    dec=ob.modifiers.new(name,'DECIMATE')
    dec.ratio=ratio
    bpy.context.view_layer.update()
    coarse=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    coarse.calc_loop_triangles()
    lv=[list(k.co) for k in coarse.vertices]
    if name.startswith(('LOD1_', 'LOD2_')):
        # Edge collapse can move the nose's central vertex past the LOD0
        # silhouette. Limit that overshoot without changing the edge count.
        for p in lv:
            if abs(p[0]) < .02 and .062 < p[2] < .11:
                p[1] = max(-.1375, p[1])
    lt=[list(k.vertices) for k in coarse.loop_triangles]
    ob.modifiers.remove(dec)
    display(name,lv,lt,x,src)
    return pack(lv,lt)


def run():
    from hands import hands
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    output={}
    for n,source in enumerate(SOURCES):
        key = 'female' if n else 'male'
        v,f = load(source)
        h,tri = head(v,f,n==1)
        ob=display('LOD0_'+key,h,tri,n*.32,source['source'])
        output[key]=pack(h,tri)
        output[key]['leg']=leg_profile(v,f,n==1)
        output[key+'Low']=reduced(ob,.46,'LOD1_'+key,n*.32+.72,source['source'])
        output[key+'Far']=reduced(ob,.194,'LOD2_'+key,n*.32+1.44,source['source'])
        if n==0:
            for i,(gesture,piece) in enumerate(hands(v,f).items()):
                pts=[(x,-z,y) for x,y,z in piece['v']]
                palm=display('PROP_'+gesture,pts,piece['f'],i*.156,source['source'])
                palm.location.z=-.21
                output[gesture+'Low']=reduced(palm,.235,'LOD1_'+gesture,i*.156+.72,source['source'])
                bpy.data.objects['LOD1_'+gesture].location.z=-.21
                output[gesture+'Far']=reduced(palm,.138,'LOD2_'+gesture,i*.156+1.44,source['source'])
                bpy.data.objects['LOD2_'+gesture].location.z=-.21
                palm.data.calc_loop_triangles()
                output[gesture]=pack(pts,[list(t.vertices) for t in palm.data.loop_triangles])
    # The three high-detail hand poses all retain identical face indices.
    for k in ('grip','hold'):
        assert output[k]['i']==output['relaxed']['i']
    for k,m in output.items():
        print(k,len(m['p'])//3,'vertices',len(m['i'])//3,'triangles',flush=True)
        assert len(m['p'])%3==len(m['i'])%3==0 and 0<=min(m['i'])<=max(m['i'])<len(m['p'])//3
    for k in ('grip','hold'):
        del output[k]['i']
    projects=ROOT/'blender/projects'
    projects.mkdir(exist_ok=True, parents=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(projects/'student-parts.blend'),compress=True)
    OUT.mkdir(exist_ok=True,parents=True)
    (OUT/'parts.json').write_text(json.dumps(output,separators=(',',':'))+'\n')

if __name__=='__main__':
    run()
