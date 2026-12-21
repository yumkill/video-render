"""Sound for scenes/knight_dragon.py: reads the scene's SFX cue list, mixes the bundled effects (assets/sfx)
with synthesized ones (roar, fire, crying, bonk...) and a small lute-and-drum tune that follows the story.

    python bounce/tools/kd_sound.py <out.wav>
Everything synthesized here is made from scratch with numpy (no samples), so it is free to use.
"""
import os
import sys

import numpy as np
import soundfile as sf
from scipy import signal

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, os.path.join(os.path.dirname(HERE), "scenes"))
SR = 48000
rng = np.random.default_rng(4)


def tt(d):
    return np.arange(int(d * SR)) / SR


def env(n, a=0.01, r=0.1):
    e = np.ones(n)
    na, nr = max(1, int(a * SR)), max(1, int(r * SR))
    e[:na] = np.linspace(0, 1, na)[:len(e[:na])]
    e[-nr:] *= np.linspace(1, 0, nr)[-len(e[-nr:]):]
    return e


def filt(x, lo=None, hi=None, order=2):
    if lo and hi:
        sos = signal.butter(order, [lo, hi], "bandpass", fs=SR, output="sos")
    elif lo:
        sos = signal.butter(order, lo, "highpass", fs=SR, output="sos")
    else:
        sos = signal.butter(order, hi, "lowpass", fs=SR, output="sos")
    return signal.sosfilt(sos, x)


def noise(d):
    return rng.uniform(-1, 1, int(d * SR))


def saw(freq):
    ph = np.cumsum(freq) / SR
    return 2 * (ph % 1.0) - 1


def glide(d, pts):
    """Frequency curve through (fraction, Hz) points."""
    t = np.linspace(0, 1, int(d * SR))
    return np.interp(t, [p[0] for p in pts], [p[1] for p in pts])


def voice(d, pts, vib=0.0, vib_hz=6.0, formants=(700, 1100), rough=0.0, a=0.03, r=0.12):
    f = glide(d, pts)
    t = tt(d)[:len(f)]
    f = f * (1 + vib * np.sin(2 * np.pi * vib_hz * t))
    x = saw(f)
    if rough:
        x *= 1 - rough * (0.5 + 0.5 * np.sin(2 * np.pi * 31 * t))
    y = sum(filt(x, fm * 0.8, fm * 1.25) for fm in formants) + 0.25 * filt(x, hi=500)
    return y * env(len(y), a, r)


def make(name):
    if name == "boom":
        t = tt(1.1)
        x = np.sin(2 * np.pi * np.cumsum(glide(1.1, [(0, 95), (0.2, 50), (1, 32)])) / SR) * np.exp(-t * 3.2)
        return 1.2 * x + 0.6 * filt(noise(1.1), hi=260) * np.exp(-t * 6)
    if name == "roar":
        d = 1.0
        t = tt(d)
        x = voice(d, [(0, 60), (0.12, 95), (0.7, 82), (1, 55)], vib=0.05, vib_hz=9, formants=(320, 620, 950), rough=0.75,
                  a=0.05, r=0.25)
        return 1.3 * x + 0.5 * filt(noise(d), 150, 900) * env(len(t), 0.05, 0.3)
    if name == "inhale":
        d = 0.34
        return 0.35 * filt(noise(d), 700, 2600) * np.linspace(0.1, 1, int(d * SR)) ** 2 * env(int(d * SR), 0.02, 0.03)
    if name == "fire":
        d = 1.75
        n = int(d * SR)
        wob = 0.6 + 0.4 * np.abs(signal.resample(rng.normal(size=60), n))
        return (0.9 * filt(noise(d), 120, 1400) + 0.5 * filt(noise(d), hi=140)) * np.clip(wob, 0, 1.4) * env(n, 0.05, 0.2)
    if name == "sizzle":
        d = 0.7
        return 0.3 * filt(noise(d), lo=3800) * np.exp(-tt(d) * 4.5)
    if name == "snore":
        d = 0.5
        t = tt(d)
        return 0.5 * filt(noise(d), 110, 420) * (0.5 + 0.5 * np.sin(2 * np.pi * 26 * t)) * np.sin(np.pi * t / d) ** 2
    if name == "gasp":
        d = 0.28
        return 0.5 * filt(noise(d), 900, 3200) * np.linspace(0.2, 1, int(d * SR)) * env(int(d * SR), 0.02, 0.03)
    if name == "gulp":
        d = 0.16
        return 0.8 * np.sin(2 * np.pi * np.cumsum(glide(d, [(0, 170), (0.5, 330), (1, 140)])) / SR) * env(int(d * SR), 0.01, 0.05)
    if name == "sword_ring":
        t = tt(0.9)
        return 0.3 * sum(np.sin(2 * np.pi * f * t) * np.exp(-t * (4 + i * 2)) for i, f in enumerate((2093, 3140, 4710, 6290)))
    if name == "yell":
        return 0.7 * voice(0.85, [(0, 210), (0.15, 300), (0.8, 290), (1, 250)], vib=0.03, vib_hz=7, formants=(800, 1250, 2600))
    if name == "grr":
        return 0.7 * voice(0.38, [(0, 150), (1, 125)], formants=(500, 1000), rough=0.8)
    if name == "bonk":
        t = tt(0.3)
        return np.sin(2 * np.pi * 440 * t) * np.exp(-t * 22) + 0.6 * np.sin(2 * np.pi * 880 * t) * np.exp(-t * 40)
    if name == "whimper":
        return 0.5 * voice(0.65, [(0, 520), (0.3, 640), (0.6, 480), (1, 560)], vib=0.04, vib_hz=11, formants=(900, 1500), a=0.08, r=0.2)
    if name == "wail":
        return 0.85 * voice(1.2, [(0, 300), (0.1, 440), (0.6, 400), (1, 300)], vib=0.07, vib_hz=7, formants=(850, 1300, 2500), rough=0.2, a=0.05, r=0.2)
    if name == "sob":
        a = voice(0.22, [(0, 380), (1, 300)], formants=(850, 1300))
        return 0.55 * np.concatenate([a, np.zeros(int(0.1 * SR)), 0.8 * voice(0.22, [(0, 350), (1, 270)], formants=(850, 1300))])
    if name == "sniff":
        d = 0.14
        return 0.4 * filt(noise(d), lo=1400) * np.linspace(0.1, 1, int(d * SR)) ** 2 * env(int(d * SR), 0.01, 0.02)
    if name == "chomp":
        t = tt(0.22)
        return np.sin(2 * np.pi * 110 * t) * np.exp(-t * 25) + 0.7 * filt(noise(0.22), 1500, 5000) * np.exp(-t * 45)
    if name == "crunch":
        d = 0.13
        g = (rng.uniform(size=int(d * SR)) > 0.985).astype(float)
        return 0.9 * filt(signal.lfilter([1], [1, -0.6], g * rng.uniform(-1, 1, len(g))), 1500, 7000) * env(len(g), 0.005, 0.04) * 3
    if name == "twinkle":
        out = np.zeros(int(0.6 * SR))
        for i, f in enumerate((1568, 2093, 2637, 3136, 4186)):
            t = tt(0.3)
            s = int(i * 0.055 * SR)
            out[s:s + len(t)] += 0.2 * np.sin(2 * np.pi * f * t) * np.exp(-t * 14)
        return out
    if name == "hit":                                  # racket on shuttlecock
        t = tt(0.12)
        return np.sin(2 * np.pi * 620 * t) * np.exp(-t * 60) + 0.8 * filt(noise(0.12), 1800, 7000) * np.exp(-t * 80)
    if name == "smash":
        t = tt(0.5)
        return (np.sin(2 * np.pi * np.cumsum(glide(0.5, [(0, 260), (0.3, 70), (1, 45)])) / SR) * np.exp(-t * 9)
                + 0.9 * filt(noise(0.5), 1200, 8000) * np.exp(-t * 30))
    if name == "rise":
        d = 1.1
        return 0.35 * np.sin(2 * np.pi * np.cumsum(glide(d, [(0, 300), (1, 1500)])) / SR) * env(int(d * SR), 0.05, 0.1)
    if name == "tick":
        t = tt(0.08)
        return np.sin(2 * np.pi * 300 * t) * np.exp(-t * 60) + 0.4 * filt(noise(0.08), 1000, 4000) * np.exp(-t * 90)
    if name == "slide_down":
        d = 1.2
        return 0.4 * np.sin(2 * np.pi * np.cumsum(glide(d, [(0, 1500), (1, 220)])) / SR) * env(int(d * SR), 0.03, 0.15)
    if name == "rumble":
        d = 0.8
        t = tt(d)
        return (0.9 * filt(noise(d), hi=160) + 0.4 * filt(noise(d), 200, 700)) * (0.6 + 0.4 * np.sin(2 * np.pi * 17 * t)) * env(len(t), 0.05, 0.15)
    if name == "sad":                                  # wah-wah-waaah
        parts = [voice(dd, [(0, f), (1, f * 0.97)], formants=(500, 900), a=0.03, r=0.08) for f, dd in ((233, 0.3), (220, 0.3), (208, 0.3))]
        parts.append(voice(0.8, [(0, 196), (1, 170)], vib=0.04, vib_hz=5, formants=(500, 900), a=0.03, r=0.3))
        return 0.6 * np.concatenate(parts)
    if name == "sea":                                  # a bed of slow waves for the whole scene
        d = 22.0
        t = tt(d)
        return (filt(noise(d), 200, 1400) * (0.55 + 0.45 * np.sin(2 * np.pi * 0.23 * t) ** 2) + 0.4 * filt(noise(d), hi=220)) * env(len(t), 0.5, 0.5)
    if name == "spray":
        d = 0.5
        return 0.5 * filt(noise(d), lo=2500) * env(int(d * SR), 0.01, 0.3)
    if name == "blub":
        parts = []
        for f in (220, 300, 260, 380, 330, 460):
            dd = 0.09
            parts += [np.sin(2 * np.pi * np.cumsum(glide(dd, [(0, f), (1, f * 1.7)])) / SR) * env(int(dd * SR), 0.01, 0.03), np.zeros(int(0.05 * SR))]
        return 0.7 * np.concatenate(parts)
    if name == "splash":
        d = 0.7
        t = tt(d)
        return 0.9 * filt(noise(d), 300, 6000) * np.exp(-t * 6) + 0.5 * filt(noise(d), hi=300) * np.exp(-t * 9)
    if name == "creak":
        return 0.6 * voice(0.7, [(0, 90), (0.4, 130), (1, 80)], formants=(400, 1300), rough=0.9, a=0.1, r=0.2)
    if name == "jaws":                                 # two low notes, getting faster
        parts = []
        for gap in (0.5, 0.42, 0.34, 0.26, 0.2, 0.16, 0.13, 0.11, 0.1, 0.1):
            for f in (82.4, 87.3):
                parts += [pluck(f, 0.22, 0.25), np.zeros(int(max(0.0, gap / 2 - 0.22) * SR))]
        return 0.9 * np.concatenate(parts)
    if name == "saber_on":
        d = 0.7
        t = tt(d)
        f = glide(d, [(0, 60), (0.25, 220), (1, 120)])
        x = saw(f)[:len(t)] * (0.7 + 0.3 * np.sin(2 * np.pi * 47 * t))
        return (filt(x, 80, 1800) + 0.5 * filt(noise(d), 2000, 7000) * np.exp(-t * 9)) * env(len(t), 0.02, 0.25)
    if name == "saber_hum":
        d = 0.6
        t = tt(d)
        x = saw(glide(d, [(0, 110), (0.5, 150), (1, 100)]))[:len(t)] * (0.6 + 0.4 * np.sin(2 * np.pi * 38 * t))
        return 0.6 * filt(x, 70, 1200) * env(len(t), 0.08, 0.2)
    if name == "saber_clash":
        d = 0.45
        t = tt(d)
        return (0.9 * filt(noise(d), 1500, 9000) * np.exp(-t * 16) + 0.7 * np.sin(2 * np.pi * 1900 * t) * np.exp(-t * 22)
                + 0.5 * saw(glide(d, [(0, 300), (1, 90)]))[:len(t)] * np.exp(-t * 9))
    if name == "ship_fly":
        d = 2.2
        t = tt(d)
        x = saw(glide(d, [(0, 420), (0.55, 180), (1, 70)]))[:len(t)]
        return (0.6 * filt(x, 90, 1600) + 0.7 * filt(noise(d), 150, 2500) * np.clip(t / 0.9, 0, 1)) * env(len(t), 0.3, 0.5)
    if name == "ship_up":
        d = 2.0
        t = tt(d)
        x = saw(glide(d, [(0, 70), (0.4, 160), (1, 520)]))[:len(t)]
        return (0.6 * filt(x, 90, 2200) + 0.6 * filt(noise(d), 200, 3000)) * env(len(t), 0.2, 0.6)
    if name == "blip":                                  # the alien talking
        parts = []
        for f in (880, 1320, 990, 1480, 1175, 1760):
            dd = 0.07
            parts += [0.6 * np.sin(2 * np.pi * np.cumsum(glide(dd, [(0, f), (1, f * 1.25)])) / SR) * env(int(dd * SR), 0.005, 0.02), np.zeros(int(0.03 * SR))]
        return np.concatenate(parts)
    if name == "ting":
        t = tt(0.5)
        return 0.5 * sum(np.sin(2 * np.pi * f * t) * np.exp(-t * (9 + i * 4)) for i, f in enumerate((1760, 2640, 4400)))
    if name == "plop":
        d = 0.14
        return np.sin(2 * np.pi * np.cumsum(glide(d, [(0, 420), (1, 160)])) / SR) * env(int(d * SR), 0.004, 0.06)
    if name == "hmm":
        return 0.6 * voice(0.5, [(0, 150), (0.5, 140), (1, 190)], formants=(350, 1100), a=0.06, r=0.15)
    if name in ("laugh", "laugh_low"):
        base = 300 if name == "laugh" else 170
        parts = []
        for i in range(5):
            f = base * (1.12 - 0.05 * i)
            parts += [voice(0.11, [(0, f * 1.15), (1, f)], formants=(800, 1250, 2500), a=0.01, r=0.04), np.zeros(int(0.06 * SR))]
        return 0.7 * np.concatenate(parts)
    if name == "sneeze":
        d = 0.32
        t = tt(d)
        return 0.8 * filt(noise(d), 500, 5000) * np.exp(-t * 9) + 0.5 * filt(noise(d), hi=500) * np.exp(-t * 6)
    return None


def pluck(freq, d=0.6, bright=0.5):
    n = int(SR / freq)
    buf = rng.uniform(-1, 1, n)
    out = np.empty(int(d * SR))
    for i in range(len(out)):
        out[i] = buf[i % n]
        buf[i % n] = (bright * buf[i % n] + (1 - bright) * buf[(i + 1) % n]) * 0.996
    return out * env(len(out), 0.002, 0.08)


def drum(low=True):
    t = tt(0.22)
    if low:
        return np.sin(2 * np.pi * np.cumsum(glide(0.22, [(0, 130), (1, 55)])) / SR) * np.exp(-t * 16)
    return 0.4 * filt(noise(0.22), lo=3500) * np.exp(-t * 40)


NOTE = {n: 146.83 * 2 ** (s / 12) for n, s in dict(D=0, E=2, F=3, G=5, A=7, B=9, C=10, d=12, e=14, f=15, g=17, a=19).items()}


def music(total, cue):
    out = np.zeros(int(total * SR) + SR)

    def add(t, x, g=1.0):
        s = int(t * SR)
        if 0 <= s < len(out) - len(x):
            out[s:s + len(x)] += x * g

    if cue.get("_style") == "space":                    # slow minor arpeggio over a low drone, drums when the fight starts
        tf = cue.get("saber_clash", total)
        arp = "DAdfaf" "CGCega".replace("c", "C") + "DAdfaf" "AEAeae".replace("E", "e")
        t, i = 0.1, 0
        while t < total - 1.0:
            ch = arp[i % len(arp)]
            add(t, pluck(NOTE[ch] * (2 if ch.islower() else 1), 0.9, 0.3), 0.3)
            if i % 6 == 0:
                add(t, pluck(NOTE[arp[i % len(arp)]] / 2, 1.8, 0.2), 0.45)
            if t >= tf - 1.2:
                add(t, drum(i % 2 == 0), 0.55)
                add(t + 0.125, drum(False), 0.3)
            elif i % 3 == 0:
                add(t, drum(), 0.25)
            t += 0.25
            i += 1
        add(total - 1.0, pluck(NOTE["D"], 1.0, 0.4), 0.5)
        add(total - 1.0, pluck(NOTE["a"], 1.0, 0.4), 0.3)
        return out[:int(total * SR)]
    if cue.get("_style") == "jig":                      # one bouncy tune all the way through
        jig = "dfa" "gfe" "fed" "eAC" "dfa" "gaa" "afd" "d d"
        t, i = 0.2, 0
        while t < total - 0.8:
            ch = jig[i % len(jig)]
            if ch != " ":
                add(t, pluck(NOTE[ch] * 2, 0.35, 0.65), 0.36)
            if i % 3 == 0:
                add(t, drum(), 0.45)
                add(t, pluck(NOTE["D"] if (i // 6) % 2 == 0 else NOTE["A"] / 2, 0.5, 0.4), 0.3)
            elif i % 3 == 2:
                add(t, drum(False), 0.5)
            t += 0.14
            i += 1
        add(total - 0.8, pluck(NOTE["D"], 0.8, 0.5), 0.4)
        add(total - 0.8, pluck(NOTE["d"], 0.8, 0.5), 0.3)
        return out[:int(total * SR)]
    t_charge, t_bonk, t_wail, t_idea, t_chomp = cue["yell"], cue["bonk"], cue["wail"], cue["twinkle"], cue["chomp"]
    # tension: slow drum and a low drone from the landing to the charge
    t = 1.0
    while t < t_charge:
        add(t, drum(), 0.5)
        add(t + 0.25, pluck(NOTE["D"] / 2, 0.9, 0.3), 0.35)
        t += 0.5
    # action: fast ostinato with drums until the bonk
    seq = "DAdAFAdA" "CGcGEGcG".replace("c", "C")
    step, i, t = 0.125, 0, t_charge
    while t < t_bonk:
        add(t, pluck(NOTE[seq[i % len(seq)]], 0.3, 0.6), 0.4)
        if i % 2 == 0:
            add(t, drum(i % 4 == 0), 0.6)
        if i % 4 == 2:
            add(t, pluck(NOTE["d"] * (1.5 if (i // 8) % 2 else 1.0), 0.4, 0.7), 0.3)
        t += step
        i += 1
    # sad: slow falling notes while the dragon cries
    t, i = t_wail + 0.2, 0
    sad = "afedfedD"
    while t < t_idea - 0.1:
        add(t, pluck(NOTE[sad[i % len(sad)]], 1.1, 0.35), 0.38)
        t += 0.42
        i += 1
    # hopeful pickup, then a happy jig from the chomp to the end
    for j, n in enumerate("DFA"):
        add(t_idea + j * 0.12, pluck(NOTE[n] * 2, 0.5, 0.6), 0.35)
    jig = "dfa" "gfe" "fed" "eAc".replace("c", "C") + "dfa" "gab".replace("b", "a") + "afd" "d d"
    t, i = t_chomp + 0.3, 0
    while t < total - 0.8:
        ch = jig[i % len(jig)]
        if ch != " ":
            add(t, pluck(NOTE[ch] * 2, 0.35, 0.65), 0.36)
        if i % 3 == 0:
            add(t, drum(), 0.45)
            add(t, pluck(NOTE["D"] if (i // 6) % 2 == 0 else NOTE["A"] / 2 * 1, 0.5, 0.4), 0.3)
        elif i % 3 == 2:
            add(t, drum(False), 0.5)
        t += 0.14
        i += 1
    add(total - 0.8, pluck(NOTE["D"], 0.8, 0.5), 0.4)
    add(total - 0.8, pluck(NOTE["d"], 0.8, 0.5), 0.3)
    return out[:int(total * SR)]


def main(dst, scene="knight_dragon"):
    kd = __import__(scene)
    S = kd.build()
    total = S.duration
    mix = np.zeros(int(total * SR) + 2 * SR)
    cue = {}
    for (t, name, gain) in kd.SFX:
        cue.setdefault(name, t)
        p = os.path.join(ROOT, "assets", "sfx", name + ".wav")
        if os.path.exists(p):
            x, sr = sf.read(p)
            if x.ndim > 1:
                x = x.mean(axis=1)
            if sr != SR:
                x = signal.resample(x, int(len(x) * SR / sr))
            if name.startswith("amb"):
                x = x[:int(total * SR)] * 0.6
        else:
            x = make(name)
            if x is None:
                print("no sound for", name)
                continue
            pk = np.max(np.abs(x)) or 1.0
            x = x / pk * 0.8
        s = int(t * SR)
        x = x[:len(mix) - s]
        mix[s:s + len(x)] += x * gain
    mix = mix[:int(total * SR)]
    cue["_style"] = getattr(kd, "MUSIC", None)
    mus = music(total, cue)
    mus = mus / (np.max(np.abs(mus)) or 1.0)
    out = mix * 0.8 + mus * 0.3
    out = np.tanh(out * 1.3)
    out = out / np.max(np.abs(out)) * 0.92
    fade = int(0.4 * SR)
    out[-fade:] *= np.linspace(1, 0, fade)
    sf.write(dst, np.stack([out, out], axis=1), SR)
    print("wrote", dst, "%.2f s" % total, "cues", len(kd.SFX))


if __name__ == "__main__":
    main(*sys.argv[1:3])
