# Pedido de fichas para piezas nuevas

Organ-ize es un juego web para aprender anatomía ordenando maquetas. Cada pieza nueva necesita datos reales, verificados en fuentes que hayas abierto. Nada de memoria sin comprobar.

Escribí **un JSON** `{ "<id>": { ... } }` en español rioplatense claro, para alguien de primer año. Sin guiones largos, sin comillas «» (usá comillas simples o nada), sin copiar frases de las fuentes: texto propio.

```jsonc
"<id>": {
  "nombre": "Semilunar",             // nombre corto en español, con mayúscula inicial
  "latin": "Os lunatum",             // Terminologia Anatomica (TA2)
  "sinonimos": ["lunatum"],          // otros nombres aceptables al escribirlo, en minúscula; puede ir vacío
  "tipo": "hueso",                   // hueso | organo
  "forma": ["corto"],                // solo huesos: largo | corto | plano | irregular | sesamoideo
  "region": "miembro superior",      // solo huesos: miembro superior | miembro inferior | tronco | cabeza
  "sistema": ["digestivo"],          // solo órganos: nervioso | sentidos | circulatorio | respiratorio | digestivo | urinario | endocrino | linfático | reproductor | muscular
  "cavidad": ["abdominal"],          // solo órganos: craneal | cabeza y cuello | torácica | abdominal | pélvica
  "par": true,                       // true si hay derecho e izquierdo
  "pistas": ["vaga", "clara"],       // máx. 110 caracteres cada una; NUNCA dicen el nombre de la pieza
  "dato": "Dato corto y lindo.",     // máx. 110
  "ficha": { "que": "", "donde": "", "funcion": "", "reconocer": "", "clinica": "" },   // máx. 220 cada uno; "reconocer" dice cómo distinguirla mirándola y, si es par, cómo saber el lado
  "partes": [{ "n": "Nombre", "t": "Cómo ubicarla" }],   // 3 a 6; t máx. 130
  "relaciones": "",                  // máx. 260
  "musculos": "",                    // huesos, máx. 260; omitir si no aplica
  "irrigacion": "",                  // máx. 220
  "inervacion": "",                  // órganos, máx. 200
  "medidas": "",                     // máx. 140; opcional
  "noConfundir": "",                 // con qué se confunde y cómo distinguirlo, máx. 260
  "extra": [{ "titulo": "", "texto": "" }],              // 1 o 2; texto máx. 240
  "fuentes": [{ "titulo": "Kenhub, Lunate bone", "url": "https://..." }]   // 1 a 4, abiertas de verdad
}
```

Reglas
- Si un campo opcional no se puede verificar, se omite. Mejor vacío que inventado.
- Fuentes que funcionan: OpenStax Anatomy and Physiology 2e, TeachMeAnatomy, Kenhub, SEER, Manual MSD, artículos de acceso libre. Bloquean la lectura automática (no insistir): StatPearls/NCBI, PubMed, Radiopaedia, Hindawi. Nunca Wikipedia.
- Una página buena suele servir para varias piezas. Buscá eficiencia: no hace falta una fuente distinta por campo.
- Mirá `docs/fichas/huesos.json` u `organos.json` (dos o tres entradas) para el tono.
- Al terminar, validá con un script: JSON válido, ids completos, largos máximos, valores permitidos, https, y que ninguna pista contenga el nombre.
- No toques nada fuera de tu archivo.
- Informe final de 10 líneas o menos: qué quedó vacío, dudas entre fuentes y qué convendría que revise alguien de la materia.
