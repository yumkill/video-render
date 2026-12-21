"""The dragon: a chunky block dragon with a face that can act. Creature style "dragon" (render/creatures.py).

Faces +y at yaw 0, feet at z = 0, kid-sized at scale 1 (about 6 studs to the top of the head); use scale 2-3.
Everything that moves hangs on a named empty, keyed from the scene with the prop's "piv" table
(render/sets.py prop): {name: [(t, rx, ry, rz[, scale])]} in degrees.

    dr_body                      whole upper body (breathing, rearing)
    dr_neck1 > dr_neck2 > dr_head   rx = pitch (+ = up), rz = turn
    dr_jaw                       rx negative opens the mouth
    dr_browL / dr_browR          ry: inner end down = angry, inner end up = sad
    dr_pupilL / dr_pupilR        scale: 1 normal, 0.5 scared pin-points, 1.4 big soft eyes
    dr_lidL / dr_lidR            scale 0 = open, 1 = eyelid closed (blink / squint / asleep)
    dr_tearL / dr_tearR          scale 0 = none, 1 = a full tear stream
    dr_wingL / dr_wingR          ry = flap
    dr_tail1 > dr_tail2 > dr_tail3  rz = wag, rx = lift
    dr_fire                      scale 0 = no fire, 1 = full breath;  dr_f0..dr_f7 = the chunks (scale = flicker)
    dr_firelight                 point light in the fire; its "scale" value multiplies the energy

REST holds the rotations the model is built with, so a scene can key offsets from them.
"""
import math

import bpy

REST = {"dr_neck1": (48, 0, 0), "dr_neck2": (22, 0, 0), "dr_head": (-70, 0, 0), "dr_jaw": (0, 0, 0),
        "dr_browL": (0, 0, 0), "dr_browR": (0, 0, 0), "dr_wingL": (0, 20, 0), "dr_wingR": (0, -20, 0),
        "dr_tail1": (-12, 0, 0), "dr_tail2": (8, 0, 0), "dr_tail3": (8, 0, 0), "dr_body": (0, 0, 0),
        "dr_fire": (-8, 0, 0)}
RED, RED2, BELLY, HORN = "#d92b2b", "#a31d24", "#f59e0b", "#f5e9d0"


def build(k):
    def piv(name, parent, loc, rot=None):
        e = bpy.data.objects.new(name, None)
        bpy.context.scene.collection.objects.link(e)
        e.parent = parent
        e.location = loc
        e.rotation_euler = tuple(math.radians(a) for a in (rot or REST.get(name, (0, 0, 0))))
        return e

    def put(ob, parent):
        loc = ob.location.copy()
        ob.parent = parent
        ob.location = loc
        return ob

    # ------------------------------------------------------------ legs (planted on the root)
    for sx in (-1, 1):
        for y in (1.25, -1.25):
            k.box((0.85, 0.95, 1.7), (sx * 0.95, y, 0.85), RED2, bevel=0.14)
            k.box((1.0, 1.25, 0.4), (sx * 0.95, y + 0.2, 0.2), RED2, bevel=0.1)
            for c in (-0.3, 0.0, 0.3):
                k.box((0.2, 0.3, 0.22), (sx * 0.95 + c, y + 0.92, 0.12), HORN, bevel=0.05)
    # ------------------------------------------------------------ body
    body = piv("dr_body", k.root, (0, 0, 2.0))
    put(k.box((2.5, 3.9, 2.0), (0, 0, 0.35), RED, bevel=0.3), body)
    put(k.box((1.9, 3.5, 0.5), (0, 0.15, -0.72), BELLY, bevel=0.15), body)
    for i, y in enumerate((1.3, 0.45, -0.4, -1.25)):
        put(k.box((0.34, 0.6, 0.7 - 0.08 * i), (0, y, 1.6), RED2, rot=(-18, 0, 0), bevel=0.1), body)
    # ------------------------------------------------------------ tail
    t1 = piv("dr_tail1", body, (0, -1.9, 0.3))
    put(k.box((1.4, 1.9, 1.2), (0, -0.85, 0), RED, bevel=0.25), t1)
    put(k.box((0.3, 0.5, 0.45), (0, -0.9, 0.75), RED2, rot=(-18, 0, 0), bevel=0.08), t1)
    t2 = piv("dr_tail2", t1, (0, -1.75, 0))
    put(k.box((1.0, 1.8, 0.85), (0, -0.8, 0), RED, bevel=0.2), t2)
    t3 = piv("dr_tail3", t2, (0, -1.65, 0))
    put(k.box((0.65, 1.6, 0.55), (0, -0.7, 0), RED, bevel=0.15), t3)
    put(k.box((1.3, 0.9, 0.3), (0, -1.75, 0), RED2, rot=(0, 0, 45), bevel=0.08), t3)        # spade tip
    # ------------------------------------------------------------ wings
    for sx, nm in ((-1, "L"), (1, "R")):
        w = piv("dr_wing" + nm, body, (sx * 1.05, 0.55, 1.25))
        w["side"] = sx
        put(k.box((2.6, 0.3, 0.3), (sx * 1.3, 0, 0.1), RED2, bevel=0.1), w)                  # arm bone
        put(k.box((2.4, 0.3, 0.3), (sx * 3.4, -0.3, 0.2), RED2, rot=(0, 0, sx * -14), bevel=0.1), w)
        for j, (x, ln) in enumerate(((1.0, 2.0), (2.1, 2.5), (3.2, 2.2), (4.2, 1.5))):       # membrane panels
            put(k.box((1.05, ln, 0.1), (sx * x, -0.3 - ln / 2, 0.1), BELLY if j % 2 else "#fbbf24", bevel=0.04), w)
    # ------------------------------------------------------------ neck and head
    n1 = piv("dr_neck1", body, (0, 1.75, 0.85))
    put(k.box((1.4, 2.0, 1.35), (0, 0.9, 0), RED, bevel=0.25), n1)
    put(k.box((0.3, 0.55, 0.5), (0, 0.9, 0.85), RED2, rot=(-18, 0, 0), bevel=0.08), n1)
    put(k.box((1.0, 1.8, 0.3), (0, 0.95, -0.62), BELLY, bevel=0.08), n1)
    n2 = piv("dr_neck2", n1, (0, 1.8, 0))
    put(k.box((1.2, 1.9, 1.15), (0, 0.85, 0), RED, bevel=0.22), n2)
    put(k.box((0.9, 1.7, 0.28), (0, 0.9, -0.52), BELLY, bevel=0.08), n2)
    hd = piv("dr_head", n2, (0, 1.75, 0))
    put(k.box((2.0, 2.0, 1.7), (0, 0.7, 0.25), RED, bevel=0.3), hd)                           # skull
    put(k.box((1.6, 1.6, 0.85), (0, 2.3, 0.0), RED, bevel=0.22), hd)                          # upper snout
    for sx in (-1, 1):
        put(k.box((0.22, 0.16, 0.16), (sx * 0.42, 3.08, 0.2), "#3b0d0d", bevel=0.04), hd)     # nostrils
        put(k.cyl(0.26, 1.3, (sx * 0.7, -0.15, 1.45), HORN, rot=(-35, sx * 14, 0), r2=0.04, sides=6, bevel=0.0), hd)   # horns
        put(k.box((0.5, 0.2, 0.7), (sx * 1.05, 0.1, 0.5), RED2, rot=(0, sx * 25, sx * 30), bevel=0.08), hd)           # ear fins
        for y in (1.75, 2.25, 2.75):                                                           # upper teeth
            put(k.box((0.16, 0.22, 0.28), (sx * 0.62, y, -0.5), "#ffffff", bevel=0.04), hd)
        # eyes: big cartoon whites on the front of the skull, above the snout
        put(k.sphere(0.47, (sx * 0.52, 1.62, 0.72), "#ffffff", scale=(1, 0.55, 1.12), rough=0.25), hd)
        pp = piv("dr_pupil" + nm_of(sx), hd, (sx * 0.5, 1.86, 0.68))
        put(k.sphere(0.22, (0, 0, 0), "#111111", scale=(1, 0.5, 1.1), rough=0.2), pp)
        put(k.sphere(0.07, (sx * -0.07, 0.07, 0.09), "#ffffff", rough=0.2), pp)               # catch-light
        br = piv("dr_brow" + nm_of(sx), hd, (sx * 0.52, 1.72, 1.32))
        put(k.box((1.0, 0.34, 0.24), (0, 0, 0), RED2, bevel=0.08), br)
        ld = piv("dr_lid" + nm_of(sx), hd, (sx * 0.52, 1.66, 1.26))                             # eyelid: grows down
        ld.scale = (0.001, 0.001, 0.001)
        put(k.box((1.02, 0.62, 1.1), (0, 0.02, -0.52), RED, bevel=0.1), ld)
        tr = piv("dr_tear" + nm_of(sx), hd, (sx * 0.6, 1.92, 0.3))                              # tear stream: grows down
        tr.scale = (0.001, 0.001, 0.001)
        put(k.box((0.26, 0.14, 2.6), (0, 0, -1.3), "#60a5fa", emit=0.6, rough=0.2, bevel=0.1), tr)
        put(k.sphere(0.24, (0, 0.02, -2.7), "#93c5fd", scale=(1, 0.7, 1.3), emit=0.6, rough=0.2), tr)
    jaw = piv("dr_jaw", hd, (0, 1.45, -0.5))
    put(k.box((1.45, 1.6, 0.42), (0, 0.8, -0.2), RED2, bevel=0.15), jaw)
    put(k.box((0.95, 1.3, 0.12), (0, 0.8, 0.04), "#f472b6", bevel=0.05), jaw)                 # tongue
    for sx in (-1, 1):
        for y in (0.6, 1.2):
            put(k.box((0.15, 0.2, 0.24), (sx * 0.58, y, 0.1), "#ffffff", bevel=0.04), jaw)
    # ------------------------------------------------------------ fire breath (hidden until keyed)
    fr = piv("dr_fire", hd, (0, 3.0, -0.4))
    fr.scale = (0.001, 0.001, 0.001)
    cols = ("#fff7c2", "#fde047", "#fbbf24", "#fb923c", "#f97316", "#ef4444", "#f97316", "#ef4444")
    for i in range(8):
        f = piv("dr_f%d" % i, fr, (0.25 * math.sin(i * 2.3), 0.9 + i * 1.25, 0.22 * math.cos(i * 1.7)))
        s = 0.7 + i * 0.26
        put(k.box((s, s, s), (0, 0, 0), cols[i], rot=(i * 31, i * 17, i * 23), emit=7.0 - i * 0.4, bevel=0.14), f)
        put(k.box((s * 0.55, s * 0.55, s * 0.55), (s * 0.5, 0.2, s * 0.4), cols[max(0, i - 2)], rot=(i * 13, i * 41, 0),
                  emit=8.0, bevel=0.1), f)
    li = bpy.data.lights.new("dr_firelight", "POINT")
    li.color = (1.0, 0.45, 0.1)
    li.energy = 0.0
    li.shadow_soft_size = 1.5
    lo = bpy.data.objects.new("dr_firelight", li)
    bpy.context.scene.collection.objects.link(lo)
    lo.parent = fr
    lo.location = (0, 5.0, 1.0)
    lo["energy"] = 9000.0


def nm_of(sx):
    return "L" if sx < 0 else "R"
