---
name: grill-me
description: Use when a feature, plan or design still has undefined details and the user must clarify them before planning, or when the user says "grill me", "interrógame" or "aclaremos".
---

# Entrevista de diseño

Entrevista al usuario hasta que ambos entiendan lo mismo sobre lo que se va a construir.

1. Lee antes lo que ya responde el proyecto: `docs/architecture/ADR.md`, `.claude/DECISIONS.md` y el código. Pregunta solo lo que
   nadie más puede contestar.
2. Ordena los temas por dependencia: primero la decisión que condiciona a las demás.
3. Haz **una pregunta a la vez**. Cada una lleva:
   - la pregunta, en lenguaje claro;
   - por qué importa: qué cambia según la respuesta;
   - tu recomendación y su motivo.
4. Sigue cada respuesta hasta el fondo. Busca casos límite, errores, datos que faltan y contradicciones con
   lo ya decidido, y señálalos con franqueza.
5. Lo que tenga una opción claramente razonable no se pregunta: se propone y se sigue.
6. Termina cuando puedas escribir el plan sin suponer nada importante. Resume lo acordado y pide
   confirmación.
7. Con el visto bueno, registra las de producto o arquitectura en `docs/architecture/ADR.md` y las de forma de trabajo
   en `.claude/DECISIONS.md`. Lo que quede sin respuesta va a
   «Preguntas abiertas» de `docs/HANDOFF.md`.
