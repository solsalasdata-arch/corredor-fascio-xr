"""Convierte el volcado del modelo de la arquitecta (PARADA 3D.skp) en src/three/modulos/paradaSkp.ts.

El volcado (dump.json) se genera con scripts/skp-volcar.py, que lee el .skp con el SDK oficial de
SketchUp (SketchUpAPI.dll del complemento RedHaloStudio/Sketchup_Importer, bajo Python de Windows / Wine).
Uso: python3 scripts/skp-a-ts.py dump.json
"""
import json, sys
import numpy as np

d = json.load(open(sys.argv[1]))
CLAVE = {'Metal_06_1K': 'metal', 'Glass_Safety_01': 'vidrio', 'Plywood_01_1K': 'madera', None: 'panel'}
tris = []

def walk(e, X, inh):
    for f in e['faces']:
        v = np.array(f['v'])
        w = (X @ np.c_[v, np.ones(len(v))].T).T[:, :3]
        for t in f['t']:
            tris.append((w[t], f['m'] or inh))
    for k in ('groups', 'instances'):
        for g in e[k]:
            if g.get('def') == 'ThomThom':  # figura humana de biblioteca: no va al 3D
                continue
            walk(g['e'], X @ np.array(g['xf']), g['m'] or inh)

walk(d['root'], np.eye(4), None)
# Dos variantes en el archivo: A (con cerramiento lateral) y B (con paño de información).
VARIANTES = {'A': 446.366, 'B': 455.205}
Y0 = 169.266
out = {}
for nombre, x0 in VARIANTES.items():
    partes = {}
    for t, m in tris:
        if not (x0 - 1 < t[:, 0].mean() < x0 + 4):
            continue
        # SketchUp (x, y, z arriba; calle hacia -y) -> three (X, Y arriba, Z; calle hacia -Z), centrado en el bastidor.
        p = np.c_[-(t[:, 0] - x0 - 1.25), t[:, 2], t[:, 1] - Y0 - 0.04]
        partes.setdefault(CLAVE[m], []).extend(np.round(p, 4).flatten().tolist())
    out[nombre] = partes
    print(nombre, {k: len(v) // 9 for k, v in partes.items()})

with open('src/three/modulos/paradaSkp.ts', 'w') as f:
    f.write('// Generado por scripts/skp-a-ts.py a partir de PARADA 3D.skp (modelo de la arquitecta). No editar a mano.\n')
    f.write('// Triángulos en metros, por material; origen al pie del centro del bastidor trasero, calle hacia -Z.\n')
    f.write("export type ParteSkp = 'metal' | 'vidrio' | 'madera' | 'panel';\n")
    f.write('export const paradaSkp: Record<\'A\' | \'B\', Partial<Record<ParteSkp, number[]>>> = ')
    f.write(json.dumps(out, separators=(',', ':')).replace('.0,', ',').replace('.0]', ']'))
    f.write(';\n')
