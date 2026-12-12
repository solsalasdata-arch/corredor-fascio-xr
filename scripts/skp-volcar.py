import sketchup, json
m = sketchup.Model.from_file("p.skp")
def mat(x):
    try: return x.name if x is not None else None
    except Exception: return None
def tr(t):
    try: return [list(r) for r in t]
    except Exception: return repr(t)
def ents(e, depth=0):
    out = {"faces": [], "groups": [], "instances": []}
    for f in e.faces:
        vs, tris, uvs = f.tessfaces
        out["faces"].append({"m": mat(f.material), "v": [list(v) for v in vs], "t": [list(t) for t in tris]})
    for g in e.groups:
        out["groups"].append({"name": g.name, "m": mat(g.material), "hidden": g.hidden, "layer": g.layer.name if g.layer else None, "xf": tr(g.transform), "e": ents(g.entities, depth+1)})
    for i in e.instances:
        d = i.definition
        out["instances"].append({"name": i.name, "def": d.name, "m": mat(i.material), "hidden": i.hidden, "layer": i.layer.name if i.layer else None, "xf": tr(i.transform), "e": ents(d.entities, depth+1)})
    return out
mats = []
for x in m.materials:
    mats.append({"name": x.name, "color": list(x.color), "opacity": x.opacity, "tex": x.texture.name if x.texture else None})
json.dump({"api": sketchup.get_API_version(), "materials": mats, "layers": [(l.name, l.visible) for l in m.layers], "root": ents(m.entities)}, open("dump.json", "w"))
print("OK", len(mats))
