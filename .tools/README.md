# Herramientas

| Comando | Para qué |
| --- | --- |
| `python .tools/start-development.py` | Levanta el entorno diario con Docker Compose; `Ctrl+C` lo cierra todo |
| `python .tools/start-production.py` | Levanta la simulación de producción en Kubernetes con kind; `Ctrl+C` lo cierra todo |
| `python .tools/build-architecture-pdf.py` | Genera `docs/architecture/ADR.pdf` a partir de `ADR.md`; necesita Docker encendido |

Los dos que levantan un entorno aceptan `--reset` para borrar los datos y empezar de cero. El entorno diario levanta las
siete aplicaciones (ver [`infrastructure/README.md`](../infrastructure/README.md)). Los pasos de `start-production.py`
siguen vacíos: se agregan en sus listas `start`, `stop` y `reset`.

## Organización

- Raíz: scripts de uso diario para la persona.
- `lib/`: código compartido por los scripts. Pruebas: `python -m unittest discover .tools/lib`.
- `qa/`: scripts de los agentes para pruebas.
- `architecture-pdf/`: plantilla de Typst y filtro de pandoc del PDF de arquitectura.

Los nombres dicen la acción y sobre qué: `start-production.py`, `seed-catalog.py`.

Cada script nuevo se agrega a este índice. Cuando deja de servir, se borra junto con su fila.
