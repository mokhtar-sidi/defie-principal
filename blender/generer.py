"""
Génère les objets du musée.
  blender -b -P blender/generer.py -- --ids flacon,seringue [--apercu build/objets] [--sortie public/musee/objets]
Sans --ids : tous les objets déclarés dans blender/objets/*.py (dictionnaire OBJETS de chaque module).
Chaque objet : <sortie>/<id>.glb (Draco) ; avec --apercu : <apercu>/<id>.png. Affiche triangles et dimensions.
"""
import importlib
import os
import sys

ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
import kit  # noqa: E402

args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []


def opt(nom, defaut=None):
    return args[args.index(nom) + 1] if nom in args else defaut


racine = os.path.dirname(ICI)
sortie = os.path.join(racine, opt("--sortie", "public/musee/objets"))
apercu = opt("--apercu")
os.makedirs(sortie, exist_ok=True)
if apercu:
    apercu = os.path.join(racine, apercu)
    os.makedirs(apercu, exist_ok=True)

OBJETS = {}
for f in sorted(os.listdir(os.path.join(ICI, "objets"))):
    if f.endswith(".py") and not f.startswith("_"):
        mod = importlib.import_module(f"objets.{f[:-3]}")
        OBJETS.update(getattr(mod, "OBJETS", {}))

ids = opt("--ids", "").split(",") if opt("--ids") else sorted(OBJETS)
echecs = []
for i in ids:
    if i not in OBJETS:
        echecs.append(f"{i}: inconnu")
        continue
    kit.vider()
    kit._mats.clear()
    try:
        OBJETS[i]()
        dim = kit.poser_sur_origine()
        tri = kit.triangles()
        kit.exporter(os.path.join(sortie, f"{i}.glb"))
        ko = os.path.getsize(os.path.join(sortie, f"{i}.glb")) // 1024
        print(f"OBJET {i}: {tri} triangles, {dim.x:.3f} x {dim.y:.3f} x {dim.z:.3f} m, {ko} Ko")
        if apercu:
            kit.apercu(os.path.join(apercu, f"{i}.png"))
    except Exception as e:  # un objet raté n'arrête pas les autres
        import traceback

        traceback.print_exc()
        echecs.append(f"{i}: {e}")
print("ECHECS:", echecs if echecs else "aucun")
