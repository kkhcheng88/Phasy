"""List all CURVE and MESH objects in Cardiovascular, Nervous, Visceral, and Regions/Skin."""
import bpy, json

OUT = r"c:\projects\Phasy\.scratch\phasy\data\z-anatomy\inventory_all_types.json"

type_counts = {}
curves_and_skin = []
for o in bpy.data.objects:
    type_counts[o.type] = type_counts.get(o.type, 0) + 1
    cols = [c.name for c in o.users_collection]
    if o.type in ('CURVE', 'SURFACE', 'META') or any(k in ' '.join(cols).lower() for k in ('region', 'skin', 'integument', 'cardio', 'nervous', 'urinary')):
        if o.type in ('MESH', 'CURVE', 'SURFACE'):
            curves_and_skin.append({
                'name': o.name,
                'type': o.type,
                'cols': cols[:5],
                'verts_or_splines': len(o.data.vertices) if o.type == 'MESH' else len(o.data.splines) if o.type == 'CURVE' else 0,
                'polys': len(o.data.polygons) if o.type == 'MESH' else 0,
                'hide_viewport': o.hide_viewport,
            })

with open(OUT, 'w', encoding='utf-8') as f:
    json.dump({'type_counts': type_counts, 'items': curves_and_skin}, f, indent=1, ensure_ascii=False)
print('ALL_TYPES_DONE', type_counts, len(curves_and_skin))
