# Bienvenida de Don Barajón (video)

Se usa en Solo desde V1.03.176 (`verBienvenida()` en `index.html`; detalle en `FUNCIONES.md`). El juego usa `bienvenida.mp4` y `poster.jpg`.
Para rehacer el video del juego: `cd video/bienvenida/fuente && ALTA=1 python3 bienvenida.py todo && python3 bienvenida.py portada` (sin `ALTA=1` sale en 540×960 para borradores).

- `bienvenida.mp4`: video vertical 1080×1920 (~44 s, ~2,8 MB) con la voz grabada de Don (`voz/`, por huella) con música alegre de fiesta (sol mayor, 2/4, 128 por minuto) y los globos de Don. Sin voz.
- `index.html`: reproductor de prueba. Don habla con la **voz del celular** (síntesis de voz del navegador) siguiendo `guion.json`;
  se elige la voz (se prefieren las de hombre en español). Si la voz va más lenta que el video, el video espera a que termine la frase.
- `guion.json`: cada frase con su segundo de inicio (lo genera `fuente/bienvenida.py`).
- **Voz de Don (Fish Audio):** `FISH_AUDIO_API_KEY=... python3 video/bienvenida/fuente/voz_don.py` graba las 12 frases en `voz/`
  (misma voz y misma huella que el juego) y arma el video final: cada escena dura lo que dura la voz y la música baja mientras Don habla.
  Con `voz/` completa, `guion.json` dice `voz_grabada: true` y el reproductor ya no usa la voz del celular.
- `fuente/`: `voz_don.py` (grabar la voz y armar todo), `bienvenida.py` (escenas y tiempos), `dibujo.py` (herramientas de dibujo), `musica.py` (música).
  Usa las caras de `cartas/`. Para rehacerlo: `cd video/bienvenida/fuente && python3 bienvenida.py todo`
  (necesita Python con Pillow y numpy, y ffmpeg). Cuadros de prueba: `python3 bienvenida.py cuadros s3:2.0`.

Guion (camino del jugador que todavía no sabe jugar). Se quitó «Bueno, ya conversamos mucho» para acortar.
Para cambiar una frase: editar `ESCENAS` en `fuente/bienvenida.py`; los tiempos se recalculan solos (`VEL` = letras por segundo de la voz).
