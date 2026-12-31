---
name: diagrams
description: Use when a diagram has to be created or updated for the project - entity relationship, process or flow, use case, C4 (context, containers, components, code), UML class, or AWS cloud architecture. Also on "diagrama", "ERD", "flujo", "casos de uso", "arquitectura", "C4", "nube".
---

# Diagramas de arquitectura

Describe el diagrama en un archivo `.json`. El generador calcula posiciones, dibuja con la notación
estándar y produce `.svg` y `.png` junto al `.json`. No escribas SVG a mano.

## Pasos

1. Elige el tipo y su carpeta:

   | Diagrama | `type` | Carpeta en `docs/architecture/diagrams/` |
   | --- | --- | --- |
   | Entidad relación | `er` | `entity-relationship/` |
   | Procesos y flujo | `flow` | `flow/` |
   | Casos de uso | `usecase` | `use-case/` |
   | C4 contexto, contenedores y componentes | `c4` | `c4/` |
   | C4 código (clases UML) | `class` | `c4/` |
   | Nube AWS | `aws` | `cloud/` |

2. Copia el ejemplo del mismo tipo desde [examples/](examples/) y adáptalo. El nombre del archivo
   describe el contenido: `user-registration.json`, no `diagram1.json`.
3. Genera las imágenes (la primera vez en cada máquina, antes: `npm ci --prefix .claude/skills/diagrams`):

   ```bash
   node .claude/skills/diagrams/scripts/render.mjs docs/architecture/diagrams/c4/containers.json
   ```

4. **Abre el `.png` y míralo.** Comprueba que se lee, que el orden tiene sentido y que coincide con lo
   pedido. Si no, ajusta el `.json` y repite.
5. Conserva los tres archivos: el `.json` es la fuente editable.

## Formato

```json
{
  "type": "c4",
  "title": "Título visible",
  "direction": "DOWN",
  "nodes": [{ "id": "api", "kind": "container", "label": "API", "tech": "NestJS" }],
  "edges": [{ "from": "web", "to": "api", "label": "Consulta\n[HTTPS]" }]
}
```

`direction` (`DOWN`, `RIGHT`, `LEFT`, `UP`) es opcional. Los contenedores llevan `children`.

| `type` | Figuras (`kind` de nodo) | Contenedores |
| --- | --- | --- |
| `er` | `entity` con `fields: [{ key, name, type }]`; `key` es `PK`, `FK`, `UK` o una lista | |
| `flow` | `start`, `end`, `process`, `subprocess`, `decision`, `io`, `document`, `datastore` | `lane` (responsable) |
| `usecase` | `actor`, `usecase`, `external` | `subject` (límite del sistema) |
| `c4` | `person`, `system`, `container`, `database`, `component`; con `tech`, `description`, `external: true` | `boundary`, `boundary-top` |
| `class` | `class`, `abstract`, `interface`, `enum`; con `attributes`, `methods`, `stereotype` | |
| `aws` | `icon` con `icon: "Lambda"` y `description` | `aws-cloud`, `aws-account`, `region`, `az`, `vpc`, `public-subnet`, `private-subnet`, `security-group`, `auto-scaling`, `datacenter`, `group` |

En casos de uso, las personas son `actor` (monigote) y los sistemas son `external` (rectángulo con «system»).

El rótulo de un límite va abajo a la izquierda. Si una línea lo cruza, pártelo en dos con `\n`; si por abajo salen
varias, usa `boundary-top`, que lo pone arriba.

`color` cambia el color de figuras de flujo, casos de uso, entidades y clases: `blue`, `green`, `yellow`, `red`, `purple`,
`orange`, `gray`, `white`.

| `kind` de línea | Significado |
| --- | --- |
| `arrow` | Flujo o llamada (por defecto) |
| `async` | Evento o mensaje asíncrono |
| `line` | Asociación simple (por defecto en `usecase`) |
| `relation` | Relación entre entidades (por defecto en `er`), con `fromCard` y `toCard`: `one`, `zero-one`, `many`, `one-many`, `zero-many` |
| `include`, `extend` | Casos de uso; en `extend` la línea sale del caso que extiende |
| `generalization`, `realization` | De la clase hija a la clase padre o interfaz |
| `aggregation`, `composition` | Del todo a la parte |
| `dependency` | De quien usa a lo usado |

## Orden y legibilidad

- El orden de `nodes` influye en la posición: escribe primero lo que va primero.
- Marca con `"back": true` las líneas que regresan (reintentos, respuestas, salida por NAT). Así no
  invierten el orden del diagrama.
- Un diagrama responde una pregunta. Con más de unas 15 figuras, divídelo.
- En C4 no mezcles niveles: contexto, contenedores y componentes van en archivos distintos.
- En AWS, coloca cada recurso dentro de su subred real y muestra CDN, gateways y balanceadores.

## Iconos de AWS

Los iconos son los oficiales. Se buscan por texto, y el prefijo `AWS` o `Amazon` es opcional:

```bash
node .claude/skills/diagrams/scripts/render.mjs --icons gateway
```
