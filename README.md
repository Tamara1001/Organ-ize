# Organ-ize

Prototipo web. Para jugarlo hace falta [Node.js](https://nodejs.org) 22.12 o más nuevo. En la carpeta del proyecto:

1. `npm install` (solo la primera vez)
2. `npm run dev` y abrir http://localhost:5178

Tiene tres modos:

- **Recorrer el depósito**: primera persona, cinco salas y diez turnos. Los muebles ya tienen parte de sus piezas y falta justo lo que quedó suelto. Antes de empezar se arma la partida: nivel (aprender, fácil, medio, difícil), nombres a la vista o no, pistas, rótulos en castellano o latín, pares juntos o separados, puntaje o contrarreloj y cantidad de piezas. En campaña los turnos se abren de a uno; en modo libre están todos. Hay 27 logros: cuentan desde medio, y algunos son solo de difícil.
- **Quiz**: aparece una pieza y hay que decir cuál es, escribiendo el nombre o buscándola en el cuaderno. Rondas de 10, con 45 segundos por pieza o sin reloj.
- **Ordenar en la mesa**: pocas piezas, de cerca, un cajón a la vez.

Controles del depósito: WASD camina, Shift corre, E o clic agarra, abre, guarda y usa (mantenido, sigue con varias). Para soltar, E sin apuntar a nada, o Q. F cierra un cajón con las manos ocupadas y R saca una pieza de adentro. Clic derecho mira de cerca, los números (arriba o en el numpad) o la rueda eligen la pieza, H da una pista, C abre el cuaderno y M el mapa. Esc suelta el mouse y otra vez Esc abre la pausa. Los carteles de teclas desaparecen después de usarlas tres veces (se cambia en la pausa).

Si no conocés las piezas: en el medio de cada sala está tu escritorio, con el maniquí, el cuaderno, un pizarrón con el mapa, la carpeta de logros y una radio. Apuntale a una parte del maniquí para saber qué es. Si tocás el cuaderno con una pieza en la mano, se abre en su página y dice en qué mueble va.

Controles del Quiz: escribir y Enter para responder, arrastrar para girar la pieza, rueda para acercarla, Esc para pausar. En el menú, los cajones se eligen con el mouse o con las flechas y Enter.

La interfaz imita una hoja de carpeta corregida en rojo. En las opciones y en la pausa se elige el tamaño del texto (normal, grande o extra).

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
