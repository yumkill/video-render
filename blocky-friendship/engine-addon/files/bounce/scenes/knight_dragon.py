"""The Knight and the Dragon: a 27 s night-time medieval short with no narration.

    python bounce/run.py bounce/scenes/knight_dragon.py --fps 24 --sheet-only --out <dir>          (quick look)
    python bounce/run.py bounce/scenes/knight_dragon.py --fps 24 --res 1080x1920 --quality final --out <dir>

Story: a sleepy castle guard, a dragon drops out of the sky, roars, the knight charges, gets flame-grilled
behind his shield, bonks the dragon's toe, the dragon bursts into tears, a cookie fixes everything.
The knight is a cast avatar in the "knight" armour kit (render/armor.py); the dragon is the "dragon" creature
(render/dragon.py), acted here by the Dragon class: targets per channel, chased by springs, baked per frame.
SFX holds the sound cues (time, name, gain) for tools/kd_sound.py.
"""
import math
import os
import sys

B = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[:0] = [os.path.join(B, "core"), os.path.join(B, "moves"), os.path.join(B, "camera")]
import anim, shots as C, act as A, walk as W, jump as J, fall as FL  # noqa

FPS = 24
DUR = 29.0
SC = 2.4            # dragon scale
SFX = []


def sfx(t, name, gain=1.0):
    SFX.append((round(t, 3), name, gain))


class Dragon:
    REST = dict(x=8.0, y=0.0, z=0.0, yaw=90.0, pitch=0.0, sc=SC, n1=48.0, n2=22.0, h=-70.0, turn=0.0, tilt=0.0,
                jaw=0.0, brow=0.0, pupil=1.0, lid=0.0, tear=0.0, wing=20.0, tail=0.0, tailup=0.0, body=0.0, fire=0.0)
    NOSPRING = ("x", "y", "z", "yaw", "pitch", "sc", "fire", "tear")
    STIFF = ("lid", "pupil", "brow")

    def __init__(self, **start):
        self.keys = {k: [] for k in self.REST}
        self.start = dict(self.REST, **start)
        self.layers = []

    def to(self, t, dur=0.1, **kw):
        for k, v in kw.items():
            self.keys[k].append((t, t + dur, float(v)))

    def layer(self, k, t0, t1, fn):
        self.layers.append((k, t0, t1, fn))

    def target(self, k, t):
        v = self.start[k]
        for (t0, t1, val) in sorted(self.keys[k]):
            if t >= t1:
                v = val
            elif t > t0:
                u = (t - t0) / (t1 - t0)
                u = u * u * (3 - 2 * u)
                return v + (val - v) * u
            else:
                break
        return v

    def bake(self):
        n = int(round(DUR * FPS)) + 1
        sub = 10
        dt = 1.0 / (FPS * sub)
        out = {}
        for k in self.REST:
            if k in self.NOSPRING:
                vals = [self.target(k, i / FPS) for i in range(n)]
            else:
                per, zeta = (0.13, 0.8) if k in self.STIFF else (0.27, 0.42)
                w = 2 * math.pi / per
                x, v = self.start[k], 0.0
                vals = []
                for i in range(n):
                    vals.append(x)
                    for j in range(sub):
                        tt = i / FPS + j * dt
                        acc = w * w * (self.target(k, tt) - x) - 2 * zeta * w * v
                        v += acc * dt
                        x += v * dt
            for (kk, t0, t1, fn) in self.layers:
                if kk == k:
                    for i in range(n):
                        t = i / FPS
                        if t0 <= t <= t1:
                            fade = min(1.0, (t - t0) / 0.1, (t1 - t) / 0.1)
                            vals[i] += fn(t) * max(0.0, fade)
            out[k] = vals
        self.baked = out
        return out

    def head(self, t, pad=1.0):
        """World box around the head at t (from the targets), for the camera."""
        g = lambda k: self.target(k, t)  # noqa
        a1 = math.radians(g("n1"))
        a2 = a1 + math.radians(g("n2"))
        a3 = a2 + math.radians(g("h"))
        f = 1.75 + 1.8 * math.cos(a1) + 1.75 * math.cos(a2) + 1.3 * math.cos(a3)
        z = 2.85 + 1.8 * math.sin(a1) + 1.75 * math.sin(a2) + 1.3 * math.sin(a3)
        s = g("sc")
        x = g("x") - f * s          # yaw 90: forward = -x
        zc = g("z") + z * s
        return dict(pos=(x, g("y"), zc - 3.2 * pad), size=(7.5 * pad, 5.0, 6.4 * pad))

    def prop(self):
        b = self.bake()
        n = len(b["x"])
        T = [i / FPS for i in range(n)]
        path = [(T[i], b["x"][i], b["y"][i], b["yaw"][i], b["z"][i], b["pitch"][i], b["sc"][i]) for i in range(n)]
        lag = lambda k, i, d: b[k][max(0, i - d)]  # noqa
        piv = {
            "dr_body": [(T[i], b["body"][i], 0, 0) for i in range(n)],
            "dr_neck1": [(T[i], b["n1"][i], 0, b["turn"][i] * 0.3) for i in range(n)],
            "dr_neck2": [(T[i], b["n2"][i], 0, b["turn"][i] * 0.3) for i in range(n)],
            "dr_head": [(T[i], b["h"][i], b["tilt"][i], b["turn"][i] * 0.4) for i in range(n)],
            "dr_jaw": [(T[i], min(0.0, b["jaw"][i]), 0, 0) for i in range(n)],
            "dr_browL": [(T[i], 0, b["brow"][i], 0) for i in range(n)],
            "dr_browR": [(T[i], 0, -b["brow"][i], 0) for i in range(n)],
            "dr_wingL": [(T[i], 0, b["wing"][i], 0) for i in range(n)],
            "dr_wingR": [(T[i], 0, -b["wing"][i], 0) for i in range(n)],
            "dr_tail1": [(T[i], -12 + b["tailup"][i], 0, b["tail"][i]) for i in range(n)],
            "dr_tail2": [(T[i], 8 + b["tailup"][i] * 0.5, 0, lag("tail", i, 2) * 1.3) for i in range(n)],
            "dr_tail3": [(T[i], 8 + b["tailup"][i] * 0.5, 0, lag("tail", i, 4) * 1.6) for i in range(n)],
            "dr_fire": [(T[i], -8, 0, 0, max(0.001, b["fire"][i])) for i in range(n)],
            "dr_firelight": [(T[i], 0, 0, 0, (0.3 + 0.12 * math.sin(T[i] * 47)) * min(1.0, b["fire"][i] / 0.15)
                              if b["fire"][i] > 0.01 else 0.0) for i in range(n)],
        }
        for s in "LR":
            piv["dr_pupil" + s] = [(T[i], 0, 0, 0, max(0.05, b["pupil"][i])) for i in range(n)]
            piv["dr_lid" + s] = [(T[i], 0, 0, 0, 1, 1, min(1.0, b["lid"][i])) if b["lid"][i] > 0.03
                                 else (T[i], 0, 0, 0, 0.001) for i in range(n)]
            piv["dr_tear" + s] = [(T[i], 0, 0, 0, 1, 1, min(1.2, b["tear"][i])) if b["tear"][i] > 0.03
                                  else (T[i], 0, 0, 0, 0.001) for i in range(n)]
        for j in range(8):
            piv["dr_f%d" % j] = [(T[i], T[i] * 400 + j * 40, T[i] * 300, j * 25,
                                  1.0 + 0.3 * math.sin(T[i] * 38 + j * 1.9)) for i in range(n)]
        return dict(kind="turkey", style="dragon", pos=(self.start["x"], 0.0, self.start["z"]), yaw=90.0, scale=SC,
                    no_hide=True, path=path, piv=piv)


def build():
    del SFX[:]
    S = anim.Scene("knight_dragon", duration=DUR, set_name="castle")
    S.no_holes = True           # his crouches must not break the floor
    K = S.actor("knight", avatar="jax", x=-12.0, y=0.0, yaw=-90)
    K.worn = "knight"
    K.held = [["sword", 0.0, 99.0]]
    D = Dragon(z=70.0, wing=60.0, n1=30.0, h=-60.0)

    def tremble(t0, t1, amp=2.5, hz=13.0):
        def lay(a, t):
            if t0 <= t <= t1:
                s = math.sin(2 * math.pi * hz * t)
                return {"torso.roll": amp * s, "head.tilt": -amp * 0.8 * s, "larm.raise": amp * s, "rarm.raise": -amp * s}
            return {}
        K.layers.append(lay)

    NCAM = [0]

    def cam(t, tx, tz, dist, az, el=4.0, ty=0.0, fov=45.0, push=0.14, dur=2.0, orbit=None, rise=0.0, follow=False,
            crash=None):
        """Hard cut to an orbit camera that never sits still: target (tx, ty, tz), az 0 = from +y, -90 = from +x.
        push = push-in over dur, orbit = degrees swung round the subject (default: 7, alternating side),
        rise = target lift, follow = ride along with the knight (tx/ty are then offsets from him),
        crash = start this much further away and slam in over 0.22 s. A slow drift and a hand-held sway go on
        after the move ends."""
        NCAM[0] += 1
        sgn = 1 if NCAM[0] % 2 else -1
        orbit = 7.0 * sgn if orbit is None else orbit
        d0 = dist * (1 + crash) if crash else dist
        c = S.cut(t, tx=tx, ty=ty, tz=tz, dist=d0, az=az - orbit * 0.5, el=el, fov=fov)
        if crash:
            c.move(t, 0.22, dist=dist)
            c.move(t + 0.22, dur, dist=dist * (1 - push), az=az + orbit * 0.5, tz=tz + rise)
        else:
            c.move(t, dur, dist=dist * (1 - push), az=az + orbit * 0.5, tz=tz + rise)
        c.layer(anim.drift(t + dur, dist=-0.02 * dist, az=0.25 * orbit))
        c.layer(lambda tt, t0=t, k=NCAM[0]: {"tx": 0.06 * math.sin((tt - t0) * 2.3 + k), "tz": 0.05 * math.sin((tt - t0) * 3.1 + 2 * k),
                                             "roll": 0.5 * math.sin((tt - t0) * 1.7 + k)})
        if follow:
            c.follow(K, lag=0.06)
        return c
    def kx(t):
        C.prepare(S)
        return K.value("root.x", t), K.value("root.y", t)

    def kc(t, dist=10.0, az=-55.0, el=3.0, dz=4.3, at=None, **kw):
        x, y = kx(t if at is None else at)
        return cam(t, x, dz, dist, az, el, ty=y, **kw)

    def hc(t, dist=20.0, az=55.0, el=-6.0, at=None, **kw):
        b = D.head(t if at is None else at)
        return cam(t, b["pos"][0], b["pos"][2] + 3.2, dist, az, el, **kw)

    def punch(c, t, amt=0.14):
        d = c.ch["dist"].sample(t + 0.12)
        c.move(t, 0.12, dist=d * (1 - amt))

    GUARD = {"rarm.swing": 88, "rarm.raise": 0, "larm.swing": 0, "larm.raise": 6, "larm.twist": 0}
    DOWN = {"rarm.swing": 0, "rarm.raise": 8, "larm.swing": 0, "larm.raise": 6, "larm.twist": 0}

    # ---------------------------------------------------------------- 0.0  asleep on guard duty
    A.pose(K, 0.0, dict(GUARD, **{"head.nod": 12, "torso.pitch": 5, "head.tilt": 10}), face="sleep")
    K.move(0.2, 0.3, {"head.nod": 18}); K.move(0.5, 0.2, {"head.nod": 10})
    kc(0.0, dist=9.5, az=-58, el=0, push=0.12)
    S.caption(0.1, 0.62, "z z z", "sub")
    sfx(0.0, "amb_night", 0.5)
    sfx(0.1, "snore", 0.6)

    # ---------------------------------------------------------------- 0.62  the dragon drops in
    D.to(0.55, 0.27, z=0.0)
    D.to(0.80, 0.07, body=7, n1=18, h=-40, wing=-8, tailup=18)
    D.to(0.95, 0.2, body=0, n1=48, h=-70, wing=24, tailup=0)
    c = cam(0.62, 1.0, 7.5, 29.0, 70.0, el=2.0, push=0.1, dur=1.0, crash=0.45, orbit=-10, rise=1.5)
    C.shake(c, 0.82, 1.3)
    S.effect(0.82, "dust", pos=(7.0, 0.0, 0.0), n=14, size=1.7, spread=8.0, dur=0.7)
    S.effect(0.82, "impact", pos=(7.0, 0.0, 0.0), style="ground", radius=7.0, n=9, frames=4)
    sfx(0.5, "whoosh_1", 1.0); sfx(0.82, "boom", 1.0); sfx(0.82, "metal_heavy_2", 0.5)
    K.face(0.84, "shock")
    J.hop(K, 0.84, height=1.1, scene=S)
    S.caption(0.84, 1.5, "BOOM", "title")

    # ---------------------------------------------------------------- 1.6  he looks up... and up
    A.pose(K, 1.55, dict(GUARD, **{"head.nod": -26, "torso.pitch": -6}), face="shock")
    c = kc(1.6, dist=7.0, az=-64, el=-6, dz=4.3, push=0.22, dur=0.9, orbit=12, rise=0.4)
    K.face(2.05, "terror")
    punch(c, 2.05, 0.12)
    tremble(2.05, 2.55)
    sfx(1.62, "ui_question_1", 0.5); sfx(2.05, "gasp", 0.8)

    # ---------------------------------------------------------------- 2.55  ROAR
    D.to(1.5, 0.3, h=-105, brow=24, lid=0.3)                 # glaring down at him
    D.to(2.6, 0.3, h=-60, n1=58, jaw=0, wing=40)               # breath in
    D.to(2.98, 0.09, h=-112, n1=40, jaw=-46, wing=62, pupil=0.75, brow=28, body=5)
    D.layer("h", 3.0, 3.9, lambda t: 3.0 * math.sin(t * 60))
    D.layer("wing", 3.0, 3.9, lambda t: 9.0 * math.sin(t * 30))
    c = hc(2.55, dist=25, az=56, el=-14, at=3.2, push=0.1, dur=1.3, orbit=18)
    punch(c, 2.98, 0.22)
    C.shake(c, 2.98, 3.92)
    S.caption(2.98, 3.9, "ROOOAR!", "title")
    sfx(2.6, "inhale", 0.7); sfx(2.98, "roar", 1.0)

    # ---------------------------------------------------------------- 3.95  blown back, gulp, brave face
    K.move(2.98, 0.2, {"root.x": -13.4, "torso.pitch": -22, "head.nod": -18, "larm.swing": -50, "rarm.swing": 40})
    K.face(2.98, "scream")
    tremble(2.98, 3.9, amp=4.0, hz=16.0)
    D.to(3.92, 0.2, jaw=0, h=-105, n1=48, wing=24, body=0, brow=22, pupil=1.0)
    c = kc(3.95, dist=9.5, az=-50, el=2, at=4.2, push=-0.1, dur=1.0, crash=-0.3, orbit=-10)
    A.pose(K, 3.98, dict(DOWN, **{"torso.pitch": -8, "head.nod": -16}), face="worried")
    K.move(4.45, 0.12, {"head.nod": 14}); K.move(4.62, 0.12, {"head.nod": -14})        # gulp
    sfx(4.47, "gulp", 0.9)
    A.pose(K, 5.0, {"rarm.swing": 172, "rarm.raise": -8, "larm.swing": 35, "larm.raise": 20, "torso.pitch": -6,
                    "head.nod": -12}, face="angry")
    punch(c, 5.0, 0.18)
    S.effect(5.1, "sparkle", pos=(-13.2, 0.5, 9.6), size=1.3)
    S.caption(5.0, 5.75, "FOR THE KING!", "title")
    sfx(5.0, "sword_ring", 0.9); sfx(5.0, "ui_confirm_1", 0.4)

    # ---------------------------------------------------------------- 5.8  CHARGE (he runs at the camera)
    K.face(5.82, "furious")
    te = W.walk(K, 5.85, -7.5, 0.0, scene=S, gait="run")
    c = cam(5.8, -8.5, 3.6, 11.5, -68.0, el=1.0, push=0.25, dur=0.9, orbit=-18, rise=0.4)
    C.shake(c, 5.9, te, amp=0.008)
    S.caption(5.85, 6.7, "CHAAARGE!", "title")
    sfx(5.85, "yell", 0.8)
    for i in range(6):
        sfx(5.95 + i * 0.125, "step_concrete_%d" % (i % 5), 0.7)
        sfx(5.95 + i * 0.125, "metal_%d" % (i % 5), 0.25)

    # ---------------------------------------------------------------- 6.85  the dragon is not impressed
    D.to(5.8, 0.25, brow=0, lid=0.52, h=-108, tilt=8)
    c = hc(6.85, dist=19, az=54, el=-8, at=6.9, push=0.12, dur=0.7, orbit=-10)
    D.to(6.95, 0.08, lid=1.0); D.to(7.08, 0.08, lid=0.52)      # slow blink
    D.to(7.2, 0.25, h=-70, n1=60, n2=10, tilt=0, lid=0.2, brow=22)   # breath in
    sfx(6.95, "ui_toggle_1", 0.4); sfx(7.2, "inhale", 0.8)

    # ---------------------------------------------------------------- 7.55  FIRE
    D.to(7.52, 0.08, h=-115, jaw=-40, brow=28, wing=50)
    D.to(7.58, 0.1, fire=0.42)
    D.layer("h", 7.6, 9.2, lambda t: 2.0 * math.sin(t * 50))
    A.pose(K, 7.5, {"larm.swing": 42, "larm.twist": 85, "larm.raise": 0, "rarm.swing": -30, "torso.pitch": 12,
                    "head.nod": 8}, face="terror")
    K.move(7.6, 0.2, {"root.z": -0.25})
    tremble(7.6, 9.3, amp=3.0, hz=15.0)
    c = cam(7.55, -2.5, 6.5, 42.0, -20.0, el=3.0, push=0.12, dur=0.8, crash=0.3, orbit=10, rise=-0.8)
    C.shake(c, 7.6, 8.25)
    S.caption(7.6, 8.2, "FWOOOSH", "title")
    sfx(7.58, "fire", 1.0)
    c = cam(8.25, -5.5, 6.0, 18.0, 78.0, el=-6.0, ty=-0.6, push=0.2, dur=0.6, orbit=8)      # from behind him, into the fire
    C.shake(c, 8.25, 8.85, amp=0.012)
    K.face(8.5, "pain")
    c = hc(8.85, dist=22, az=62, el=-4, at=8.9, push=0.15, dur=0.45, orbit=-12)
    C.shake(c, 8.85, 9.3, amp=0.01)
    D.to(9.25, 0.12, fire=0.0)
    D.to(9.3, 0.2, jaw=0, h=-108, wing=24, brow=0, lid=0.0)
    S.effect(9.3, "dust", pos=(-9.0, 0.0, 0.3), n=6, size=0.8, spread=2.5, dur=0.6)

    # ---------------------------------------------------------------- 9.4  toasted
    A.pose(K, 9.36, dict(DOWN, **{"torso.pitch": 0, "head.nod": 0}), face="blank")
    K.move(9.4, 0.15, {"root.z": 0.0})
    c = kc(9.4, dist=8.5, az=-60, el=0, dz=4.4, push=0.1, dur=0.7, orbit=6)
    for i in range(3):
        S.effect(9.45 + i * 0.22, "dust", pos=(-7.5, 0.0, 5.9), n=3, size=0.45, spread=0.9, dur=0.7)
    K.move(9.75, 0.05, {"head.tilt": 14}); K.move(10.0, 0.05, {"head.tilt": 0})
    sfx(9.42, "sizzle", 0.7); sfx(9.75, "ui_pop_2", 0.6)
    K.face(10.12, "furious")
    punch(c, 10.12, 0.16)
    J.hop(K, 10.14, height=0.6, scene=S)
    sfx(10.12, "grr", 0.8)

    # ---------------------------------------------------------------- 10.5  he runs in and bonks the toe
    D.to(10.3, 0.4, n1=70, n2=20, h=-165, tilt=-6)            # watching him run in under its chin
    te = W.walk(K, 10.52, 1.3, 2.3, scene=S, gait="run")
    c = cam(10.5, 1.5, 3.4, 13.0, -24.0, el=1.0, push=0.15, dur=1.0, orbit=-14, follow=True)
    for i in range(8):
        sfx(10.6 + i * 0.125, "step_concrete_%d" % (i % 5), 0.7)
    tb = max(te + 0.05, 11.55)
    A.pose(K, tb - 0.2, {"rarm.swing": 178, "torso.pitch": -10, "larm.swing": 20}, face="furious")
    A.pose(K, tb, {"rarm.swing": 28, "torso.pitch": 16, "larm.swing": -20})
    c = cam(tb - 0.22, 2.4, 2.4, 10.5, -16.0, el=3.0, ty=2.3, push=0.18, dur=0.3, orbit=8)
    S.effect(tb + 0.06, "impact", pos=(3.0, 2.8, 1.6), radius=1.3)
    S.effect(tb + 0.06, "sparkle", pos=(3.0, 3.0, 1.8), size=0.9)
    C.shake(c, tb + 0.06, tb + 0.2, amp=0.01)
    S.caption(tb + 0.06, tb + 0.7, "bonk", "title")
    sfx(tb - 0.15, "whoosh_0", 0.6); sfx(tb + 0.06, "bonk", 1.0)
    A.pose(K, tb + 0.42, "hips", face="smug")
    t = tb + 0.95

    # ---------------------------------------------------------------- the dragon's feelings are hurt
    D.to(tb + 0.3, 0.35, n1=48, n2=22, h=-92, tilt=0, lid=0.0, brow=0, pupil=1.0)
    c = hc(t, dist=19, az=50, el=-8, at=t + 0.3, push=0.28, dur=1.2, orbit=-14)
    D.to(t + 0.1, 0.08, lid=1.0); D.to(t + 0.22, 0.08, lid=0.0)         # blink
    D.to(t + 0.5, 0.2, pupil=1.45, brow=-26, tilt=6)
    D.layer("jaw", t + 0.55, t + 1.2, lambda tt: -5.0 + 5.0 * math.sin(tt * 55))     # wobbling lip
    D.to(t + 0.85, 0.3, tear=0.5)
    sfx(t + 0.1, "ui_toggle_0", 0.4); sfx(t + 0.5, "whimper", 0.9)
    t += 1.25
    # ---------------------------------------------------------------- WAAAH
    D.to(t, 0.12, n1=62, n2=22, h=-48, jaw=-46, tear=1.0, wing=-6, tilt=0, body=-4)
    D.layer("h", t, t + 1.2, lambda tt: 4.0 * math.sin(tt * 34))
    D.layer("turn", t, t + 1.2, lambda tt: 9.0 * math.sin(tt * 9))
    c = cam(t, 3.0, 9.5, 36.0, -32.0, el=1.0, push=-0.06, dur=1.0, crash=-0.4, orbit=12)
    C.shake(c, t, t + 1.15)
    S.caption(t, t + 1.15, "WAAAAH!", "title")
    sfx(t, "wail", 1.0)
    A.pose(K, t + 0.05, {"larm.swing": 60, "larm.raise": 30, "rarm.swing": 60, "rarm.raise": 30, "torso.pitch": -14,
                         "head.nod": -30}, face="shock")
    J.hop(K, t + 0.05, height=0.7, scene=S)
    te = W.walk(K, t + 0.5, -16.0, 0.0, scene=S, gait="scurry")
    for i in range(16):
        sfx(t + 0.6 + i * 0.085, "step_concrete_%d" % (i % 5), 0.5)
    t = max(te + 0.05, t + 1.2)
    W.turn(K, t, -90, scene=S)
    t_sob = t
    D.to(t, 0.2, h=-70, n1=55, jaw=-30, body=0)

    # ---------------------------------------------------------------- oh no. what have I done
    A.pose(K, t + 0.25, dict(DOWN, **{"head.nod": -18}), face="worried")
    c = kc(t + 0.05, dist=9.5, az=-55, el=0, at=t + 0.4, push=0.12, dur=2.0, orbit=-16)
    A.look(K, t + 0.6, turn=45, scene=S); A.look(K, t + 0.9, turn=-45, scene=S); A.look(K, t + 1.2, turn=0, nod=-16, scene=S)
    sfx(t + 0.3, "sob", 0.7); sfx(t + 1.2, "sob", 0.6)
    A.pose(K, t + 1.45, {"larm.swing": 140, "larm.twist": -30, "head.nod": 18, "torso.pitch": 6, "rarm.swing": 0},
           face="sad")                                                               # facepalm (free hand)
    sfx(t + 1.5, "hit_soft_light_1", 0.6)
    ti = t + 2.15                                                                    # idea!
    K.face(ti, "joy")
    J.hop(K, ti, height=0.6, scene=S)
    S.effect(ti + 0.05, "sparkle", pos=(-16.0, 0.6, 7.6), size=1.2)
    sfx(ti, "ui_confirm_3", 0.8)
    K.held = [["sword", 0.0, ti + 0.3], ["cookie_big", ti + 0.34, 99.0]]
    A.pose(K, ti + 0.3, {"rarm.swing": 112, "rarm.raise": 0, "larm.swing": 0, "larm.raise": 8, "larm.twist": 0,
                         "head.nod": -10, "torso.pitch": 0}, face="happy")
    c = kc(ti + 0.3, dist=9.0, az=-52, el=0, dz=4.4, at=ti + 0.5, push=0.15, dur=0.8, crash=0.35, orbit=8)
    S.effect(ti + 0.5, "sparkle", pos=(-14.2, 0.6, 5.0), n=4, area=0.7, size=0.7)
    S.caption(ti + 0.4, ti + 1.1, "...cookie?", "title")
    sfx(ti + 0.4, "ui_pop_4", 0.7); sfx(ti + 0.5, "twinkle", 0.7)
    t = ti + 1.15
    D.layer("jaw", t_sob, t - 0.3, lambda tt: 12.0 * math.sin(tt * 12))               # sobbing until the sniff
    D.layer("h", t_sob, t - 0.3, lambda tt: 5.0 * math.sin(tt * 12))

    # ---------------------------------------------------------------- sniff
    D.to(t - 0.25, 0.2, tear=0.0, jaw=0, brow=-10, pupil=1.45, h=-104, n1=50, tilt=14, wing=24)
    c = hc(t, dist=18, az=48, el=-8, push=0.2, dur=0.8, orbit=12)
    D.layer("h", t + 0.15, t + 0.7, lambda tt: 3.0 * math.sin(tt * 40))                # sniffing
    sfx(t + 0.15, "sniff", 0.8); sfx(t + 0.42, "sniff", 0.8)
    t += 0.8

    # ---------------------------------------------------------------- the head comes down for the cookie
    D.to(t, 0.5, n1=30, n2=-60, h=12, tilt=0, brow=-6)
    A.pose(K, t + 0.1, {"rarm.swing": 104, "larm.swing": -20, "torso.pitch": -8, "head.nod": -10}, face="worried")
    tremble(t + 0.2, t + 0.95, amp=2.0)
    c = cam(t, -12.0, 4.0, 27.0, -12.0, el=2.0, push=0.16, dur=1.0, orbit=-18, rise=0.3)
    sfx(t, "whoosh_2", 0.5)
    tc = t + 0.95
    D.to(tc - 0.22, 0.12, jaw=-38)
    D.to(tc - 0.1, 0.1, x=4.6)                      # quick lunge for the bite...
    D.to(tc, 0.05, jaw=0, n1=24)
    D.to(tc + 0.12, 0.3, n1=30, x=8.0)              # ...and straight back out of his space
    K.held[1][2] = tc
    S.effect(tc + 0.02, "impact", pos=(-14.3, 0.8, 4.4), radius=1.5)
    K.face(tc, "shock")
    A.pose(K, tc + 0.04, {"rarm.swing": 150, "larm.swing": 150, "torso.pitch": -14, "head.nod": -6})
    J.hop(K, tc + 0.04, height=0.8, scene=S)
    punch(c, tc, 0.12)
    S.caption(tc, tc + 0.6, "CHOMP", "title")
    sfx(tc, "chomp", 1.0)
    t = tc + 0.6

    # ---------------------------------------------------------------- yum
    D.to(t - 0.15, 0.15, lid=1.0, brow=-12)
    D.layer("jaw", t - 0.1, t + 0.75, lambda tt: -7.0 + 7.0 * math.sin(tt * 26))       # chewing
    D.layer("tail", t - 0.1, DUR, lambda tt: 24.0 * math.sin(tt * 13))                 # happy tail
    c = hc(t, dist=15, az=42, el=2, push=0.18, dur=1.0, orbit=16)
    for i in range(3):
        sfx(t + 0.02 + i * 0.24, "crunch", 0.7)
    D.to(t + 0.8, 0.1, h=30); D.to(t + 0.95, 0.12, h=12)                               # gulp
    sfx(t + 0.82, "gulp", 0.9)
    hb = D.head(t + 1.0)
    S.effect(t + 1.0, "sparkle", pos=(hb["pos"][0], 3.0, hb["pos"][2] + 5.0), n=5, area=2.2, size=1.3)
    sfx(t + 1.0, "twinkle", 0.8)
    D.to(t + 1.0, 0.1, lid=0.0, pupil=1.5, brow=-6)
    t += 1.35

    # ---------------------------------------------------------------- a big friendly headbutt
    A.pose(K, t - 0.3, dict(DOWN), face="happy")
    c = cam(t, -12.5, 4.0, 27.0, -16.0, el=2.0, push=0.1, dur=0.6, orbit=10)
    D.to(t + 0.1, 0.12, x=6.5, n1=42)
    D.to(t + 0.25, 0.1, x=3.4, n1=22, h=20, lid=1.0)
    D.to(t + 0.5, 0.3, x=8.0, n1=30, h=12)
    th = t + 0.33
    FL.fall_back(K, th, scene=S)
    K.face(th, "dizzy")
    S.effect(th, "impact", pos=(-14.8, 0.8, 3.6), radius=1.6)
    S.effect(th + 0.2, "dust", pos=(-18.0, 0.0, 0.0), n=7, size=0.7, spread=2.5)
    C.shake(c, th, th + 0.25, amp=0.012)
    sfx(th, "punch_2", 0.9); sfx(th + 0.2, "bodyfall_1", 0.9); sfx(th + 0.22, "metal_heavy_0", 0.7)
    t = th + 1.0

    # ---------------------------------------------------------------- friends
    D.to(t - 0.2, 0.2, lid=0.0, pupil=1.5, brow=-4, tilt=10)
    tg = FL.get_up(K, t - 0.1, scene=S)
    K.face(t + 0.15, "joy")
    tw = max(t + 0.55, (tg or t) + 0.1)
    A.pose(K, tw, "tada", face="love")
    x, y = kx(tw)
    c = cam(t, x + 4.0, 4.4, 26.0, -30.0, el=2.0, push=0.15, dur=1.2, orbit=-16)
    sfx(tw, "ui_confirm_0", 0.8); sfx(tw, "twinkle", 0.8)
    S.effect(tw + 0.1, "sparkle", pos=(x, 1.0, 6.8), n=6, area=2.5, size=1.0)
    # one last sneeze
    ts = tw + 0.75
    D.to(ts - 0.4, 0.3, n1=44, h=-20, lid=0.6, jaw=-12, tilt=0)
    D.to(ts, 0.06, n1=28, h=4, jaw=-34, lid=1.0)
    D.to(ts + 0.02, 0.05, fire=0.22); D.to(ts + 0.3, 0.1, fire=0.0)
    D.to(ts + 0.38, 0.2, jaw=0, lid=0.0, pupil=0.8, brow=-14, n1=48, n2=22, h=-100)     # oops (head back up)
    A.pose(K, ts + 0.05, dict(DOWN), face="blank")
    c = kc(ts + 0.42, dist=8.0, az=-60, el=0, dz=4.4, at=ts + 0.6, push=0.18, dur=1.2, orbit=8)
    for i in range(3):
        S.effect(ts + 0.45 + i * 0.2, "dust", pos=(x, 0.0, 5.9), n=3, size=0.45, spread=0.9, dur=0.7)
    S.caption(ts + 0.02, ts + 0.38, "ACHOO", "title")
    S.caption(ts + 0.8, DUR, "...friends.", "title")
    sfx(ts - 0.4, "inhale", 0.6); sfx(ts, "sneeze", 1.0); sfx(ts + 0.45, "sizzle", 0.6); sfx(ts + 0.9, "ui_pop_1", 0.6)
    global END
    END = ts + 1.8
    S.duration = min(DUR, END)
    S.props.append(D.prop())
    return S


END = DUR
