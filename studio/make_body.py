"""Create the Flex figure: a neutral, athletic male body (MPFB / MakeHuman, CC0 assets) with a rig. Saves body.blend."""
import bpy, sys
out = sys.argv[sys.argv.index("--") + 1]
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
from bl_ext.user_default.mpfb.services.humanservice import HumanService
from bl_ext.user_default.mpfb.services.targetservice import TargetService
macro = {"gender": 1.0, "age": 0.5, "muscle": 0.68, "weight": 0.42, "proportions": 0.75, "height": 0.55, "cupsize": 0.5, "firmness": 0.5,
         "race": {"asian": 0.2, "caucasian": 0.6, "african": 0.2}}
body = HumanService.create_human(mask_helpers=True, detailed_helpers=True, extra_vertex_groups=True, feet_on_ground=True, scale=0.1, macro_detail_dict=macro)
rig = HumanService.add_builtin_rig(body, "default")
body.name = "Body"; rig.name = "Rig"
print("BODY verts", len(body.data.vertices), "groups", len(body.vertex_groups), "keys", len(body.data.shape_keys.key_blocks) if body.data.shape_keys else 0)
print("MODS", [(m.name, m.type) for m in body.modifiers])
print("DIM", tuple(round(d, 3) for d in body.dimensions))
print("BONES", len(rig.data.bones))
for b in rig.data.bones:
    if not any(k in b.name for k in ("finger", "toe", "oculi", "orbicularis", "oris", "levator", "tongue", "jaw", "temporalis", "risorius", "special", "metacarpal", "eye")):
        print("B", b.name, "|", b.parent.name if b.parent else "-", "|", tuple(round(v, 3) for v in b.head_local), tuple(round(v, 3) for v in b.tail_local))
print("GROUPS", [g.name for g in body.vertex_groups if not any(k in g.name for k in ("finger", "toe", "joint"))][:200])
bpy.ops.wm.save_as_mainfile(filepath=out)
