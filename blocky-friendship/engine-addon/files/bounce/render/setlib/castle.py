"""castle: a castle courtyard at night (saved set; metadata in castle.json).

Actors on the flagstones around the origin. Behind them (-y) the keep wall with a gate, two round-ish towers,
banners and torches; curtain walls with battlements on both sides and behind the camera (+y, far), so every
angle has a background. A big moon hangs over the keep. Torches are real lights, so faces stay readable.
"""
import math

import sets as S
from sets import Batch, mat, emit_mat, _noise_mat, plane


def _battlements(B, x0, x1, y, z, m, step=3.0, depth=3.0):
    n = int(abs(x1 - x0) / step)
    for i in range(n):
        if i % 2 == 0:
            B.box((x0 + (i + 0.5) * step * (1 if x1 > x0 else -1), y, z + 0.9), (step, depth, 1.8), m)


def _torch(B, x, y, z, wood, flame, glow, energy=420.0):
    B.box((x, y, z), (0.35, 0.35, 1.4), wood)
    B.box((x, y, z + 0.95), (0.7, 0.7, 0.5), glow)
    B.box((x, y, z + 1.45), (0.5, 0.5, 0.6), flame)
    B.box((x, y, z + 1.95), (0.28, 0.28, 0.4), flame)
    S.point((x, y + 0.9, z + 1.6), "#ff9a3c", energy, 0.6)


def build(rng, lk):
    stone = _noise_mat("castle_stone", "#6f7686", "#8a91a3", scale=7.0, rough=0.9, bump=0.35, detail=6)
    stone2 = _noise_mat("castle_stone2", "#565d6e", "#6c7385", scale=9.0, rough=0.9, bump=0.3, detail=6)
    floor = _noise_mat("castle_floor", "#5b6170", "#747b8c", scale=14.0, rough=0.85, bump=0.3, detail=5)
    slab = mat("castle_slab", "#4a505e", 0.9)
    roof = mat("castle_roof", "#7f1d1d", 0.7)
    wood, iron = mat("castle_wood", "#5b3a1e", 0.8), mat("castle_iron", "#2b2f36", 0.5)
    red, gold = mat("castle_banner", "#b91c1c", 0.7), mat("castle_gold", "#facc15", 0.4)
    flame, glow = emit_mat("castle_flame", "#ffb347", 9.0), emit_mat("castle_glow", "#ff7a1a", 4.0)
    window = emit_mat("castle_window", "#ffd27a", 2.6)
    plane("castle_ground", -900, -900, 900, 900, 0.0, floor)
    G = Batch("castle_flags")                                  # flagstone joints: a dark grid just above the floor
    for i in range(-10, 11):
        G.box((i * 6.0, 0, 0.02), (0.18, 150.0, 0.04), slab)
        G.box((0, i * 6.0 + 3.0, 0.02), (150.0, 0.18, 0.04), slab)
    G.build(shadows=False)

    B = Batch("castle")
    Y0, H = -22.0, 26.0                                        # keep wall behind the stage
    B.box((0, Y0 - 4, H / 2), (120.0, 8.0, H), stone)
    _battlements(B, -60, 60, Y0 - 1.5, H, stone2)
    B.box((0, Y0 + 0.2, 7.0), (13.0, 0.6, 14.0), stone2)       # gate arch frame
    B.box((0, Y0 + 0.55, 6.2), (10.0, 0.3, 12.4), wood)        # doors
    for x in (-3.6, -1.2, 1.2, 3.6):
        B.box((x, Y0 + 0.75, 6.2), (0.25, 0.12, 12.4), iron)
    for z in (3.0, 9.5):
        B.box((0, Y0 + 0.78, z), (10.0, 0.12, 0.5), iron)
    for x in (-34.0, 34.0):                                    # towers
        B.box((x, Y0 - 2, 19.0), (15.0, 15.0, 38.0), stone2)
        _battlements(B, x - 7.5, x + 7.5, Y0 + 4.5, 38.0, stone, step=2.5, depth=2.0)
        B.cone((x, Y0 - 2, 44.0), 9.5, 0.3, 12.0, roof, sides=4, rot=math.radians(45))
        for z in (12.0, 22.0, 31.0):
            B.box((x, Y0 + 5.55, z), (2.0, 0.2, 3.4), window)
    for x in (-18.0, 18.0):                                    # banners with a gold stripe
        B.box((x, Y0 + 0.3, 15.0), (5.0, 0.3, 11.0), red)
        B.box((x, Y0 + 0.5, 15.0), (1.0, 0.15, 11.0), gold)
        B.box((x, Y0 + 0.3, 20.8), (6.0, 0.5, 0.6), wood)
    for x in (-52.0, -44.0, 44.0, 52.0, -9.0, 9.0):            # lit windows high on the keep
        B.box((x, Y0 + 0.1, 20.0), (1.8, 0.2, 3.0), window)
    for sx in (-1, 1):                                         # side curtain walls
        B.box((sx * 62.0, 20.0, 9.0), (8.0, 100.0, 18.0), stone)
        for i in range(16):
            if i % 2 == 0:
                B.box((sx * 59.5, -28.0 + i * 6.0, 18.9), (3.0, 3.0, 1.8), stone2)
    B.box((0, 74.0, 9.0), (132.0, 8.0, 18.0), stone)           # wall behind the camera side
    _battlements(B, -66, 66, 71.5, 18.0, stone2)
    for x in (-40.0, 40.0):
        B.box((x, 72.0, 14.0), (12.0, 12.0, 28.0), stone2)
        B.cone((x, 72.0, 32.5), 7.5, 0.3, 9.0, roof, sides=4, rot=math.radians(45))
    for (x, y, s) in ((-26.0, -12.0, 1.0), (27.0, -13.0, 1.2), (-40.0, 6.0, 0.9), (42.0, 10.0, 1.0)):   # crates, barrels
        B.box((x, y, 1.3 * s), (2.6 * s, 2.6 * s, 2.6 * s), wood)
        B.box((x + 2.4 * s, y + 0.8, 0.9 * s), (1.8 * s, 1.8 * s, 1.8 * s), wood)
    # torches: on the keep wall beside the gate and banners, and on posts around the yard
    for x in (-9.0, 9.0, -26.0, 26.0):
        _torch(B, x, Y0 + 0.6, 8.5, wood, flame, glow, 520.0)
    for (x, y) in ((-22.0, 8.0), (22.0, 8.0), (-30.0, -8.0), (30.0, -8.0), (-14.0, 34.0), (14.0, 34.0)):
        B.box((x, y, 0.5), (1.6, 1.6, 1.0), iron)                 # low brazier (never blocks a shot)
        B.box((x, y, 1.2), (1.1, 1.1, 0.5), glow)
        B.box((x, y, 1.7), (0.7, 0.7, 0.6), flame)
        S.point((x, y, 3.4), "#ff9a3c", 420.0, 0.8)
    B.build()
    import bpy
    moon = emit_mat("castle_moon", "#dfe8ff", 2.2)
    moon["no_haze"] = True
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=30.0, location=(-150.0, -330.0, 190.0))
    ob = bpy.context.object
    bpy.ops.object.shade_smooth()
    ob.data.materials.append(moon)
    ob.visible_shadow = False