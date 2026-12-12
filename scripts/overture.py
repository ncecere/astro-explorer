"""Original 43-second stereo synth cue for the Echofall short."""

import numpy as np
from scipy.signal import butter, sosfilt
from scipy.io.wavfile import read, write

sr = 44100
mix = np.zeros((43 * sr, 2))
rng = np.random.default_rng(1987)


def tline(d):
    return np.arange(round(sr * d)) / sr


def filt(x, f, mode="low"):
    return sosfilt(butter(2, f, fs=sr, btype=mode, output="sos"), x)


def noise(t):
    return rng.normal(size=len(t))


def add(at, x, vol=1, pan=0):
    i = round(sr * at)
    l = min(len(x), len(mix) - i)
    if l > 0:
        mix[i : i + l] += x[:l, None] * vol * np.array([1 - pan, 1 + pan])


def fx(at, name, vol, pan=0):
    rate, s = read(("media/" if name=="shot" else "public/audio/") + name + ".wav")
    assert rate == sr
    add(at, s / 32768, vol, pan)


def note(at, midi, d, gain, kind="pad", pan=0):
    t = tline(d)
    freq = 440 * 2 ** ((midi - 69) / 12)
    phase = t * freq
    if kind == "pad":
        x = filt(sum((phase * r % 1) - 0.5 for r in [0.996, 1, 1.004]), 900)
        x *= np.minimum(1, t * 2.2) * np.minimum(1, (d - t) * 1.35)
    elif kind == "bass":
        x = filt(np.tanh(np.sin(phase * 6.283) * 2 + (phase * 2 % 1) - 0.5), 460)
        x *= np.exp(-3 * t)
    elif kind == "hero":
        x = filt(sum((phase * r % 1) - 0.5 for r in [0.993, 1, 1.006, 2]), 2500)
        x *= np.minimum(1, 12 * t) * np.exp(-t * 0.95)
    else:
        x = (np.sin(phase * np.pi * 2) + 0.25 * np.sin(phase * np.pi * 4.01)) * np.exp(
            -t * 6
        )
        add(at + 0.29, x, gain * 0.32, -pan)
    x *= np.clip(t * 200, 0, 1) * np.clip((d - t) * 18, 0, 1)
    add(at, x, gain, pan)


def sweep(at, d, up, vol):
    t = tline(d)
    env = np.sin(np.pi * t / d) ** 2
    if up:
        env *= t / d
    add(at, filt(noise(t), 1350) * env, vol)
    add(
        at,
        np.sin(
            np.cumsum(2 * np.pi * (48 + 176 * (t / d if up else 1 - t / d) ** 3) / sr)
        )
        * env,
        vol * 0.36,
    )


# The cabinet's four-note call returns as the pilot's theme.
for n, at in enumerate([1.1, 4.6, 8.24, 11.25, 27.25, 40.25]):
    for i, k in enumerate([64, 71, 74, 76]):
        note(at + i * 0.16, k + 12 * (n == 2), 0.86, 0.086, "bell", (-1) ** i * 0.33)
for at in [8.11, 8.52, 10.92, 17.73, 18.46, 21.38, 26.86]:
    t = tline(0.15)
    add(at, filt(noise(t), 2100) * np.exp(-22 * t), 0.24)


def chord(at, root, d, gain):
    for j, k in enumerate([0, 12, 19, 26, 27 if root == 40 else 28]):
        note(at, root + k, d, gain * (0.65 if j >= 3 else 1), pan=(j - 2) * 0.21)


for j, k in enumerate([40, 36, 33, 40]):
    chord(j * 2.8, k, 3.68, 0.078)
beat = 0.5
for bar, k in enumerate([40, 36, 43, 38, 33, 36, 35, 35, 40, 36, 43, 38, 33, 36, 40]):
    at = 11.25 + bar * 2
    chord(at, k, 2.81, 0.115)
    for i in range(8):
        t = at + i * 0.25
        if bar < 14:
            note(t, k + (12 if i in (3, 6) else 0), 0.23, 0.16, "bass")
        if bar >= 3 and bar < 14:
            note(
                t,
                k + [24, 31, 36, 38, 43, 38, 36, 31][i],
                0.27,
                0.065,
                "bell",
                0.39 * (-1) ** i,
            )
        if bar >= 7 and bar < 14:
            u = tline(0.28)
            if i % 2 == 0:
                add(
                    t,
                    np.sin(2 * np.pi * (u * 47 + 3.2 * (1 - np.exp(-u * 42))))
                    * np.exp(-13 * u),
                    0.45,
                )
            if i % 4 == 2:
                add(t, filt(noise(u), 5100) * np.exp(-15 * u), 0.2)
            add(
                t,
                filt(noise(u), 7800, "high") * np.exp(-56 * u),
                0.078,
                0.3 * (-1) ** i,
            )
# Echo the cabinet's four notes as a brass call, then answer in stereo on launch.
for i, k in enumerate([52, 59, 62, 64]):
    note(23.25 + i * 0.75, k, 1.28, 0.11, "hero", -0.19)
for i in range(12):
    t = tline(0.24)
    add(25.75+i*0.125, filt(noise(t), 3200)*np.exp(-26*t), 0.035+i*0.013, (-1)**i*0.22)
for bar, phrase in enumerate([
    [64, 71, 74, 76], [79, 78, 76, 72], [71, 74, 79, 83],
    [81, 78, 74, 69], [72, 76, 79, 81], [79, 76, 72, 67],
    [71, 74, 76, 83],
]):
    for i, k in enumerate(phrase):
        at = 27.25 + bar*2 + [0, 0.75, 1, 1.5][i]
        note(at, k, 0.85 if i == 0 else 0.49, 0.127, "hero", -0.16)
        note(at+0.023, k-12, 0.68, 0.113, "hero", 0.18)
note(41.25, 76, 1.72, 0.14, "hero")
chord(41.25, 40, 1.75, 0.11)
sweep(9.52, 2.7, True, 0.47)
sweep(16.36, 2.43, False, 0.49)
for at in [17.45, 18.06, 19.54, 21.21]:
    fx(at, "swoop", 0.4, 0.37 if at < 19 else -0.4)
fx(21.25, "alarm", 0.21)
sweep(21.36, 6, True, 0.44)
fx(27.23, "boost", 0.48)
sweep(27.2, 5.1, True, 0.62)
fx(31.38, "swoop", 0.38)
for frame in [11, 20, 43, 51, 74, 93, 67, 79, 95, 110]:
    fx(32.25 + frame / 24, "shot", 0.24 if frame < 60 else 0.32, 0.33 * (-1) ** frame)
fx(37.25, "blast", 0.71)
sweep(37.12, 1.8, False, 0.66)
fx(39.77, "swoop", 0.36)
# A short stereo tail and a soft limiter keep transients controlled.
for delay, mul in [(0.17, 0.13), (0.36, 0.09), (0.61, 0.07)]:
    n = round(delay * sr)
    mix[n:] += mix[:-n, ::-1] * mul
mix[-sr * 2 :] *= np.linspace(1, 0, 2 * sr)[:, None]
write("/tmp/echofall-overture.wav", sr, (np.tanh(mix * 1.32) * 28500).astype("<i2"))
