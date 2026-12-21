"""Worn kits: chunky plate armour built onto an avatar's own body parts, so it follows every joint.

Scene script:  knight = S.actor("knight", avatar="jax", ...);  knight.worn = "knight"
The bake carries {"worn": {actor: kit}}; blender_render calls build(kit, rig, scene).

"knight": open-face helmet (the face stays visible for expressions) with a red plume, breastplate with a gold
crest, pauldrons, gauntlets, greaves and boots, and a kite shield on the front of the left arm.
The avatar's own hair and hats are removed so they don't poke through the helmet.
"""
import bpy
from mathutils import Vector

import sets as S

STEEL, STEEL2, DARK = "#b9c2d0", "#8b95a7", "#4b5563"
GOLD, RED, LEATHER = "#facc15", "#dc2626", "#5b3a1e"


def _mat(color, rough=0.32):
    return S.mat("armor_%s" % color.strip("#"), color, rough, 0.0, 0.6)


def _bb(ob):
    bb = [Vector(c) for c in ob.bound_box]
    lo = Vector((min(c.x for c in bb), min(c.y for c in bb), min(c.z for c in bb)))
    hi = Vector((max(c.x for c in bb), max(c.y for c in bb), max(c.z for c in bb)))
    return lo, hi


def _box(rig, part, lo, hi, color, rough=0.32, bevel=0.06):
    """A box from corner lo to corner hi in the part's own space, parented to the part."""
    ob = rig["parts"][part]
    c = (Vector(lo) + Vector(hi)) / 2
    size = Vector(hi) - Vector(lo)
    b = S.box("armor", (0, 0, 0), tuple(abs(v) for v in size), _mat(color, rough), bevel=min(bevel, min(abs(v) for v in size) * 0.3))
    b.parent = ob
    b.location = c
    if b.name not in rig["collection"].objects:
        rig["collection"].objects.link(b)
    return b


def knight(rig, scene):
    parts = rig["parts"]
    for ob in list(rig["collection"].objects):                 # hair / hats off (they would poke through)
        if ob.type == "MESH" and ob not in parts.values() and ob.parent is parts.get("Head"):
            bpy.data.objects.remove(ob, do_unlink=True)
    # ---------------------------------------------------------------- helmet (open face)
    lo, hi = _bb(parts["Head"])
    w, d, h = hi.x - lo.x, hi.y - lo.y, hi.z - lo.z
    g = 0.1
    _box(rig, "Head", (lo.x - g, lo.y - g, lo.z + h * 0.68), (hi.x + g, hi.y + g, hi.z + g), STEEL)             # cap
    _box(rig, "Head", (lo.x - g, lo.y - g, lo.z - 0.02), (hi.x + g, lo.y + d * 0.42, lo.z + h * 0.7), STEEL)   # back
    _box(rig, "Head", (lo.x - g - 0.02, lo.y - g - 0.02, lo.z + h * 0.66), (hi.x + g + 0.02, hi.y + g + 0.02, lo.z + h * 0.74), GOLD, 0.3)   # brow band
    cx = (lo.x + hi.x) / 2
    for i in range(5):                                                                                          # plume
        y = hi.y - d * 0.15 - i * d * 0.24
        top = hi.z + g + 0.75 - abs(i - 1.5) * 0.14
        _box(rig, "Head", (cx - 0.16, y - d * 0.13, hi.z + g - 0.02), (cx + 0.16, y + d * 0.13, top), RED, 0.6, 0.08)
    # ---------------------------------------------------------------- body
    lo, hi = _bb(parts["Torso"])
    h = hi.z - lo.z
    g = 0.07
    _box(rig, "Torso", (lo.x - g, lo.y - g, lo.z + h * 0.22), (hi.x + g, hi.y + g, hi.z + g * 0.5), STEEL)         # breastplate
    _box(rig, "Torso", (lo.x - g - 0.02, lo.y - g - 0.02, lo.z - 0.02), (hi.x + g + 0.02, hi.y + g + 0.02, lo.z + h * 0.24), LEATHER, 0.7)   # belt
    cx, cz = (lo.x + hi.x) / 2, lo.z + h * 0.62
    _box(rig, "Torso", (cx - 0.13, hi.y + g, cz - 0.5), (cx + 0.13, hi.y + g + 0.07, cz + 0.5), GOLD, 0.3, 0.02)   # crest: a cross
    _box(rig, "Torso", (cx - 0.42, hi.y + g, cz + 0.05), (cx + 0.42, hi.y + g + 0.07, cz + 0.3), GOLD, 0.3, 0.02)
    _box(rig, "Torso", (cx - 0.2, hi.y + g + 0.01, lo.z + h * 0.02), (cx + 0.2, hi.y + g + 0.09, lo.z + h * 0.2), GOLD, 0.3, 0.02)   # buckle
    for arm in ("Left Arm", "Right Arm"):
        lo, hi = _bb(parts[arm])
        h = hi.z - lo.z
        g = 0.06
        _box(rig, arm, (lo.x - g, lo.y - g, lo.z + h * 0.3), (hi.x + g, hi.y + g, hi.z - h * 0.02), STEEL2)        # sleeve
        _box(rig, arm, (lo.x - 0.2, lo.y - 0.2, hi.z - h * 0.3), (hi.x + 0.2, hi.y + 0.2, hi.z + 0.14), STEEL)     # pauldron
        _box(rig, arm, (lo.x - 0.22, lo.y - 0.22, hi.z - h * 0.34), (hi.x + 0.22, hi.y + 0.22, hi.z - h * 0.27), GOLD, 0.3)
        _box(rig, arm, (lo.x - 0.1, lo.y - 0.1, lo.z - 0.02), (hi.x + 0.1, hi.y + 0.1, lo.z + h * 0.32), DARK, 0.5)   # gauntlet
    for leg in ("Left Leg", "Right Leg"):
        lo, hi = _bb(parts[leg])
        h = hi.z - lo.z
        g = 0.05
        _box(rig, leg, (lo.x - g, lo.y - g, lo.z + h * 0.28), (hi.x + g, hi.y + g, hi.z - h * 0.02), STEEL2)       # greave
        _box(rig, leg, (lo.x - 0.1, hi.y - 0.05, lo.z + h * 0.5), (hi.x + 0.1, hi.y + 0.16, lo.z + h * 0.72), STEEL)   # knee
        _box(rig, leg, (lo.x - 0.09, lo.y - 0.09, lo.z - 0.01), (hi.x + 0.09, hi.y + 0.2, lo.z + h * 0.3), DARK, 0.5)   # boot
    # ---------------------------------------------------------------- shield strapped to the outside of the left arm
    lo, hi = _bb(parts["Left Arm"])
    s = 1.0 if rig["joints"]["Left Arm"].location.x >= 0 else -1.0
    x0 = hi.x if s > 0 else lo.x
    cy, cz = (lo.y + hi.y) / 2, lo.z + (hi.z - lo.z) * 0.42
    X = lambda a, b: (x0 + s * a, x0 + s * b)  # noqa
    def sb(xa, xb, y0, y1, z0, z1, color, rough=0.5, bevel=0.05):
        xs = X(xa, xb)
        _box(rig, "Left Arm", (min(xs), y0, z0), (max(xs), y1, z1), color, rough, bevel)
    sb(0.1, 0.3, cy - 1.0, cy + 1.0, cz - 1.25, cz + 1.2, RED, 0.5, 0.1)                      # board
    sb(0.07, 0.34, cy - 1.1, cy + 1.1, cz + 1.05, cz + 1.3, GOLD, 0.3)                        # rim
    sb(0.07, 0.34, cy - 1.1, cy + 1.1, cz - 1.35, cz - 1.1, GOLD, 0.3)
    sb(0.07, 0.34, cy - 1.1, cy - 0.88, cz - 1.35, cz + 1.3, GOLD, 0.3)
    sb(0.07, 0.34, cy + 0.88, cy + 1.1, cz - 1.35, cz + 1.3, GOLD, 0.3)
    sb(0.28, 0.4, cy - 0.14, cy + 0.14, cz - 0.85, cz + 0.85, "#f8fafc", 0.4, 0.03)           # white cross
    sb(0.28, 0.4, cy - 0.6, cy + 0.6, cz + 0.1, cz + 0.4, "#f8fafc", 0.4, 0.03)

def _strip_head(rig):
    parts = rig["parts"]
    for ob in list(rig["collection"].objects):                 # the avatar's own hair / hats off
        if ob.type == "MESH" and ob not in parts.values() and ob.parent is parts.get("Head"):
            bpy.data.objects.remove(ob, do_unlink=True)


def _clothes(rig, shirt, pants, sleeve=1.0, shoes="#1f2937", bulk=0.06, skin=None):
    """Plain shirt, trousers and shoes as boxes over the body. sleeve = fraction of the arm covered from the top."""
    parts = rig["parts"]
    lo, hi = _bb(parts["Torso"])
    _box(rig, "Torso", (lo.x - bulk, lo.y - bulk, lo.z - 0.01), (hi.x + bulk, hi.y + bulk, hi.z + 0.02), shirt, 0.75)
    for arm in ("Left Arm", "Right Arm"):
        lo, hi = _bb(parts[arm])
        h = hi.z - lo.z
        _box(rig, arm, (lo.x - 0.05, lo.y - 0.05, hi.z - h * sleeve), (hi.x + 0.05, hi.y + 0.05, hi.z + 0.02), shirt, 0.75)
        if skin and sleeve < 0.95:
            _box(rig, arm, (lo.x - 0.02, lo.y - 0.02, lo.z - 0.01), (hi.x + 0.02, hi.y + 0.02, hi.z - h * sleeve), skin, 0.7)
    for leg in ("Left Leg", "Right Leg"):
        lo, hi = _bb(parts[leg])
        h = hi.z - lo.z
        _box(rig, leg, (lo.x - 0.04, lo.y - 0.04, lo.z + h * 0.14), (hi.x + 0.04, hi.y + 0.04, hi.z + 0.01), pants, 0.8)
        _box(rig, leg, (lo.x - 0.07, lo.y - 0.07, lo.z - 0.01), (hi.x + 0.07, hi.y + 0.2, lo.z + h * 0.16), shoes, 0.5)


def _hair(rig, color, top=0.22, back=0.6, side=0.45):
    lo, hi = _bb(rig["parts"]["Head"])
    d, h = hi.y - lo.y, hi.z - lo.z
    g = 0.06
    _box(rig, "Head", (lo.x - g, lo.y - g, hi.z - h * top), (hi.x + g, hi.y + g * 0.5, hi.z + g), color, 0.85)          # top
    _box(rig, "Head", (lo.x - g, lo.y - g, hi.z - h * back), (hi.x + g, lo.y + d * 0.3, hi.z), color, 0.85)             # back
    for sx in (-1, 1):                                                                                                 # sides
        x0, x1 = (lo.x - g, lo.x + 0.1) if sx < 0 else (hi.x - 0.1, hi.x + g)
        _box(rig, "Head", (x0, lo.y, hi.z - h * side), (x1, lo.y + d * 0.62, hi.z), color, 0.85)


def sailor(rig, scene):
    """Ship captain: white uniform with a navy collar and gold buttons, navy trousers, white peaked cap."""
    NAVY, WHITE, GOLD = "#1e3a8a", "#f8fafc", "#facc15"
    _strip_head(rig)
    _clothes(rig, WHITE, NAVY, sleeve=1.0, shoes="#111827", bulk=0.06)
    lo, hi = _bb(rig["parts"]["Torso"])
    h, cx, f = hi.z - lo.z, (lo.x + hi.x) / 2, hi.y + 0.06
    _box(rig, "Torso", (lo.x - 0.09, lo.y - 0.09, hi.z - h * 0.2), (hi.x + 0.09, hi.y + 0.09, hi.z + 0.04), NAVY, 0.7)        # collar
    _box(rig, "Torso", (cx - 0.3, f, hi.z - h * 0.42), (cx + 0.3, f + 0.1, hi.z - h * 0.18), "#dc2626", 0.7, 0.05)           # neckerchief
    for i in range(3):
        z = lo.z + h * (0.12 + 0.15 * i)
        for sx in (-1, 1):
            _box(rig, "Torso", (cx + sx * 0.45 - 0.09, f, z), (cx + sx * 0.45 + 0.09, f + 0.09, z + 0.16), GOLD, 0.3, 0.04)
    _box(rig, "Torso", (lo.x - 0.08, lo.y - 0.08, lo.z - 0.02), (hi.x + 0.08, hi.y + 0.08, lo.z + h * 0.1), "#111827", 0.6)  # belt
    for arm in ("Left Arm", "Right Arm"):
        lo, hi = _bb(rig["parts"][arm])
        z = lo.z + (hi.z - lo.z) * 0.22
        _box(rig, arm, (lo.x - 0.08, lo.y - 0.08, z), (hi.x + 0.08, hi.y + 0.08, z + 0.14), GOLD, 0.3)                       # cuff stripe
        _box(rig, arm, (lo.x - 0.03, lo.y - 0.03, lo.z - 0.02), (hi.x + 0.03, hi.y + 0.03, lo.z + (hi.z - lo.z) * 0.14), "#e8b796", 0.7)
    _hair(rig, "#5b3a1e", top=0.1, back=0.5, side=0.36)
    lo, hi = _bb(rig["parts"]["Head"])
    cx = (lo.x + hi.x) / 2
    _box(rig, "Head", (lo.x - 0.1, lo.y - 0.1, hi.z - 0.1), (hi.x + 0.1, hi.y + 0.1, hi.z + 0.32), NAVY, 0.6, 0.05)          # band
    _box(rig, "Head", (lo.x - 0.3, lo.y - 0.3, hi.z + 0.3), (hi.x + 0.3, hi.y + 0.3, hi.z + 0.75), WHITE, 0.6, 0.12)         # crown
    _box(rig, "Head", (lo.x - 0.05, hi.y, hi.z - 0.06), (hi.x + 0.05, hi.y + 0.55, hi.z + 0.06), "#111827", 0.3, 0.04)       # peak
    _box(rig, "Head", (cx - 0.18, hi.y + 0.1, hi.z + 0.02), (cx + 0.18, hi.y + 0.16, hi.z + 0.3), GOLD, 0.3, 0.04)           # badge


def _tint_head(rig, color, gain=1.0):
    """Multiply the head's skin + face by a colour (alien skin). Uses a private copy of the material."""
    head = rig["parts"]["Head"]
    r, g, b = [int(color[i:i + 2], 16) / 255.0 for i in (1, 3, 5)]
    lin = [((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92 for v in (r, g, b)]
    lin = [v * gain for v in lin]
    for slot in head.material_slots:
        m = slot.material.copy()
        slot.material = m
        nt = m.node_tree
        for n in list(nt.nodes):
            if n.type != "BSDF_PRINCIPLED":
                continue
            inp = n.inputs["Base Color"]
            mix = nt.nodes.new("ShaderNodeMix")
            mix.data_type = "RGBA"
            mix.blend_type = "MULTIPLY"
            mix.inputs[0].default_value = 1.0
            A_, B_ = mix.inputs["A"] if False else mix.inputs[6], mix.inputs[7]
            B_.default_value = (lin[0], lin[1], lin[2], 1.0)
            if inp.is_linked:
                src = inp.links[0].from_socket
                nt.links.new(src, A_)
            else:
                A_.default_value = inp.default_value[:]
            nt.links.new(mix.outputs[2], inp)


def space_pilot(rig, scene):
    """Star pilot: teal flight suit with a yellow stripe, white boots, gloves, shoulder pads and an open-face helmet."""
    TEAL, WHITE, YEL, DARK = "#0e7490", "#f1f5f9", "#facc15", "#1f2937"
    _strip_head(rig)
    _clothes(rig, TEAL, TEAL, sleeve=1.0, shoes=WHITE, bulk=0.07)
    lo, hi = _bb(rig["parts"]["Torso"])
    h, cx, f = hi.z - lo.z, (lo.x + hi.x) / 2, hi.y + 0.07
    _box(rig, "Torso", (cx - 0.55, f, lo.z + h * 0.45), (cx + 0.55, f + 0.12, lo.z + h * 0.82), DARK, 0.4, 0.04)             # chest unit
    for i, col in enumerate(("#ef4444", "#22c55e", "#38bdf8")):
        _box(rig, "Torso", (cx - 0.4 + i * 0.3, f + 0.1, lo.z + h * 0.62), (cx - 0.22 + i * 0.3, f + 0.17, lo.z + h * 0.74), col, 0.2, 0.03)
    _box(rig, "Torso", (lo.x - 0.09, lo.y - 0.09, lo.z - 0.02), (hi.x + 0.09, hi.y + 0.09, lo.z + h * 0.12), DARK, 0.5)       # belt
    _box(rig, "Torso", (cx - 0.2, f, lo.z - 0.02), (cx + 0.2, f + 0.12, lo.z + h * 0.14), YEL, 0.3, 0.03)
    for arm in ("Left Arm", "Right Arm"):
        lo, hi = _bb(rig["parts"][arm])
        ah = hi.z - lo.z
        _box(rig, arm, (lo.x - 0.14, lo.y - 0.14, hi.z - ah * 0.22), (hi.x + 0.14, hi.y + 0.14, hi.z + 0.1), WHITE, 0.4, 0.08)   # pad
        _box(rig, arm, (lo.x - 0.07, lo.y - 0.07, lo.z + ah * 0.42), (hi.x + 0.07, hi.y + 0.07, lo.z + ah * 0.5), YEL, 0.4)
        _box(rig, arm, (lo.x - 0.09, lo.y - 0.09, lo.z - 0.02), (hi.x + 0.09, hi.y + 0.09, lo.z + ah * 0.26), WHITE, 0.4)      # glove
    for leg in ("Left Leg", "Right Leg"):
        lo, hi = _bb(rig["parts"][leg])
        lh = hi.z - lo.z
        _box(rig, leg, (lo.x - 0.08, lo.y - 0.08, lo.z - 0.01), (hi.x + 0.08, hi.y + 0.2, lo.z + lh * 0.36), WHITE, 0.4)       # boot
        _box(rig, leg, (lo.x - 0.06, lo.y - 0.06, lo.z + lh * 0.6), (hi.x + 0.06, hi.y + 0.06, lo.z + lh * 0.68), YEL, 0.4)
    lo, hi = _bb(rig["parts"]["Head"])
    d, hh, g = hi.y - lo.y, hi.z - lo.z, 0.14
    _box(rig, "Head", (lo.x - g, lo.y - g, hi.z - hh * 0.2), (hi.x + g, hi.y + g, hi.z + g), WHITE, 0.3, 0.12)                 # helmet top
    _box(rig, "Head", (lo.x - g, lo.y - g, lo.z - 0.02), (hi.x + g, lo.y + d * 0.42, hi.z), WHITE, 0.3, 0.1)                   # back
    for sx in (-1, 1):
        x0, x1 = (lo.x - g, lo.x + 0.04) if sx < 0 else (hi.x - 0.04, hi.x + g)
        _box(rig, "Head", (x0, lo.y, lo.z - 0.02), (x1, lo.y + d * 0.72, hi.z), WHITE, 0.3, 0.06)
        xe = lo.x - g - 0.12 if sx < 0 else hi.x + g - 0.06
        _box(rig, "Head", (xe, lo.y + d * 0.3, lo.z + hh * 0.3), (xe + 0.18, lo.y + d * 0.62, lo.z + hh * 0.62), TEAL, 0.4, 0.05)   # ear cap
    cxh = (lo.x + hi.x) / 2
    _box(rig, "Head", (cxh - 0.16, lo.y - g - 0.01, hi.z - hh * 0.1), (cxh + 0.16, hi.y + g + 0.01, hi.z + g + 0.03), TEAL, 0.4)     # stripe
    _box(rig, "Head", (lo.x - g - 0.02, hi.y - 0.05, hi.z - hh * 0.26), (hi.x + g + 0.02, hi.y + g + 0.12, hi.z - hh * 0.1), "#f59e0b", 0.15, 0.04)  # visor up


def alien(rig, scene):
    """Little green local: green skin, big ears, two antennae with glowing tips, purple robe with a gold collar."""
    GREEN, ROBE, GOLD = "#7ee06a", "#6d28d9", "#facc15"
    _strip_head(rig)
    _tint_head(rig, "#9cff7a", gain=1.7)
    _clothes(rig, ROBE, ROBE, sleeve=0.78, shoes="#4c1d95", bulk=0.1, skin=GREEN)
    lo, hi = _bb(rig["parts"]["Torso"])
    h, cx, f = hi.z - lo.z, (lo.x + hi.x) / 2, hi.y + 0.1
    _box(rig, "Torso", (lo.x - 0.22, lo.y - 0.22, hi.z - h * 0.16), (hi.x + 0.22, hi.y + 0.22, hi.z + 0.05), GOLD, 0.3, 0.08)     # collar
    _box(rig, "Torso", (cx - 0.28, f, lo.z + h * 0.35), (cx + 0.28, f + 0.1, lo.z + h * 0.62), "#22d3ee", 0.15, 0.1)               # gem
    _box(rig, "Torso", (lo.x - 0.16, lo.y - 0.16, lo.z - 0.3), (hi.x + 0.16, hi.y + 0.16, lo.z + h * 0.12), "#5b21b6", 0.7, 0.08)  # robe skirt
    lo, hi = _bb(rig["parts"]["Head"])
    d, hh, cxh, cyh = hi.y - lo.y, hi.z - lo.z, (lo.x + hi.x) / 2, (lo.y + hi.y) / 2
    for sx in (-1, 1):
        x0 = lo.x - 0.75 if sx < 0 else hi.x - 0.02
        _box(rig, "Head", (x0, cyh - 0.12, lo.z + hh * 0.42), (x0 + 0.77, cyh + 0.12, lo.z + hh * 0.86), GREEN, 0.6, 0.1)            # ear
        x1 = lo.x - 1.05 if sx < 0 else hi.x + 0.7
        _box(rig, "Head", (x1, cyh - 0.1, lo.z + hh * 0.66), (x1 + 0.35, cyh + 0.1, lo.z + hh * 0.98), GREEN, 0.6, 0.08)             # ear tip
        ax = cxh + sx * 0.42
        _box(rig, "Head", (ax - 0.07, cyh - 0.07, hi.z - 0.02), (ax + 0.07, cyh + 0.07, hi.z + 0.8), GREEN, 0.6, 0.03)               # antenna
        _box(rig, "Head", (ax - 0.2, cyh - 0.2, hi.z + 0.75), (ax + 0.2, cyh + 0.2, hi.z + 1.15), "#fde047", 0.1, 0.12)
    _box(rig, "Head", (lo.x - 0.03, lo.y - 0.03, hi.z - 0.04), (hi.x + 0.03, hi.y + 0.03, hi.z + 0.05), GREEN, 0.6, 0.02)


def warlord(rig, scene):
    """Space warlord: red skin, black armour with crimson trim, spiked pauldrons, a horned open-face helmet."""
    BLK, RED, BONE, GOLD = "#1b1726", "#b91c1c", "#e7e0cf", "#d4a017"
    _strip_head(rig)
    _tint_head(rig, "#f08a8a")
    _clothes(rig, BLK, BLK, sleeve=1.0, shoes="#0b0a12", bulk=0.2)
    lo, hi = _bb(rig["parts"]["Torso"])
    h, cx, f = hi.z - lo.z, (lo.x + hi.x) / 2, hi.y + 0.2
    _box(rig, "Torso", (lo.x - 0.3, lo.y - 0.26, lo.z + h * 0.4), (hi.x + 0.3, hi.y + 0.3, hi.z + 0.04), "#2a2438", 0.3, 0.12)     # breastplate
    _box(rig, "Torso", (cx - 0.5, f + 0.08, lo.z + h * 0.52), (cx + 0.5, f + 0.2, lo.z + h * 0.86), RED, 0.3, 0.05)
    _box(rig, "Torso", (cx - 0.2, f + 0.18, lo.z + h * 0.6), (cx + 0.2, f + 0.26, lo.z + h * 0.78), GOLD, 0.2, 0.08)
    _box(rig, "Torso", (lo.x - 0.24, lo.y - 0.24, lo.z - 0.02), (hi.x + 0.24, hi.y + 0.24, lo.z + h * 0.14), RED, 0.5)             # belt
    _box(rig, "Torso", (lo.x - 0.1, lo.y - 0.34, lo.z - 2.3), (hi.x + 0.1, lo.y - 0.2, hi.z - h * 0.1), RED, 0.8, 0.05)             # cape
    for arm in ("Left Arm", "Right Arm"):
        lo, hi = _bb(rig["parts"][arm])
        ah = hi.z - lo.z
        _box(rig, arm, (lo.x - 0.3, lo.y - 0.3, hi.z - ah * 0.3), (hi.x + 0.3, hi.y + 0.3, hi.z + 0.22), "#2a2438", 0.3, 0.12)       # pauldron
        cxa, cya = (lo.x + hi.x) / 2, (lo.y + hi.y) / 2
        _box(rig, arm, (cxa - 0.14, cya - 0.14, hi.z + 0.2), (cxa + 0.14, cya + 0.14, hi.z + 0.75), BONE, 0.4, 0.05)                 # spike
        _box(rig, arm, (lo.x - 0.14, lo.y - 0.14, lo.z - 0.02), (hi.x + 0.14, hi.y + 0.14, lo.z + ah * 0.34), RED, 0.4)              # gauntlet
    for leg in ("Left Leg", "Right Leg"):
        lo, hi = _bb(rig["parts"][leg])
        lh = hi.z - lo.z
        _box(rig, leg, (lo.x - 0.12, lo.y - 0.12, lo.z - 0.01), (hi.x + 0.12, hi.y + 0.26, lo.z + lh * 0.42), "#2a2438", 0.3)        # boot
        _box(rig, leg, (lo.x - 0.14, hi.y - 0.05, lo.z + lh * 0.42), (hi.x + 0.14, hi.y + 0.2, lo.z + lh * 0.62), RED, 0.4, 0.05)    # knee
    lo, hi = _bb(rig["parts"]["Head"])
    d, hh, g, cxh, cyh = hi.y - lo.y, hi.z - lo.z, 0.16, (lo.x + hi.x) / 2, (lo.y + hi.y) / 2
    _box(rig, "Head", (lo.x - g, lo.y - g, hi.z - hh * 0.16), (hi.x + g, hi.y + g, hi.z + g), BLK, 0.3, 0.1)
    _box(rig, "Head", (lo.x - g, lo.y - g, lo.z - 0.04), (hi.x + g, lo.y + d * 0.4, hi.z), BLK, 0.3, 0.1)
    _box(rig, "Head", (cxh - 0.14, lo.y - g, hi.z), (cxh + 0.14, hi.y + g + 0.02, hi.z + g + 0.3), RED, 0.4, 0.05)                  # crest
    for sx in (-1, 1):
        x0, x1 = (lo.x - g, lo.x + 0.03) if sx < 0 else (hi.x - 0.03, hi.x + g)
        _box(rig, "Head", (x0, lo.y, lo.z + hh * 0.1), (x1, lo.y + d * 0.7, hi.z), BLK, 0.3, 0.06)
        hx = lo.x - g - 0.7 if sx < 0 else hi.x + g
        _box(rig, "Head", (hx, cyh - 0.16, hi.z - hh * 0.2), (hx + 0.7, cyh + 0.16, hi.z + 0.12), BONE, 0.4, 0.08)                   # horn out
        hx2 = lo.x - g - 0.78 if sx < 0 else hi.x + g + 0.46
        _box(rig, "Head", (hx2, cyh - 0.13, hi.z), (hx2 + 0.32, cyh + 0.13, hi.z + 0.95), BONE, 0.4, 0.08)                            # horn up
    _box(rig, "Head", (lo.x - g - 0.01, hi.y - 0.02, hi.z - hh * 0.2), (hi.x + g + 0.01, hi.y + g + 0.08, hi.z - hh * 0.08), RED, 0.3, 0.03)


KITS = {"space_pilot": space_pilot, "alien": alien, "warlord": warlord, "sailor": sailor, "knight": knight}


def build(kind, rig, scene):
    KITS[kind](rig, scene)
