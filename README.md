# Part Finder

Plataforma para encontrar, identificar y comparar repuestos automotrices con ayuda de un agente de
inteligencia artificial. El usuario describe la pieza, sube una fotografía o indica su vehículo, y obtiene
opciones con precio, disponibilidad y evidencia de compatibilidad.

> La IA ayuda a descubrir; los datos estructurados verifican.

Es un proyecto de graduación de ingeniería de software. Además del producto, busca demostrar el diseño,
despliegue y evaluación de un sistema distribuido.

**Estado:** espacio de trabajo configurado; aún no hay servicios.

## Arquitectura prevista

| Capa | Tecnología |
| --- | --- |
| Interfaz | Next.js |
| Puerta de entrada | Kong |
| Servicios | NestJS: identidad, vehículos, catálogo, ofertas, IA y biblioteca del usuario |
| Eventos | RabbitMQ |
| Datos | PostgreSQL con pgvector, Redis y MinIO |
| Desarrollo diario | Docker Compose |
| Simulación de producción | Kubernetes local con kind, Helm y Argo Rollouts |
| Observabilidad | OpenTelemetry, Prometheus, Grafana y Jaeger |

La visión completa, con historias de usuario, servicios y fases, está en
[docs/FOUNDATION.md](docs/FOUNDATION.md).

## Preparar el equipo

Requisitos: Git, Docker, Python 3.11 o superior, Node.js 22 o superior y
[Claude Code](https://code.claude.com/docs). La simulación de producción necesita además kind, kubectl y
Helm.

```bash
npm ci --prefix .claude/skills/diagrams
claude
```

El primer comando instala el generador de diagramas. El segundo abre Claude Code con los agentes, las
skills y los paneles del proyecto. El panel lateral aparece en ventanas de al
menos 144 columnas; en las más angostas se abre con `/paneles`.

## Levantar el sistema

```bash
python .tools/start-development.py   # uso diario, con Docker Compose
python .tools/start-production.py    # simulación de producción, en Kubernetes
```

`Ctrl+C` cierra todo. Por ahora avisan que no hay servicios que levantar.

## Dónde está cada cosa

| Ruta | Contenido |
| --- | --- |
| [docs/IMPLEMENTATION_LEDGER.md](docs/IMPLEMENTATION_LEDGER.md) | Avance del plan actual |
| [docs/HANDOFF.md](docs/HANDOFF.md) | Dónde quedamos y qué sigue |
| [docs/plans/](docs/plans/) | Planes de implementación |
| [docs/architecture/diagrams/](docs/architecture/diagrams/) | Diagramas en SVG y PNG |
| [.claude/CLAUDE.md](.claude/CLAUDE.md) | Reglas de trabajo y equipo de agentes |
| [docs/architecture/ADR.md](docs/architecture/ADR.md) | Alcance, arquitectura y decisiones |
| [.claude/DECISIONS.md](.claude/DECISIONS.md) | Acuerdos sobre la forma de trabajo |
| [.claude/GLOSSARY.md](.claude/GLOSSARY.md) | Vocabulario común |
| [.tools/](.tools/README.md) | Scripts de uso diario y de pruebas |

## Comandos dentro de Claude Code

| Comando | Qué hace |
| --- | --- |
| `/paneles` | Abre el panel de tareas y registro |
| `/quota` | Muestra la cuota usada de 5 horas y semanal |
| `/grill-me` | Inicia una entrevista para aclarar una idea |
| `/diagrams` | Crea o actualiza un diagrama |
| `/format-markdown` | Corrige el formato de los documentos |
