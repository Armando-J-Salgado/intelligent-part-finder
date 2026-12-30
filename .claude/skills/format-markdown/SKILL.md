---
name: format-markdown
description: Use after creating or editing any Markdown file, or when markdownlint reports warnings (MD001, MD022, MD032, MD040, MD060...) in Visual Studio Code.
---

# Formato de Markdown

Las reglas están en `markdownlint-config.jsonc`, que también lee la extensión markdownlint de Visual Studio
Code. Si el comando pasa limpio, el editor tampoco marca nada.

1. Corrige lo automático y lista el resto:

   ```bash
   npx --yes markdownlint-cli2@0.25.0 --config markdownlint-config.jsonc --fix
   ```

   Siempre revisa todos los archivos del proyecto.

2. Arregla a mano lo que quede. Los casos habituales:

   | Aviso | Arreglo |
   | --- | --- |
   | MD001 | No saltes niveles de título: después de `##` va `###` |
   | MD024 | Cambia uno de los títulos repetidos dentro de la misma sección |
   | MD025 | Deja un solo `#` por archivo |
   | MD036 | Convierte en título la línea en negrita que hace de título |
   | MD040 | Indica el lenguaje del bloque de código; `text` si no hay uno |
   | MD045 | Describe la imagen en su texto alternativo |

3. Repite el comando hasta ver `0 error(s)`.

Corrige el documento, no la regla. Si una regla estorba de forma repetida, propón el cambio al
orchestrator en lugar de desactivarla.
