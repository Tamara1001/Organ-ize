# Organ-ize: técnica y recursos

Datos consultados el 23/12/2026.

## Recomendación: web, con three.js y TypeScript

| | three.js | Unity Web |
|---|---|---|
| Peso del motor, comprimido | Unos 195 KB (versión 0.188, medido) | 3,5 a 3,8 MB en un [proyecto de prueba casi vacío](https://github.com/JohannesDeml/UnityWebGL-LoadingTest); la plantilla URP sin tocar ronda los [10,7 MB](https://gist.github.com/aras-p/740c2d4f9977ce92b7de72b1394dd365) |
| VR desde el navegador | Incluida (WebXR) | [Sin soporte directo](https://docs.unity.com/en-us/engine/6000.6/manual/xr/support/support-packages); depende de complementos de terceros |
| Entrar a jugar | Un enlace | Un enlace, con más espera |
| Editor visual | No tiene | Sí, y ya lo conocés |
| Física, animación, sonido | Se agregan por partes | Incluidos |
| VR nativa o Steam | Más trabajo | Mejor opción |

**Por qué web:** el juego necesita agarrar, girar y encastrar. No pide física compleja ni mundos grandes, así que buena parte de Unity quedaría sin usar. "Gratis y de fácil acceso" pesa más, y además deja abierta la VR sin rehacer el juego.

**Lo que se pierde:** el editor. Se compensa armando el depósito en Blender. Los lugares donde encastran las piezas son objetos vacíos con nombre (`slot_cajon1_03`) que el código lee al cargar.

**Cuándo elegiría Unity:** si la meta principal fuera una app de VR en la tienda de Quest o un lanzamiento en Steam, o si trabajar sin editor te sacara las ganas de seguir.

### Herramientas

- **Vite + TypeScript + three.js**, sin otro motor encima.
- **WebGLRenderer** para empezar, por ser la opción más probada. El soporte de VR del renderizador nuevo (WebGPU) se dio por resuelto en [mayo de 2026](https://github.com/mrdoob/three.js/issues/28968).
- **HTML y CSS** para menús y cuaderno.
- **Vitest** para probar las reglas de clasificación.
- **Blender** para limpiar, simplificar y exportar a GLB comprimido.

## VR: decidir después, sin cerrarse la puerta

Tres costumbres baratas desde el primer día:

1. Escala real, en metros.
2. El juego recibe "agarrar", "mover" y "soltar", sin saber si vienen del mouse o de un control.
3. Las consignas viven en el mundo (post-its, etiquetas). Un menú HTML no se ve dentro de la VR.

## Estructura del proyecto

```
organ-ize/
├─ docs/                 diseño, técnica, roadmap
├─ arte/                 archivos .blend originales (no se publican)
├─ public/
│  ├─ modelos/           .glb optimizados
│  └─ sonidos/
├─ src/
│  ├─ contenido/         piezas.ts, niveles.ts (en el prototipo; los ejemplos en JSON de abajo muestran la idea)
│  ├─ reglas/            clasificación y progreso, sin three.js
│  ├─ escena/            depósito, luces, cámara, piezas
│  ├─ caminar/           modo depósito: salas, muebles, jugador, turnos e interfaz
│  ├─ entrada/           mouse, táctil y más adelante VR
│  └─ interfaz/          menú, cuaderno, créditos
└─ tests/
```

### El contenido es dato, no código

```json
{
  "id": "pancreas",
  "nombre": "Páncreas",
  "latin": "Pancreas",
  "modelo": "pancreas.glb",
  "tipo": ["organo"],
  "cavidad": ["abdominal"],
  "sistema": ["digestivo", "endocrino"],
  "nota": "Produce enzimas digestivas y también hormonas.",
  "fuente": "a definir"
}
```

```json
{ "id": "nivel-5", "criterio": "sistema", "piezas": ["pancreas", "bazo"], "muebles": ["digestivo", "endocrino", "linfatico"] }
```

El juego compara el atributo de la pieza con el mueble. Un nivel nuevo es una entrada más en el archivo.

## Límites de peso propuestos

Son metas mías, para ajustar con el prototipo.

- Primera carga: menos de 8 MB. Juego completo: menos de 30 MB.
- Piezas: entre 1.500 y 5.000 triángulos. Texturas compartidas entre piezas.
- 60 cuadros por segundo en una notebook con gráficos integrados.
- Luces y sombras del depósito precalculadas en Blender.

## Modelos anatómicos libres

| Fuente | Licencia | Uso |
|---|---|---|
| [BodyParts3D](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html) | **CC BY 4.0** desde febrero de 2025 | **Base recomendada.** Solo pide atribución |
| [Z-Anatomy](https://github.com/Z-Anatomy/Models-of-human-anatomy) | CC BY-SA 4.0 | Mejor organizado, pero los modelos derivados deben compartirse con la misma licencia |
| [Open3DModel](https://anatomytool.org/node/63904) | CC BY-SA | Ya viene en GLB. Misma condición |

Cuidados:

- **Z-Anatomy incluye partes no comerciales.** Sus créditos listan un riñón (CC BY-NC) y un oído interno (CC BY-NC-SA). Conviene no usar esas dos.
- **BodyParts3D representa a un varón adulto.** Para pelvis y aparato reproductor femeninos hará falta otra fuente.
- **Los modelos generados con IA** pueden servir para muebles y decoración. No los usaría para anatomía, porque suelen equivocar detalles.
- Texto de atribución que pide BodyParts3D: "BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International".

**Letras:** Archivo y Manuale (Omnibus-Type) y Patrick Hand, las tres con licencia SIL OFL 1.1.

**Fichas del cuaderno:** texto propio en `src/contenido/fichas.ts`, cada una con sus fuentes enlazadas (sobre todo OpenStax Anatomy and Physiology 2e, CC BY 4.0, y Kenhub). `tests/fichas.test.ts` revisa que no falte ninguna. Queda pendiente que las lea alguien de la materia.

**Fichas ampliadas:** partes para ubicar, relaciones, músculos, irrigación, inervación, medidas, con qué no confundirla y datos extra. La investigación está en `docs/fichas/*.json`, con el detalle de qué respalda cada fuente y las diferencias entre ellas (campo `correcciones`). `npm run fichas` la pasa a `src/contenido/mas/`, sin esas notas. No se pudieron consultar StatPearls ni Radiopaedia, porque bloquean la lectura automática. Datos con una sola fuente, para revisar primero: carilla lateral mayor de la rótula, osificación de la xifoides hacia los 40, peso de cada pulmón, medidas del corazón y de la suprarrenal.

**Maniquí:** `npm run maniqui` lo arma con las mallas de BodyParts3D en su posición original y genera `public/modelos/maniqui.glb`.

**Nombres:** la [Terminologia Anatomica 2](https://libraries.dal.ca/Fipat/ta2.html) es el estándar internacional. Los términos son de dominio público, pero el documento no permite obras derivadas. No encontré una edición oficial en español.

## Dónde publicarlo

- **[itch.io](https://itch.io/docs/creators/html5):** se juega en la página. Hasta 500 MB en total. Buena primera opción, porque ya tiene público de juegos.
- **[GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits):** gratis, con un límite orientativo de 100 GB por mes. Con 15 MB por visita son unas 6.600 visitas.

## Juegos parecidos

| Juego | Qué hace | Diferencia |
|---|---|---|
| [Anatomy Assembler](https://nondescript-software.itch.io/anatomy-assembler) | Rompecabezas 3D: colocar huesos y órganos en el cuerpo. Se juega en la web | El más cercano. Arma un cuerpo, con reloj y puntaje |
| [Bonle](https://store.steampowered.com/app/3098630/BONLE) | Acertijos sobre el esqueleto, en Steam desde febrero de 2025 | Solo huesos |
| [Anatomy Junction](https://soguero-bros.itch.io/anatomy-junction) | Agrupar términos por categoría | Usa palabras, sin objetos |
| [A Little to the Left](https://store.steampowered.com/app/1629520/A_Little_to_the_Left/) | Ordenar objetos de la casa | Referencia de sensación, pistas y nivel diario |
| [Wilmot's Warehouse](https://gamedeveloper.com/design/game-design-deep-dive-the-creative-camaraderie-behind-i-wilmot-s-warehouse-i-) | Ordenar un depósito con criterio propio | Referencia de categorías ambiguas |
