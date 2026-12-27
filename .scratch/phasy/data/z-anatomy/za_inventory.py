"""Inventory all collections and mesh objects in Z-Anatomy Startup.blend."""
import bpy, json, os

OUT = r"c:\projects\Phasy\.scratch\phasy\data\z-anatomy\inventory.json"

def walk_col(col, path=""):
    cur = f"{path}/{col.name}" if path else col.name
    mesh_objs = [o.name for o in col.objects if o.type == 'MESH']
    children = [walk_col(c, cur) for c in col.children]
    return {
        "name": col.name,
        "path": cur,
        "direct_meshes": len(mesh_objs),
        "sample_meshes": mesh_objs[:10],
        "children": children,
    }

col_paths = {}
def map_obj_cols(col, path=""):
    cur = f"{path}/{col.name}" if path else col.name
    for o in col.objects:
        if o.type == 'MESH':
            col_paths.setdefault(o.name, []).append(cur)
    for c in col.children:
        map_obj_cols(c, cur)

tree = walk_col(bpy.context.scene.collection)
map_obj_cols(bpy.context.scene.collection)

meshes = []
for o in bpy.data.objects:
    if o.type != 'MESH':
        continue
    me = o.data
    meshes.append({
        "name": o.name,
        "verts": len(me.vertices),
        "polys": len(me.polygons),
        "cols": col_paths.get(o.name, [c.name for c in o.users_collection]),
        "det_neg": o.matrix_world.determinant() < 0,
        "hide_viewport": o.hide_viewport,
    })

meshes.sort(key=lambda x: x["name"])
data = {
    "unit_system": bpy.context.scene.unit_settings.system,
    "scale_length": bpy.context.scene.unit_settings.scale_length,
    "n_mesh_objects": len(meshes),
    "collection_tree": tree,
    "meshes": meshes,
}
with open(OUT, "w", encoding="utf-8") as f:
    json.dump(data, f, indent=1, ensure_ascii=False)
print("INVENTORY_DONE", len(meshes))
