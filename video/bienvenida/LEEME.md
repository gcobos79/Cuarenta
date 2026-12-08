# Bienvenida de Don Barajón (borrador, NO integrado al juego)

Rama aparte: `feature/bienvenida-don`. Nada de esto se usa en `index.html` ni en Amigos hasta que el dueño lo apruebe.

- `bienvenida.mp4`: video vertical de baja resolución (540×960, ~41 s) con música alegre de fiesta (sol mayor, 2/4, 128 por minuto) y los globos de Don. Sin voz.
- `index.html`: reproductor de prueba. Don habla con la **voz del celular** (síntesis de voz del navegador) siguiendo `guion.json`;
  se elige la voz (se prefieren las de hombre en español). Si la voz va más lenta que el video, el video espera a que termine la frase.
- `guion.json`: cada frase con su segundo de inicio (lo genera `fuente/bienvenida.py`).
- `fuente/`: `bienvenida.py` (escenas y tiempos), `dibujo.py` (herramientas de dibujo), `musica.py` (música).
  Usa las caras de `cartas/`. Para rehacerlo: `cd video/bienvenida/fuente && python3 bienvenida.py todo`
  (necesita Python con Pillow y numpy, y ffmpeg). Cuadros de prueba: `python3 bienvenida.py cuadros s3:2.0`.

Guion (camino del jugador que todavía no sabe jugar). Se quitó «Bueno, ya conversamos mucho» para acortar.
Para cambiar una frase: editar `ESCENAS` en `fuente/bienvenida.py`; los tiempos se recalculan solos (`VEL` = letras por segundo de la voz).
