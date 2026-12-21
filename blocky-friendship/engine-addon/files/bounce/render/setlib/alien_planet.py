"""alien_planet: a violet desert on another world at twilight (saved set; metadata in alien_planet.json).

Actors on the sand around the origin, camera on the +y side. Behind them: glowing crystal clusters (real lights),
rock spires and an arch, glow-cap plants, a landing pad on the left (x = -15), a domed city on the horizon,
floating rocks, a ringed planet and two moons in a starry sky.
"""
import math

import bpy
import sets as S
from sets import Batch, mat, emit_mat, _noise_mat, plane


def _sphere(name, loc, r, material, scale=(1, 1, 1), seg=32):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=r, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = scale
    bpy.ops.object.shade_smooth()
    o.data.materials.append(material)
    o.visible_shadow = False
    return o


def _crystals(B, x, y, s, m, m2, rng, n=5):
    for i in range(n):
        a, d = rng.uniform(0, 6.28), rng.uniform(0.0, 1.6) * s
        h = s * rng.uniform(2.0, 5.5) * (1.0 if i else 1.5)
        r = s * rng.uniform(0.35, 0.7)
        B.cone((x + d * math.cos(a), y + d * math.sin(a), h / 2), r, r * 0.12, h, m if i % 2 else m2, sides=5,
               rot=rng.uniform(0, 1.2))


def build(rng, lk):
    sand = _noise_mat("al_sand", "#6a4a9a", "#8a63b8", scale=9.0, rough=0.95, speck="#b79ae0", bump=0.3, detail=5)
    sand2 = mat("al_sand2", "#553a84", 0.95)
    rock = _noise_mat("al_rock", "#3a2a5a", "#52407a", scale=6.0, rough=0.9, bump=0.4, detail=6)
    rock2 = mat("al_rock2", "#2a1f44", 0.9)
    cy, pk = emit_mat("al_cyan", "#5ff5ff", 5.0), emit_mat("al_pink", "#ff6ad5", 5.0)
    cy2, pk2 = emit_mat("al_cyan2", "#2fb8d8", 2.2), emit_mat("al_pink2", "#c94ab0", 2.2)
    crack = emit_mat("al_crack", "#4fe8ff", 3.0)
    stalk, cap = mat("al_stalk", "#2a8a7a", 0.8), emit_mat("al_cap", "#7dffb0", 2.4)
    cap2 = emit_mat("al_cap2", "#ffb347", 2.4)
    metal, metal2 = mat("al_metal", "#3b4252", 0.45), mat("al_metal2", "#252a36", 0.5)
    lamp = emit_mat("al_lamp", "#ffe37a", 6.0)
    city, win = mat("al_city", "#2a2450", 0.8), emit_mat("al_win", "#ffd27a", 3.5)
    plane("al_ground", -1500, -1500, 1500, 1500, 0.0, sand)

    G = Batch("al_ground_detail")
    for i in range(140):                                         # dunes ripples, pebbles, craters
        x, y = rng.uniform(-120, 120), rng.uniform(-160, 40)
        if abs(x) < 24 and abs(y) < 5:
            continue
        k = i % 4
        if k == 0:
            G.cone((x, y, 0.03), rng.uniform(2.0, 5.0), rng.uniform(1.4, 1.8), 0.06, sand2, sides=10)
        elif k == 1:
            s = rng.uniform(0.3, 0.9)
            G.box((x, y, s * 0.35), (s * 1.4, s, s * 0.7), rock, yaw=rng.uniform(0, 180))
        else:
            G.box((x, y, 0.03), (rng.uniform(3.0, 9.0), 0.35, 0.06), sand2, yaw=rng.uniform(-12, 12))
    for (x, y, L, yaw) in ((-6.0, -9.0, 9.0, 20), (9.0, -11.0, 7.0, -35), (20.0, -6.5, 6.0, 60), (-22.0, -12.0, 8.0, -15),
                           (2.0, -15.0, 6.0, 80), (14.0, -18.0, 10.0, 10)):     # glowing cracks in the ground
        G.box((x, y, 0.04), (L, 0.22, 0.05), crack, yaw=yaw)
        G.box((x + 1.2, y + 0.6, 0.04), (L * 0.4, 0.16, 0.05), crack, yaw=yaw + 50)
    G.build(shadows=False)

    B = Batch("al_world")
    for (x, y, s, kind) in ((-9.0, -10.0, 1.3, 0), (12.0, -9.0, 1.6, 1), (24.0, -13.0, 2.0, 0), (-26.0, -9.0, 1.5, 1),
                            (2.0, -20.0, 2.4, 1), (-40.0, -24.0, 3.0, 0), (40.0, -30.0, 3.4, 1), (-14.0, -34.0, 2.8, 0),
                            (18.0, -44.0, 4.0, 0), (-60.0, -50.0, 5.0, 1), (66.0, -60.0, 5.5, 0), (31.0, 6.0, 1.2, 1),
                            (-33.0, 5.0, 1.3, 0)):
        _crystals(B, x, y, s, (cy, pk)[kind], (cy2, pk2)[kind], rng)
        B.box((x, y, 0.25 * s), (3.4 * s, 3.0 * s, 0.5 * s), rock2, yaw=rng.uniform(0, 90))
    for (x, y, s, kind) in ((-9.0, -10.0, 1.3, 0), (12.0, -9.0, 1.6, 1), (24.0, -13.0, 2.0, 0), (-26.0, -9.0, 1.5, 1),
                            (2.0, -20.0, 2.4, 1), (31.0, 6.0, 1.2, 1), (-33.0, 5.0, 1.3, 0)):
        S.point((x, y + 2.0, 3.0 * s), ("#5ff5ff", "#ff6ad5")[kind], 900.0 * s, 0.8)
    for (x, y, h, w) in ((-20.0, -20.0, 22.0, 5.0), (30.0, -24.0, 30.0, 6.5), (-48.0, -40.0, 40.0, 9.0), (56.0, -44.0, 36.0, 8.0),
                         (6.0, -56.0, 48.0, 10.0), (-80.0, -70.0, 60.0, 14.0), (90.0, -80.0, 66.0, 15.0)):   # rock spires
        B.cone((x, y, h * 0.5), w, w * 0.45, h, rock, sides=6, rot=rng.uniform(0, 1))
        B.cone((x + w * 0.4, y, h * 0.95), w * 0.5, w * 0.12, h * 0.5, rock, sides=5, rot=rng.uniform(0, 1))
        B.box((x - w * 0.5, y + w * 0.5, h * 0.12), (w * 1.2, w * 1.1, h * 0.24), rock2, yaw=rng.uniform(0, 60))
    for sx in (-1, 1):                                           # a great stone arch behind the stage
        B.box((sx * 13.0 + 3.0, -30.0, 9.0), (5.0, 5.0, 18.0), rock)
        B.box((sx * 11.0 + 3.0, -30.0, 19.5), (7.0, 5.5, 4.0), rock)
    B.box((3.0, -30.0, 22.5), (24.0, 6.0, 4.0), rock)
    B.box((3.0, -29.8, 22.5), (2.4, 6.2, 2.4), cy2)
    for i in range(26):                                          # glow-cap plants
        x, y = rng.uniform(-70, 70), rng.uniform(-60, 14)
        if abs(x) < 22 and -6 < y < 14:
            continue
        h = rng.uniform(1.6, 5.0)
        B.box((x, y, h / 2), (0.4, 0.4, h), stalk)
        B.cone((x, y, h + 0.35), h * 0.42, h * 0.1, 0.7, cap if i % 3 else cap2, sides=8)
        B.cone((x, y, h - 0.1), h * 0.2, h * 0.42, 0.3, stalk, sides=8)
    PX, PY = -15.0, -3.0                                         # landing pad
    B.cone((PX, PY, 0.15), 8.5, 8.0, 0.3, metal, sides=8, rot=math.radians(22.5))
    B.cone((PX, PY, 0.33), 6.0, 6.0, 0.06, metal2, sides=8, rot=math.radians(22.5))
    for i in range(8):
        a = i * math.pi / 4
        B.box((PX + 7.6 * math.cos(a), PY + 7.6 * math.sin(a), 0.5), (0.6, 0.6, 0.5), lamp)
    for (x, y) in ((PX - 9.5, PY - 5.0), (PX - 10.5, PY + 3.0)):  # beacon masts
        B.box((x, y, 4.0), (0.5, 0.5, 8.0), metal)
        B.box((x, y, 8.3), (1.0, 1.0, 0.6), emit_mat("al_beacon", "#ff4d6d", 7.0))
        B.box((x, y, 0.4), (1.6, 1.6, 0.8), metal2)
    B.box((PX - 8.0, PY - 8.5, 1.1), (3.0, 2.2, 2.2), metal); B.box((PX - 4.6, PY - 9.0, 0.8), (2.0, 2.0, 1.6), metal2)   # cargo
    for i in range(14):                                          # domed city on the horizon
        x = -150.0 + i * 23.0 + rng.uniform(-6, 6)
        y = -210.0 + rng.uniform(-25, 25)
        w, h = rng.uniform(10, 20), rng.uniform(16, 58)
        B.box((x, y, h / 2), (w, w, h), city)
        B.cone((x, y, h + w * 0.25), w * 0.62, w * 0.12, w * 0.5, city, sides=12)
        B.box((x, y, h + w * 0.5 + 3.0), (0.6, 0.6, 6.0), city)
        for k in range(int(h / 6)):
            B.box((x + rng.uniform(-w * 0.3, w * 0.3), y + w / 2 + 0.1, 4.0 + k * 6.0), (rng.uniform(1.5, w * 0.5), 0.2, 1.4), win)
    for (x, y, z, s) in ((-34.0, -60.0, 34.0, 6.0), (26.0, -80.0, 46.0, 9.0), (70.0, -50.0, 30.0, 5.0), (-78.0, -90.0, 52.0, 11.0),
                         (4.0, -120.0, 64.0, 12.0)):               # floating rocks
        B.cone((x, y, z), s, s * 0.15, s * 1.4, rock, sides=6, rot=rng.uniform(0, 1))
        B.cone((x, y, z + s * 0.75), s * 1.02, s * 0.9, s * 0.25, sand2, sides=6)
        B.cone((x + s * 0.3, y, z + s * 1.3), s * 0.16, s * 0.03, s * 1.0, cy, sides=5)
    B.build()

    ST = Batch("al_stars")
    star = emit_mat("al_star", "#ffffff", 7.0)
    star2 = emit_mat("al_star2", "#9fd8ff", 5.0)
    for i in range(420):
        a, e = rng.uniform(0, 6.283), rng.uniform(0.1, 1.45)
        R = 620.0
        s = rng.uniform(0.6, 1.5) * (2.0 if i % 17 == 0 else 1.0)
        ST.box((R * math.cos(e) * math.cos(a), R * math.cos(e) * math.sin(a), R * math.sin(e)), (s, s, s), star if i % 3 else star2)
    ST.build(shadows=False)
    planet = emit_mat("al_planet", "#ffb38a", 1.1)
    _sphere("al_planet", (-150.0, -480.0, 210.0), 95.0, planet)
    _sphere("al_planet_band", (-150.0, -479.0, 226.0), 93.0, emit_mat("al_planet_b", "#ff8f70", 1.0), scale=(1.0, 1.0, 0.16))
    _sphere("al_planet_band2", (-150.0, -479.0, 180.0), 90.0, emit_mat("al_planet_c", "#ffd3a8", 1.2), scale=(1.0, 1.0, 0.12))
    bpy.ops.mesh.primitive_torus_add(major_radius=150.0, minor_radius=11.0, major_segments=64, minor_segments=8,
                                     location=(-150.0, -480.0, 210.0), rotation=(math.radians(68), math.radians(18), 0))
    ring = bpy.context.object
    ring.scale = (1.0, 1.0, 0.06)
    ring.data.materials.append(emit_mat("al_ring", "#ffe6c8", 1.6, alpha=0.9))
    ring.visible_shadow = False
    _sphere("al_moon1", (180.0, -420.0, 250.0), 26.0, emit_mat("al_moon1", "#bfe8ff", 1.6))
    _sphere("al_moon2", (60.0, -520.0, 330.0), 14.0, emit_mat("al_moon2", "#ff9fd8", 1.8))
