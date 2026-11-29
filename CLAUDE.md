# Cuarenta · Don Barajón — instrucciones para Claude

- **Este repositorio es el juego real** (se publica en https://gcobos79.github.io/Cuarenta/). Trabaja siempre aquí.
  Las copias del juego en artefactos de claude.ai están desactualizadas: no las edites. Si alguien pide cambios
  sobre una copia, avisa primero y compara su `GAME_VERSION` con la de `index.html`.
- **Solo** = `index.html` (un solo archivo). **Amigos** = `amigos/` (página aparte, con su `LEEME.txt` y pruebas en `amigos/pruebas`).
- Cada cambio publicado sube el último número de `GAME_VERSION` en `index.html` (V1.03.85 → V1.03.86…). Antes de subir, trae `main` y comprueba que nadie haya usado ya ese número.
- Todo el texto para el jugador va en español.
- **Niveles:** Normal, Avanzado, Experto y Leyenda. Al empezar solo está abierto Normal. En cada nivel se ganan 3 cartas:
  bronce con 3★, plata con 4★ y oro con 5★ (en Leyenda son cartas de Don Barajón). El As de Bronce de un nivel abre el
  siguiente. Todos los niveles, Leyenda incluida, dan y quitan estrellas. Con la clave de dueño todo está abierto.
  Terminar o dejar una partida cuenta como derrota solo si el jugador ya jugó al menos una carta (`jugadasJugador()`).
- **Baraja justa** (`barajaJusta` en `index.html` y en `amigos/reglas.js`): tras una ronda no hay otra hasta 20 repartidas
  después salvo con probabilidad mínima (2 %); pasada la espera, una ronda solo se acepta el 21 % (≈ 1 cada 66 repartidas); tras cuatro iguales, no otras hasta 50. Entre las dos manos (cartas del mismo valor que el rival): tras 4
  coincidencias, no otras 4 hasta 100 repartidas (y aun permitidas solo se aceptan el 65 %: ≈ 1 cada 100); tras 3, no otras 3 hasta 16; 5 coincidencias, libres.
  Si la baraja no cumple, se baraja otra vez. El conteo empieza de cero en cada partida.
  Incertidumbre: en cada barajado se sortea 1–100; si sale 100, la baraja va sin estas reglas (lo que salga se anota igual).
- **El Palco de Honor** (pestaña GALARDÓN) es una vitrina de 12 premios: una repisa por nivel (Normal, Avanzado, Experto,
  Leyenda) con 3 cartas: bronce (3★), plata (4★) y oro (5★).
  Las imágenes de Don Barajón están en `cartas/don-barajon-{bronce,plata,oro}.webp`.
- **Si este chat no tiene el repo conectado, dilo en la primera respuesta.**
- **Motor del Nivel 4:** `motor/nivel4.js` (explicado en `motor/LEEME.md`; historia y decisiones en `motor/CONTEXTO.md`).
- **Antes de cambiar la dificultad** de un nivel, mídela con el simulador: `cd simulador && node torneo.js 4 3 1000 '{"muestrasFijas":24}'`.
  `motor/reglas.js` es una copia de las reglas de `index.html`: si cambian las reglas, actualiza las dos.
- **Resultados:** Supabase, proyecto `cuarenta-amigos`, tabla `partidas`.
- **Comentarios de jugadores:** tabla `comentarios` (se escribe solo con `comentario_enviar`; el administrador lee con
  `comentarios_listar`, en HISTÓRICOS → COMENTARIOS). Invitación como mensaje del día tras 10 días de uso, luego cada
  30 días (60 si comentó). Botón fijo en Preferencias.
- **Invitación a compartir:** mensaje del día tras 5 días de uso, cada 21 días (60 si pulsó COMPARTIR); abre `openShare()`.
