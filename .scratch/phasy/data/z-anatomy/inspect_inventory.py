import json, re

d = json.load(open(r'c:\projects\Phasy\.scratch\phasy\data\z-anatomy\inventory.json', encoding='utf-8'))

def count_all(node):
    return node['direct_meshes'] + sum(count_all(c) for c in node['children'])

def show(node, indent=0, max_depth=3):
    tot = count_all(node)
    if tot == 0:
        return
    sample = f" e.g. {node['sample_meshes'][:3]}" if node['sample_meshes'] and indent >= 1 else ""
    print('  ' * indent + f"{node['name']} (direct={node['direct_meshes']}, total={tot}){sample}")
    if indent < max_depth:
        for c in node['children']:
            show(c, indent + 1, max_depth)

print("=== COLLECTION TREE (depth<=3) ===")
show(d['collection_tree'], 0, 3)

print("\n=== SKIN / BODY / INTEGUMENT SEARCH ===")
for m in d['meshes']:
    if re.search(r'skin|body|integument|envelope|surface|contour|silhouette|hair|ear|nose|eye', m['name'], re.I):
        if any(re.search(r'skin|integument|body|surface|envelope|contour|silhouette', c, re.I) for c in m['cols']) or re.search(r'skin|body|envelope|silhouette|integument', m['name'], re.I):
            print(f"  {m['name']} | verts={m['verts']} polys={m['polys']} | cols={m['cols']}")

print("\n=== SAFETY VESSELS / NERVES / KIDNEY SEARCH ===")
for m in d['meshes']:
    if re.search(r'carotid|jugular|subclavian|brachial plexus|sciatic|vertebral artery|kidney|renal|femoral artery|femoral nerve|facial nerve|trigeminal|suprascapular', m['name'], re.I):
        if m['polys'] > 1:
            print(f"  {m['name']} | polys={m['polys']} | cols={m['cols']}")
