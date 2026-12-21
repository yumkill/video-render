"""ocean: open sea on a sunny day (saved set; metadata in ocean.json). Water surface at z = 0, opaque, so
anything that sinks below it disappears. Foam streaks on the water, a palm island and rocks far behind (-y)."""
import math

import sets as S
from sets import Batch, mat, _noise_mat, plane


def build(rng, lk):
    sea = _noise_mat("ocean_sea", "#1778c2", "#2a93dc", scale=5.0, rough=0.12, bump=0.25, detail=4)
    foam, foam2 = mat("ocean_foam", "#d9f1ff", 0.3), mat("ocean_foam2", "#6fc0f0", 0.25)
    sand, rock = mat("ocean_sand", "#f2d79a", 0.9), mat("ocean_rock", "#6b7280", 0.9)
    trunk, leaf = mat("ocean_trunk", "#8b5a2b", 0.9), mat("ocean_leaf", "#22a34a", 0.8)
    plane("ocean_sea", -1500, -1500, 1500, 1500, 0.0, sea)
    F = Batch("ocean_foam")
    for i in range(170):
        x, y = rng.uniform(-170, 170), rng.uniform(-240, 60)
        if abs(x) < 16 and abs(y) < 7:
            continue
        w = rng.uniform(2.0, 7.0) * (1.0 + abs(y) / 80.0)
        F.box((x, y, 0.03), (w, 0.45 + abs(y) / 160.0, 0.06), foam if i % 3 else foam2)
    F.build(shadows=False)
    B = Batch("ocean_island")
    for (ix, iy, r) in ((-58.0, -120.0, 26.0), (86.0, -170.0, 34.0)):
        B.cone((ix, iy, 0.0), r, r * 0.55, 3.0, sand, sides=14)
        B.cone((ix, iy, 3.0), r * 0.55, r * 0.2, 2.0, sand, sides=14)
        for k in range(3):
            px, py = ix + rng.uniform(-r * 0.3, r * 0.3), iy + rng.uniform(-r * 0.2, r * 0.2)
            hgt = rng.uniform(13.0, 19.0)
            B.box((px, py, 4.0 + hgt / 2), (1.3, 1.3, hgt), trunk)
            for a in range(6):
                an = a * math.pi / 3
                B.box((px + 3.4 * math.cos(an), py + 3.4 * math.sin(an), 4.0 + hgt - 0.6), (6.5, 2.0, 0.7), leaf,
                      ) if a % 3 == 0 else B.box((px + 2.6 * math.cos(an), py + 2.6 * math.sin(an), 4.0 + hgt),
                                                  (2.2, 5.5, 0.7), leaf)
    for (x, y, s) in ((-30.0, -48.0, 5.0), (-25.0, -51.0, 3.0), (44.0, -70.0, 7.0), (120.0, -95.0, 9.0), (-110.0, -80.0, 8.0)):
        B.box((x, y, s * 0.3), (s * 1.6, s * 1.3, s), rock)
        B.box((x + s * 0.5, y + 0.6, s * 0.15), (s, s, s * 0.6), rock)
    B.build()
