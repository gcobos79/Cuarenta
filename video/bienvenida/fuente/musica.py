# Música suave estilo pasillo (3/4, mi menor) hecha con síntesis aditiva de cuerda pulsada.
import numpy as np, wave, sys

SR = 44100
DUR = float(sys.argv[1]) if len(sys.argv) > 1 else 45.0
BPM = 96
BEAT = 60 / BPM
N = int(SR * DUR)
out = np.zeros(N)
rng = np.random.default_rng(7)

def midi(m): return 440 * 2 ** ((m - 69) / 12)

def pluck(t0, m, vel=0.5, dec=1.6, bright=1.0, length=2.5):
    f = midi(m)
    n = int(length * SR)
    t = np.arange(n) / SR
    s = np.zeros(n)
    for h in range(1, 12):
        if f * h > 9000: break
        amp = (1 / h ** 1.15) * (0.6 + 0.4 * np.sin(h * 1.3)) * (bright ** (h - 1))
        s += amp * np.sin(2 * np.pi * f * h * t * (1 + 0.0004 * h)) * np.exp(-t * dec * (1 + 0.55 * (h - 1)))
    att = np.minimum(1, t / 0.004)
    s *= att * vel
    i0 = int(t0 * SR)
    if i0 >= N: return
    e = min(N, i0 + n)
    out[i0:e] += s[: e - i0]

# Progresión (un acorde por compás de 3 tiempos)
E3, A2, B2, C3, G2, D3 = 52, 45, 47, 48, 43, 50
chords = {
    'Em': (40, [52, 55, 59, 64]), 'Am': (45, [52, 57, 60, 64]), 'B7': (47, [51, 54, 57, 59]),
    'C': (48, [52, 55, 60, 64]), 'G': (43, [50, 55, 59, 62]), 'D': (50, [54, 57, 62, 66]),
}
prog = ['Em', 'Em', 'Am', 'B7', 'Em', 'C', 'B7', 'Em', 'G', 'D', 'Am', 'B7', 'Em', 'Am', 'B7', 'Em']
# Melodía de requinto (notas por tiempo; None = silencio)
mel = [
    [71, None, 69], [67, 66, 67], [72, None, 71], [69, None, 66],
    [67, 71, 74], [76, None, 72], [71, 69, 66], [64, None, None],
    [74, None, 71], [69, 74, 72], [72, 71, 69], [66, 69, 71],
    [71, None, 67], [72, 69, 72], [71, 66, 63], [64, None, None],
]
bar = 3 * BEAT
nbars = int(DUR / bar) + 1
for b in range(nbars):
    t = b * bar
    name = prog[b % len(prog)]
    bass, notes = chords[name]
    last = t > DUR - 3 * bar
    pluck(t, bass, 0.55, dec=1.2, bright=0.6, length=3.0)
    if not last:
        # tiempo 2 y 3: acorde rasgueado suave (pasillo)
        for k, tb in enumerate([1, 2]):
            for j, m in enumerate(notes):
                pluck(t + tb * BEAT + j * 0.012 + rng.uniform(0, 0.004), m, 0.16 if k == 0 else 0.13, dec=3.2, bright=0.75, length=1.5)
        if b >= 2:  # la melodía entra tras dos compases
            for k, m in enumerate(mel[b % len(mel)]):
                if m is not None:
                    pluck(t + k * BEAT, m, 0.30, dec=1.4, bright=0.85, length=2.5)
                    pluck(t + k * BEAT + 0.005, m - 4 if m - 4 in notes or True else m, 0.10, dec=1.6, bright=0.8, length=2.0)
    else:
        for j, m in enumerate(notes + [76]):
            pluck(t + j * 0.09, m, 0.22, dec=0.9, bright=0.8, length=4.0)
        break

# Reverberación sencilla (varios ecos)
rev = out.copy()
for d, g in [(0.031, 0.35), (0.047, 0.3), (0.071, 0.25), (0.113, 0.2), (0.17, 0.15), (0.23, 0.1)]:
    k = int(d * SR)
    rev[k:] += g * out[:-k]
out = rev
# Fundido
fi, fo = int(0.8 * SR), int(2.5 * SR)
out[:fi] *= np.linspace(0, 1, fi)
out[-fo:] *= np.linspace(1, 0, fo) ** 1.5
out = out / np.max(np.abs(out)) * 0.4  # bajita, para que no tape la voz
L = out
R = np.concatenate([np.zeros(int(0.012 * SR)), out])[:N]
st = np.stack([L, R], 1)
pcm = (st * 32767).astype(np.int16)
with wave.open(sys.argv[2] if len(sys.argv) > 2 else 'musica.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print('ok', DUR)
