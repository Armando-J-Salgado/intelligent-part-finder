---
name: quota
description: Use when checking how much Claude usage remains in the 5-hour and weekly windows, before starting a large phase, dispatching several agents or calling the reviewer, or when the user asks about "cuota", "límite" or "uso".
---

# Cuota disponible

```bash
python .claude/skills/quota/scripts/quota.py
```

Muestra el porcentaje **usado** de la ventana de 5 horas y de la semanal, cuándo se renuevan y hace
cuánto se midió. Si la petición viene del usuario, enséñale las dos barras tal cual.

| Mayor de los dos valores | Qué hacer |
| --- | --- |
| Menos de 60 % | Trabajar con normalidad |
| 60 a 85 % | Preferir Haiku en tareas mecánicas y agrupar las revisiones |
| Más de 85 % | Terminar lo que está en curso, actualizar `docs/HANDOFF.md` y consultar al usuario antes de iniciar algo grande |

La medición la guarda la línea de estado de la consola en cada respuesta, así que el usuario también ve
las barras todo el tiempo. En una sesión sin consola interactiva puede faltar o estar atrasada: dilo en
vez de suponer un valor.
