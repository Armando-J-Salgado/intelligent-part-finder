---
name: console-panels
description: Use when the console panels (tasks, action log, open questions) are missing, outdated or need changes, or when the user asks about "paneles", "panel de tareas" or "formato de consola".
---

# Paneles de la consola

Extensión de Claude Code que se carga sola al abrir el proyecto y reparte la pantalla:

| Zona | Contenido | De dónde sale |
| --- | --- | --- |
| Izquierda | Conversación entre el usuario y el orchestrator | El chat, sin las acciones |
| Sobre el cuadro de texto | Preguntas que requieren atención | «Preguntas abiertas» de `docs/HANDOFF.md`, líneas `- [ ]` |
| Derecha, arriba | Tareas y agentes trabajando | Tabla de `docs/IMPLEMENTATION_LEDGER.md` |
| Derecha, abajo | Registro de acciones | Cada herramienta que usan los agentes |
| Debajo del cuadro de texto | Cuota | Skill `quota` |

Para cambiar lo que se ve, edita esos documentos; el panel se actualiza en unos segundos. La tabla
necesita las columnas `Tarea` y `Estado`, con los estados Pendiente, En progreso, En revisión o Terminado.

## Si algo no se ve

- `/paneles` abre el panel a cualquier ancho: a la derecha desde 110 columnas y, si no caben, encima del
  cuadro de texto. Solo, sin el comando, se abre desde 144 columnas.
- Al cerrar el panel, las acciones vuelven a mostrarse en el chat.
- `Ctrl+O` muestra la vista completa, con el detalle de cada acción y los cambios de archivos.
- `/tui fullscreen` activa la pantalla completa, necesaria para tener el panel a un lado.

## Al modificar la extensión

```bash
claude plugin validate .claude/skills/console-panels
claude plugin test .claude/skills/console-panels
```
