import json
import bpy

def export_level(root, ident, level, meta):
    raw = root / 'blender/generated'
    projects = root / 'blender/projects'
    out = root / 'public/assets/models'
    for d in [raw, projects, out]:
        d.mkdir(exist_ok=True, parents=True)
    bpy.context.view_layer.update()
    if level == 0:
        (out / (ident+'.json')).write_text(json.dumps(meta, ensure_ascii=False, separators=(',',':')))
        bpy.ops.wm.save_as_mainfile(filepath=str(projects / (ident+'.blend')), compress=True)
    for obj in bpy.context.scene.objects:
        obj.select_set(obj.type == 'MESH' and not obj.name.startswith('COL_'))
    bpy.ops.export_scene.gltf(
        filepath=str(raw / f'{ident}-{level}.glb'), export_format='GLB',
        export_yup=True, use_selection=True, export_vertex_color='ACTIVE',
        export_all_vertex_colors=False, export_animations=False, export_cameras=False,
        export_texcoords=True, export_normals=True)
