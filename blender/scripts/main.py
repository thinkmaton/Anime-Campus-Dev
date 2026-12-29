"""Blender 4.5 LTS. One scene, one asset and one LOD at any given time."""
from pathlib import Path
import sys
import json
import bpy

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(HERE))
from buildings import build
from export import export_level

def run():
    args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    records = json.loads((ROOT / 'data/buildings.json').read_text())
    targets = {b['id']: b for b in records}
    room = json.loads((ROOT / 'data/class14.json').read_text())
    targets[room['campus']['building']]['class14'] = room
    for ident in (args or list(targets) + ['flora', 'class14']):
        for level in (range(1) if ident in ('flora', 'class14') else range(4)):
            bpy.ops.wm.read_factory_settings(use_empty=True)
            bpy.context.preferences.filepaths.save_version = 0
            if ident == 'flora':
                from vegetation import trunk
                meta = trunk(json.loads((ROOT / 'data/vegetation.json').read_text()))
            elif ident == 'class14':
                from memories.room import build as classroom
                meta = classroom(room)
            else:
                meta = build(targets[ident], level)
            export_level(ROOT, ident, level, meta)
    bpy.ops.wm.read_factory_settings(use_empty=True)

run()
