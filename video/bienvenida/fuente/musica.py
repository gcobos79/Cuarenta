# Música alegre de fondo (sol mayor, 2/4 rápido, aire de fiesta andina), hecha con síntesis.
# Uso: python3 musica.py DURACION_SEGUNDOS SALIDA.wav
import numpy as np, wave, sys

SR = 44100
DUR = float(sys.argv[1]) if len(sys.argv) > 1 else 42.0
SALIDA = sys.argv[2] if len(sys.argv) > 2 else 'musica.wav'
BPM = 128
B = 60 / BPM            # una negra
N = int(SR * DUR)
out = np.zeros(N)
rng = np.random.default_rng(11)

def midi(m): return 440 * 2 ** ((m - 69) / 12)

def add(t0, s):
    i0 = int(t0 * SR)
    if i0 >= N: return
    e = min(N, i0 + len(s)); out[i0:e] += s[: e - i0]

def pluck(t0, m, vel=0.5, dec=2.0, bright=0.85, length=1.2):
    f = midi(m); n = int(length * SR); t = np.arange(n) / SR
    s = np.zeros(n)
    for h in range(1, 12):
        if f * h > 10000: break
        s += (1 / h ** 1.1) * (bright ** (h - 1)) * np.sin(2 * np.pi * f * h * t) * np.exp(-t * dec * (1 + 0.6 * (h - 1)))
    add(t0, s * np.minimum(1, t / 0.003) * vel)

def shaker(t0, vel=0.06):
    n = int(0.07 * SR); t = np.arange(n) / SR
    s = rng.standard_normal(n); s = np.diff(np.concatenate([[0], s]))  # más agudo
    add(t0, s * np.exp(-t * 60) * vel)

def bombo(t0, vel=0.5):
    n = int(0.25 * SR); t = np.arange(n) / SR
    f = 110 * np.exp(-t * 18) + 45
    add(t0, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 14) * vel)

# acordes: (bajo, notas)
C = {'G': (43, [55, 59, 62, 67]), 'D': (38, [54, 57, 62, 66]), 'Em': (40, [55, 59, 64, 67]),
     'C': (36, [55, 60, 64, 67]), 'Am': (45, [57, 60, 64, 69]), 'D7': (38, [54, 57, 60, 62])}
prog = ['G', 'D', 'Em', 'C', 'G', 'D', 'C', 'D7', 'G', 'C', 'G', 'D', 'Em', 'Am', 'D7', 'G']
# melodía alegre: (tiempo dentro del compás en negras, nota)
mel = [
    [(0, 74), (0.75, 71), (1, 72), (1.5, 74)], [(0, 78), (0.5, 76), (1, 74), (1.5, 72)],
    [(0, 71), (0.75, 74), (1, 79), (1.5, 78)], [(0, 76), (1, 72), (1.5, 74)],
    [(0, 74), (0.75, 71), (1, 72), (1.5, 74)], [(0, 78), (0.5, 79), (1, 81), (1.5, 78)],
    [(0, 76), (0.5, 74), (1, 72), (1.5, 71)], [(0, 69), (1, 72), (1.5, 74)],
    [(0, 79), (0.75, 78), (1, 79), (1.5, 81)], [(0, 83), (0.5, 81), (1, 79), (1.5, 76)],
    [(0, 74), (0.75, 79), (1, 78), (1.5, 76)], [(0, 74), (1, 78), (1.5, 81)],
    [(0, 79), (0.5, 76), (1, 74), (1.5, 71)], [(0, 72), (0.5, 76), (1, 81), (1.5, 79)],
    [(0, 78), (0.5, 74), (1, 72), (1.5, 78)], [(0, 79), (1, 74), (1.5, 79)],
]
bar = 2 * B
nbars = int(DUR / bar)
final = nbars - 1
for b in range(nbars):
    t = b * bar
    nom = prog[b % len(prog)]
    bajo, notas = C[nom]
    if b == final:
        bombo(t, 0.5); pluck(t, bajo, 0.5, dec=1.0, length=2.5)
        for j, m in enumerate(notas + [79]): pluck(t + j * 0.04, m, 0.22, dec=1.0, length=2.5)
        break
    # bajo alternado (tónica y quinta) en cada tiempo
    pluck(t, bajo, 0.42, dec=3.0, bright=0.5, length=0.8)
    pluck(t + B, bajo + 7, 0.34, dec=3.0, bright=0.5, length=0.8)
    bombo(t, 0.35); bombo(t + B, 0.22)
    # rasgueo a contratiempo
    for off in (0.5, 1.5):
        for j, m in enumerate(notas):
            pluck(t + off * B + j * 0.008, m, 0.10, dec=6.0, bright=0.8, length=0.4)
    for k in range(4): shaker(t + k * B / 2, 0.05 if k % 2 else 0.035)
    if b >= 2:
        for beat, m in mel[b % len(mel)]:
            pluck(t + beat * B, m, 0.26, dec=2.6, bright=0.9, length=1.0)
            pluck(t + beat * B + 0.004, m - 3 if m - 3 > 60 else m, 0.08, dec=2.8, length=0.8)   # segunda voz

# un poco de sala
rev = out.copy()
for d, g in [(0.029, 0.25), (0.053, 0.2), (0.089, 0.15), (0.14, 0.1)]:
    k = int(d * SR); rev[k:] += g * out[:-k]
out = rev
fi, fo = int(0.3 * SR), int(1.5 * SR)
out[:fi] *= np.linspace(0, 1, fi); out[-fo:] *= np.linspace(1, 0, fo)
out = out / np.max(np.abs(out)) * 0.4   # bajita, para que no tape la voz
st = np.stack([out, np.concatenate([np.zeros(int(0.01 * SR)), out])[:N]], 1)
with wave.open(SALIDA, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype(np.int16).tobytes())
print('ok', DUR)
