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


# "Quarter Signal" — a glassy five-note call in the arcade, answered by
# horns at launch. 160 BPM puts the transmission and ignition on downbeats.
beat = 0.375
call = [62, 69, 72, 76, 74]


def horn(at, key, duration, gain, pan):
    t = tline(duration)
    f = 440 * 2 ** ((key - 69) / 12)
    phase = 2 * np.pi * f * (t - 0.0012 * (1 - np.exp(-40*t)))
    phase += .24 * np.sin(33*t) * np.minimum(t*2, 1)
    edge = .32 + .68 * np.exp(-5*t)
    voice = np.sin(phase + edge * np.sin(phase * 2))
    voice += .37 * np.sin(phase*2.006) + .15 * np.sin(phase*3.989)
    env = np.minimum(1, t/.035) * np.clip((duration-t)/.11, 0, 1)
    add(at, voice * env, gain, pan)


def drum(at, kind, level):
    t = tline(.64)
    if kind == 'kick':
        wave = np.sin(2*np.pi*(50*t+2.3*(1-np.exp(-65*t))))*np.exp(-12*t)
    elif kind == 'snare':
        wave = filt(noise(t), 6800) * np.exp(-16*t)
        wave += .44*np.sin(2*np.pi*(174*t+.32*(1-np.exp(-90*t))))*np.exp(-22*t)
    else:
        wave = filt(noise(t), 7900, 'high') * np.exp(-8*t)
    add(at, wave, level)


for at, octave in [(.75, 0), (5.25, 12), (9, 0)]:
    for i, key in enumerate(call):
        note(at + i*beat, key+octave, 1.35, .091, 'bell', (i-2)*.26)
for at in [8.11, 8.52, 10.92, 17.73, 18.46, 21.38, 26.86]:
    t = tline(.15)
    add(at, filt(noise(t), 2100) * np.exp(-22*t), .24)

# D minor, Bb major seventh, suspended G, then an A pedal under the distress call.
for j, keys in enumerate([(38,53,57,64),(34,53,57,62),(31,50,57,60),(33,52,55,62)]):
    for i,key in enumerate(keys):
        note(j*3,key,3.7,.079,'pad',i*.38-.57)

# At the relay the low strings introduce the chase rhythm in half time.
roots = [38,34,41,36,31,34,33,33,34,33,38,34,41,36,31,34,33,38,34,36]
for bar, root in enumerate(roots):
    at = 11.25 + 4*beat*bar
    if bar == 17:  # The blast lands in a gap before Mae answers.
        continue
    third = 3 if root in (31,38) else 4
    for j, interval in enumerate([0,12,12+third,19,26]):
        note(at,root+interval,2.25,.077,'pad',.24*(j-2))
    for i in range(8):
        hit = at + i*beat/2
        if 37.05 <= hit < 38.25 or hit >= 40.1:
            continue
        if bar < 4 and i%2:
            continue
        note(hit, root+(12 if i in (3,6) else 0), .18, .144,'bass')
        if 4 <= bar < 17:
            note(hit,root+[19,24,31,24,19,24,12+third,24][i],.16,.076,'hero',.48*(-1)**i)
        if bar < 4 or bar in (8,18,19):
            continue
        if i in (0,5) or (bar >= 10 and i == 3):
            drum(hit,'kick',.38)
        if i in ([2,6] if bar>=10 else [4]):
            drum(hit,'snare',.24)
        if bar>=10:
            drum(hit,'hat',.042 if i%2 else .022)
for j,key in enumerate([50,45,48,46,43,45,52,49]):
    horn(11.25+1.5*j,key,1.38,.092,-.19)
    horn(11.27+1.5*j,key-12,1.24,.072,.25)
for i in range(12):
    drum(25.125+i*beat/4,'snare',.028+.011*i)

# The cabinet melody opens out into a syncopated fanfare over the flyby.
for bar, phrase in enumerate([
    call, [70,69,65,62], [65,72,77,76], [72,67,64,60],
    [67,70,74,81], [77,76,74,69], [73,76,81,79],
    [77,76,74], [70,72,76,79],
]):
    at = 26.25 + 1.5*bar
    for i,key in enumerate(phrase):
        onset = at + [0,1.5,2,2.5,3][i]*beat
        if 37.05 <= onset < 38.25:
            continue
        d = .55 if i==0 else (.46 if i==len(phrase)-1 else .205)
        horn(onset,key,d,.129,-.22)
        horn(onset+.014,key-12,d,.107,.26)
        if i==0:
            drum(onset,'hat',.076)
for j,key in enumerate([38,45,62,66,69,74]):
    horn(40.23+j*.022,key,2.48,.108,.23*(-1)**j)
drum(40.25,'kick',.53)
drum(40.25,'hat',.11)
sweep(9.52, 2.7, True, 0.47)
sweep(16.36, 2.43, False, 0.49)
for at in [17.45, 18.06, 19.54, 21.21]:
    fx(at, "swoop", 0.4, 0.37 if at < 19 else -0.4)
fx(21.25, "alarm", 0.21)
sweep(21.36, 6, True, 0.44)
# Launch ribs, near passes, station crossfire, broadside and the rescue.
fx(26.0, "boost", 0.48)
sweep(25.92, 1.53, True, 0.59)
for t, pan in [(16.79, .5), (17.02, -.55), (18.71, .45), (19.37, -.39),
               (21.91, -.52), (22.31, .53), (26.53, -.62), (27, .4), (27.32, -.42)]:
    fx(11.25+t, "swoop", 0.32, pan)
for start, count, spacing in [(16.57,4,.14), (17.36,12,.155), (19.63,5,.12),
                              (20.87,7,.16), (22.6,5,.16), (23.6,4,.14),
                              (24.48,4,.14), (25.36,4,.14)]:
    for i in range(count):
        fx(11.25+start+i*spacing, "shot", .23 if start<23 else .31, .39*(-1)**i)
for t in [31.54,37.25]:
    fx(t, "blast", 0.62)
    sweep(t-.09, 1.13, False, 0.48)
fx(38.75, "boost", 0.39)
sweep(38.24,1.86,True,.51)
# A short stereo tail and a soft limiter keep transients controlled.
for delay, mul in [(0.17, 0.13), (0.36, 0.09), (0.61, 0.07)]:
    n = round(delay * sr)
    mix[n:] += mix[:-n, ::-1] * mul
mix[-sr * 2 :] *= np.linspace(1, 0, 2 * sr)[:, None]
write("/tmp/echofall-overture.wav", sr, (np.tanh(mix * 1.32) * 28500).astype("<i2"))
