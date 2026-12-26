# Arte promocional de Organ-ize

Todo sale de los modelos, la luz y el logo del propio juego. Para regenerarlo: `npx vite --config herramientas/vite-quieto.mjs` en una terminal y `node herramientas/promo/sacar.mjs` en otra. Las composiciones se editan en `herramientas/promo/promo.ts`.

| Archivo | Tamaño | Dónde va |
|---|---|---|
| `portada.png` | 1260×1000 | itch.io, *Cover image* (la muestra a 630×500) |
| `portada.gif` | 630×500, 4,7 s en bucle | itch.io, *Cover image*, animada. Se graba con `node herramientas/promo/gif.mjs`; los tiempos están en `herramientas/promo/portada-gif.ts` |
| `banner.png` | 1920×480 | itch.io, *Edit theme → Banner* |
| `fondo-hoja.png`, `fondo-rojo.png`, `fondo-color.png` | 1024×1024, se repiten sin cortes | itch.io, *Edit theme → Background*, con *Repeat* |
| `hero.png` | 3840×2160 | Imagen principal, prensa, fondo de pantalla |
| `embed.jpg` | 1920×1080 | itch.io, *Embed BG*: el fondo del marco antes de darle a jugar, con el centro libre para el botón |
| `hero-1920.jpg` | 1920×1080 | El hero en liviano |
| `hero-ancho.png` | 3840×1240 | Encabezados con texto encima (no lleva logo) |
| `social.png` | 1200×630 | Vista previa al compartir en redes |
| `logo.png`, `logo.svg` | 2420×920 | Logo sin fondo |
| `mascota.png`, `mascota.svg` | 940×1160 | El corazón solo, sin fondo |
| `icono.png` | 1024×1024 | Foto de perfil o ícono |
| `capturas/` | 1920×1080 | itch.io, *Screenshots*. Se sacan con `node Trailer/capturas.mjs`; las situaciones están en `Trailer/capturas.js` |
| `itch-descripcion.html` | | itch.io, *Description*: abrir el editor en modo HTML (`<>`) y pegarlo entero |

## Página de itch.io

- *Kind of project*: HTML. En el archivo subido, marcar *This file will be played in the browser*.
- *Embed options*: 1280×720 y *Fullscreen button*.
- Colores del tema: fondo `#fdfcf6`, texto `#1c2340`, enlaces y botones `#b5202d`.
