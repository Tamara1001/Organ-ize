# Fuentes para las mallas que faltan (verificado 2026-12-23; el grupo A ya está descargado en `arte/hra/` y dentro del juego; el B sigue pendiente)

## Recomendado A: HuBMAP / Human Reference Atlas (CC BY 4.0, GLB)

Base de las URLs: `https://cdn.humanatlas.io/digital-objects/ref-organ/`

| Pieza | Archivo (ruta tras la base) | Tamaño | DOI `10.48539/` |
|---|---|---|---|
| Útero (10 partes) | `uterus-female/v1.2/assets/3d-vh-f-uterus.glb` | 980 KB | HBM627.VTKD.892 |
| Ovario izq. | `ovary-female-left/v1.3/assets/3d-vh-f-ovary-l.glb` | 9 KB | HBM695.KCXS.294 |
| Ovario der. | `ovary-female-right/v1.3/assets/3d-vh-f-ovary-r.glb` | 9 KB | HBM277.TVMB.676 |
| Trompa izq. (5 partes) | `fallopian-tube-female-left/v1.2/assets/3d-vh-f-fallopian-tube-l.glb` | 337 KB | HBM529.KBQT.896 |
| Trompa der. (5 partes) | `fallopian-tube-female-right/v1.2/assets/3d-vh-f-fallopian-tube-r.glb` | 328 KB | HBM952.XJJV.857 |
| Parótidas (dentro de "boca", 33 partes) | `mouth-male/v1.0/assets/3d-vh-m-mouth.glb` | 53,5 MB | HBM568.RFGM.978 |
| Médula espinal (por segmentos) | `spinal-cord-male/v1.1/assets/3d-vh-m-spinal-cord.glb` | 491 KB | HBM575.VDJW.494 |
| Amígdala palatina izq. | `palatine-tonsil-male-left/v1.2/assets/3d-vh-m-palatine-tonsil-l.glb` | 449 KB | HBM366.GHGT.974 |
| Amígdala palatina der. | `palatine-tonsil-male-right/v1.2/assets/3d-vh-m-palatine-tonsil-r.glb` | 222 KB | HBM867.FQCX.589 |
| Cóccix (dentro de "pelvis", 24 partes) | `pelvis-male/v1.3/assets/3d-vh-m-pelvis.glb` | 1,35 MB | HBM384.SBWX.873 |

- Total: 10 archivos, 57,7 MB (53,5 MB son la boca; conviene extraer solo `VH_M_parotid_gland_R/L` y no publicar el resto).
- Licencia: "Creative Commons Attribution 4.0 International (CC BY 4.0)", en los metadatos de cada órgano: `https://lod.humanatlas.io/ref-organ/<nombre>/latest` (p. ej. `.../ref-organ/pelvis-male/latest`). Texto: https://creativecommons.org/licenses/by/4.0/
- Qué trae cada GLB: `crosswalk.csv` en la misma carpeta `assets/`.
- Realismo: segmentados a partir del Visible Human (realistas). Los ovarios pesan 9 KB: geometría muy simple, casi esquemática (inferido por el tamaño, no visto).
- El cuerpo del Visible Human no comparte coordenadas con BodyParts3D: hay que escalar y ubicar a mano.
- Cita: Browne K, Schlehlein H, Herr II BW, Quardokus E, Bueckle A, Börner K (2024). *HuBMAP CCF 3D Reference Object Library* (boca: Schlehlein, Herr, Quardokus, Bueckle, Börner), con el DOI de cada órgano; datos del Visible Human Dataset (National Library of Medicine). CC BY 4.0, modificado.

## Recomendado B: lo que HRA no tiene (Zenodo, CC BY 4.0, sin cuenta; en uso)

Los paquetes son enormes, pero Zenodo deja leer por partes: se baja solo el archivo que hace falta.

| Pieza | Fuente | Archivo dentro del paquete | Tamaño |
|---|---|---|---|
| Martillo, yunque y estribo | [OpenEar](https://zenodo.org/records/1473724): 8 huesos temporales reales (tomografía y microcortes) | `07_3D_Models/*Malleus.ply`, `*Incus.ply`, `*Stapes.ply` de cada .zip | 24 archivos, 1 MB en total |
| Tiroides | [TotalSegmentator, subconjunto chico](https://zenodo.org/records/10047263): tomografías reales de 1,5 mm | `s####/segmentations/thyroid_gland.nii.gz` (102 casos) | de 5 a 7 KB cada uno |

También en Zenodo: [Z-Anatomy 2021](https://zenodo.org/records/4953712) figura como CC BY 4.0, pero su `Licence.txt` dice CC BY-SA 2.1 Japón (130 MB). No hizo falta.

En el juego van el oído `zeta` (derecho: lo dice la anatomía y también su carpeta, `DICOM_rechts`) y la tiroides `s0777` (completa, con istmo, 25,9 ml). `openear.mjs` orienta cada oído y espeja los izquierdos; `nifti.mjs` saca la superficie de la tomografía y la suaviza; `ver-reales.html?q=huesecillos` (o `tiroides`) muestra todos los casos juntos. Los huesecillos van ampliados 2,4 veces respecto de la escala del resto. DOI: 10.5281/zenodo.1473724 y 10.5281/zenodo.10047263.

Láminas para contrastar forma y lado (dominio público): Gray 916, 917 y 918; Sobotta 1909, figuras 793 a 800. `herramientas/modelar.html` pone un modelo encima de la lámina.

## Alternativa: Sketchfab (CC BY 4.0, pide cuenta)

La descarga pide cuenta gratuita de Sketchfab (no hay URL directa al archivo). Tamaños del GLB según la API de Sketchfab.

| Pieza | Página | GLB | Caras | Autor a citar | Calidad (no verificada a la vista) |
|---|---|---|---|---|---|
| Martillo | https://sketchfab.com/3d-models/malleus-hammer-ad82908f62e549b8bf242b8ac641a35f | 80 KB | 1.644 | osuecampus | modelo didáctico simple |
| Yunque | https://sketchfab.com/3d-models/incus-anvil-0739d8d5032043c29ca301aa6108739c | 40 KB | 1.228 | osuecampus | modelo didáctico simple |
| Estribo | https://sketchfab.com/3d-models/stapes-stirrup-dd8b1dd2dfd643d3ad8ab8fc618e5a22 | 286 KB | 7.744 | osuecampus | modelo didáctico |
| Tiroides | https://sketchfab.com/3d-models/thyroid-b7e522c4f5dc4cea97d04a3d6773e96f | 24,3 MB | 377.492 | ShapeShiftingBlob | el autor la llama "modelo simple"; reducir polígonos y revisar anatomía |

Licencia en cada página ("CC Attribution", http://creativecommons.org/licenses/by/4.0/). Total: 24,7 MB.

## Descartadas

| Fuente | Motivo |
|---|---|
| Z-Anatomy (`SkeletalSystem100.fbx` 41,3 MB y `VisceralSystem100.fbx` 18,4 MB en https://github.com/LluisV/Z-Anatomy) | Último recurso. CC BY-SA 4.0 antes de 2027 y **CC BY-NC-SA 4.0 desde 2027** ([licencia](https://docs.google.com/document/d/1peWW_7IiVgTTAwcI_auv38YSJ6qGWRuTMxzzhkRpXIk/edit)). El autor afirma que integrarlo en una app obliga a compartir el modelo modificado **y el código de la app**. Usa además referencias NC (oído interno, riñón). Ventaja: deriva de BodyParts3D. |
| Univ. de Amberes (huesecillos STL de micro-CT, realistas) | "Free for non-commercial scientific use": no permitido. |
| Open Anatomy (cabeza y cuello) | Licencia propia de 3D Slicer, no Creative Commons. |
| NIH 3D | No apareció tiroides ni huesecillos con licencia apta (búsqueda no exhaustiva). |

## Sin cubrir

Nada: todas las fichas tienen modelo. Los huesecillos se compararon a la vista con las láminas de Gray; de la tiroides solo se revisó la forma general (dos lóbulos, istmo y hueco para la tráquea). Falta la revisión de alguien de anatomía. Útero, ovarios y trompas solo existen en versión femenina, como corresponde.
