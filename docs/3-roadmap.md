# Organ-ize: roadmap

Las etapas no tienen fechas porque dependen de cuántas horas por semana le dediques. Cada una termina con una prueba concreta: si no se cumple, no se avanza.

## Estado (23/12/2026)

El prototipo jugable adelantó partes de las etapas 1 a 3: 12 prácticos en la mesa, prácticos al azar, cuaderno, premios, sonido y guardado. El depósito está hecho por código, con luz en tiempo real. Falta lo que depende de personas: probarlo con jugadores, la revisión anatómica y medirlo en una notebook común.

Desde el 23/12 hay dos modos. El depósito en primera persona es la idea original del juego: cinco salas (huesos, mano y pie, cámara fría, cabeza y cuello, aula), diez turnos, turnos extra al azar, partida a medida con cuatro niveles, modo libre, 27 logros, escritorio con maniquí, cuaderno y mapa, tutorial, presentación de cada turno, carrito, mejoras y olvidos de alumnos. La mesa queda como modo aparte. Falta decidir, jugando los dos, cuál es el principal.

## Etapa 0. Decisiones

- [x] Motor: web con three.js
- [ ] Confirmar público y bibliografía de referencia
- [x] Bajar BodyParts3D (hay 39 modelos preparados; los pulmones son una reconstrucción aproximada)
- [ ] Mover el proyecto fuera de la carpeta `Unity`, si va por web, y crear el repositorio

**Termina cuando:** están las 24 piezas localizadas y no quedan dudas de licencia.

## Etapa 1. Prototipo feo

Una mesa, dos cajones y 6 huesos con materiales lisos. Sin menús ni decoración.

- [x] Agarrar, girar, soltar y encastrar con el mouse
- [x] Un sonido de encastre y otro de cierre de cajón
- [x] Revisar al cerrar y devolver lo incorrecto a la mesa
- [ ] Probarlo con 3 a 5 personas

**Termina cuando:** alguien que no estudia anatomía quiere seguir acomodando. Si no pasa, se corrige la sensación antes de sumar contenido.

## Etapa 2. Un nivel terminado

El nivel 3 (forma de los huesos) con la calidad final.

- [ ] Depósito en Blender con luz precalculada
- [x] Proceso repetible para las piezas: importar, simplificar, colorear, exportar
- [x] Post-its, notas de error, pistas y cuaderno
- [ ] Medir peso y rendimiento en una notebook común

**Termina cuando:** ese nivel se podría mostrar en público y cumple los límites de peso.

## Etapa 3. Primera versión pública

- [x] Las piezas y los niveles de la mesa (12 prácticos)
- [ ] Revisión anatómica de cada ficha por alguien de la materia
- [x] Guardado en el navegador, opciones de sonido y tamaño de texto
- [x] Fichas con fuentes que se pueden abrir
- [x] Logo
- [x] Modo Quiz
- [x] Fichas ampliadas de las 35 piezas
- [x] Menú principal con los cajones del mueble
- [x] Estilo de interfaz definido: hoja de carpeta, letra de libro y correcciones en rojo
- [ ] Que ningún criterio dependa solo del color
- [x] Créditos y licencias
- [ ] Publicar en itch.io

**Termina cuando:** está en línea y alguien ajeno al proyecto lo completa sin ayuda.

## Etapa 4. Escuchar y ampliar

- [ ] Prueba corta de conocimientos antes y después de jugar, con estudiantes voluntarios
- [ ] Nuevos criterios con las piezas existentes
- [x] Carpo, tarso, huesos del cráneo y la cara, dientes, cabeza y cuello
- [x] Modelos de útero, trompa, ovario, parótida, médula espinal, amígdala y cóccix (Human Reference Atlas)
- [x] Martillo, yunque y estribo (OpenEar) y tiroides (TotalSegmentator): todas las fichas tienen modelo
- [ ] Músculos, vasos y nervios
- [ ] Desafío diario e inglés

## Etapa 5. VR, solo si vale la pena

Se decide después de la etapa 3, con una prueba chica: el nivel 3 en un visor, agarrando con los controles.

**Se hace si:** girar los huesos con la mano resulta claramente mejor que con el mouse.

## Qué queda afuera por ahora

Cuentas de usuario, multijugador, rankings, versión para celular, tienda y editor de niveles.
