# Organ-ize

<p align="center"><img src="arte/promo/logo.png" width="420" alt="Organ-ize"></p>

Juego web tranquilo de ordenar maquetas de huesos y órganos en el depósito de anatomía de la facultad. Gratis, para jugar en la computadora.

<p align="center">
<img src="arte/promo/capturas/01-camara-fria.jpg" width="49%" alt="Cámara fría con órganos sobre una mesada">
<img src="arte/promo/capturas/02-sala-de-huesos.jpg" width="49%" alt="Archivo de huesos con mesas llenas de piezas">
<img src="arte/promo/capturas/05-manos-y-pies.jpg" width="49%" alt="Cajón abierto para guardar huesos del pie">
<img src="arte/promo/capturas/04-rompecabezas.jpg" width="49%" alt="Gabinete de cabeza y cuello con un cráneo desarmado">
<img src="arte/promo/capturas/10-campanita.jpg" width="49%" alt="La campanita hace brillar las piezas sueltas">
<img src="arte/promo/capturas/07-quiz.jpg" width="49%" alt="Quiz: decir qué pieza es">
<img src="arte/promo/capturas/08-cuaderno.jpg" width="49%" alt="Ficha del corazón en el cuaderno">
<img src="arte/promo/capturas/06-ordenar-en-la-mesa.jpg" width="49%" alt="Ordenar órganos por sistema en la mesa">
</p>

Prototipo web. Para jugarlo hace falta [Node.js](https://nodejs.org) 22.12 o más nuevo. En la carpeta del proyecto:

1. `npm install` (solo la primera vez)
2. `npm run dev` y abrir http://localhost:5178

Tiene tres modos:

- **Recorrer el depósito**: primera persona, cinco salas y diez turnos. Los muebles ya tienen parte de sus piezas y falta justo lo que quedó suelto. Antes de empezar se arma la partida: nivel (aprender, fácil, medio, difícil), nombres a la vista o no, pistas, rótulos en castellano o latín, pares juntos o separados, puntaje o contrarreloj y cantidad de piezas. En campaña los turnos se abren de a uno; en modo libre están todos. Hay 27 logros: cuentan desde medio, y algunos son solo de difícil.
- **Quiz**: aparece una pieza y hay que decir cuál es, escribiendo el nombre o buscándola en el cuaderno. Rondas de 10. Se elige el tiempo por pieza (10, 20, 30, 45 segundos o sin reloj) y si el cuaderno muestra las fotos o solo los nombres; cada combinación guarda su récord.
- **Ordenar en la mesa**: pocas piezas, de cerca, un cajón a la vez. Son 12 prácticos, más uno al azar en el que se elige el criterio, la cantidad y si se ven los nombres.

Controles del depósito: WASD camina, Shift corre, Control (o C) agacha: un toque alterna y mantenido dura lo que lo aprietes. La E es para las piezas: agarra, guarda y saca (mantenida, sigue con varias). El clic y la F son para los muebles y el carrito: abren, cierran, toman y dejan. El clic también agarra piezas sueltas. Frente a un cajón abierto o al carrito, con la mano vacía E saca y con algo en la mano guarda; si venís sacando, sigue sacando. Solo la Q suelta lo que llevás, y R siempre saca. Clic derecho mira de cerca, los números (arriba o en el numpad) o la rueda eligen el casillero (uno vacío, o el mismo número otra vez, deja la mano libre), H da una pista, Tab abre el cuaderno y M el mapa. Esc abre la pausa. Los carteles de teclas desaparecen después de usarlas tres veces (se cambia en los ajustes).

Si no conocés las piezas: en el medio de cada sala está tu escritorio, con el maniquí, un pizarrón con el mapa, la carpeta de logros, una radio y una campanita. Al tocarla, todo lo que quedó suelto brilla unos segundos, aunque esté tapado. Apuntale a una parte del maniquí para saber qué es; los pedazos de maniquí que hay en cada mueble también responden. El cuaderno va siempre con vos: si lo abrís con una pieza en la mano, va a su página y dice en qué mueble va.

Los puntos de cada turno salen de las piezas bien guardadas, las rachas, los lugares completos y la dificultad. Suman para tu rango, que nunca baja, y se canjean por mejoras: más lugar en las manos (se empieza con cinco), más carrito, caminar más rápido, ver cuántas piezas faltan sin abrir y una campanita de bolsillo, que se usa con la G. Los cajones completos se pueden volver a abrir.

El navegador cierra la pestaña con Control + W. Si jugás agachándote con Control, usá la pantalla completa (Esc, en la pausa) o la C.

Controles del Quiz: escribir y Enter para responder, arrastrar para girar la pieza, rueda para acercarla, Esc para pausar. En el menú, los cajones y las cosas de la mesa (cuaderno, ajustes y créditos) se eligen con el mouse o con las flechas y Enter.

La interfaz imita una hoja de carpeta corregida en rojo. En los ajustes se elige el tamaño del texto (normal, grande o extra).

- `npm test`: pruebas de las reglas y los niveles
- `npm run build`: versión para publicar, en `dist/`
- `npm run modelos`: vuelve a generar las piezas 3D desde `arte/bodyparts3d/`, `arte/hra/`, `arte/openear/` (huesecillos del oído) y `arte/totalsegmentator/` (tiroides). Esas carpetas no están en el repositorio; de dónde salen está en `docs/2-tecnica-y-recursos.md` (BodyParts3D) y `docs/fuentes-modelos.md` (el resto). Para jugar no hacen falta: las piezas ya vienen generadas en `public/modelos/`
- `npm run maniqui`: vuelve a generar el maniquí
- `npm run fichas`: pasa la investigación de `docs/fichas/` a lo que muestra el juego
- `src/contenido/`: piezas, pistas, niveles y las fichas del cuaderno con sus fuentes (`fichas.ts`)
- `src/contenido/mas/`: lo ampliado de cada ficha (partes, relaciones, irrigación) con sus fuentes
- `src/reglas/quiz.ts`: qué respuestas acepta el Quiz, puntaje y qué piezas salen
- `src/interfaz/`: menú, Quiz, cuaderno, logo (`logo.ts`) y estilos (`estilo.css`; `tema.ts` maneja el tamaño)
- `src/caminar/`: el modo depósito. Los turnos, los muebles y los olvidos están en `contenido.ts`
- `herramientas/prueba-*.js`: ayudas para probar el juego desde la consola del navegador
- `herramientas/vite-quieto.mjs`: servidor de pruebas en el puerto 5179, sin recarga y con su propio guardado
- `herramientas/prueba-sala.html?sala=craneo`: mirar una sala suelta, su peso y sus choques
- `docs/`: diseño, técnica, roadmap y fuentes de los modelos

Modelos: BodyParts3D, © The Database Center for Life Science, licencia CC Atribución 4.0 Internacional.

Útero, trompa, ovario, parótida, amígdala, médula espinal y cóccix: HuBMAP CCF 3D Reference Object Library (Browne, Schlehlein, Herr, Quardokus, Bueckle y Börner), CC Atribución 4.0 Internacional, a partir del Visible Human de la National Library of Medicine; adaptados. Los DOI de cada archivo están en `docs/fuentes-modelos.md`.

Martillo, yunque y estribo: [OpenEar](https://doi.org/10.5281/zenodo.1473724) (Sieber, Erfurt, John, Ribeiro dos Santos, Schurzig, Sørensen y Lenarz), CC Atribución 4.0 Internacional; adaptados y ampliados respecto del resto de las piezas. Tiroides: [TotalSegmentator, subconjunto chico](https://doi.org/10.5281/zenodo.10047263) (Jakob Wasserthal), CC Atribución 4.0 Internacional; suavizada.

Letras: Archivo y Manuale (Omnibus-Type) y Patrick Hand, licencia SIL OFL 1.1. Fichas: texto propio a partir de OpenStax Anatomy and Physiology 2e (CC BY 4.0), TeachMeAnatomy, Kenhub, SEER, el Manual MSD y artículos científicos, enlazados en cada ficha, con los términos en latín de Terminologia Anatomica.
