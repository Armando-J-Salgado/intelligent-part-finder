# Decisiones del proyecto

Registro de lo decidido y su motivo, de lo más reciente a lo más antiguo. Una decisión no se borra: si
cambia, se agrega la nueva y se anota en la anterior por cuál fue reemplazada.

Cada entrada lleva un título que se entienda solo, sin códigos:

```markdown
### Título de la decisión

- **Fecha:** AAAA-MM-DD
- **Decisión:** qué se hará.
- **Motivo:** por qué, y qué alternativas se descartaron.
- **Implica:** qué cambia en la práctica.
```

## Producto y arquitectura

El alcance del producto y las decisiones de arquitectura están en
[`docs/architecture/ADR.md`](../docs/architecture/ADR.md), sección «Decision records». Las nuevas se registran ahí, en
inglés, y después se vuelve a generar el PDF. Este archivo guarda solo los acuerdos sobre la forma de trabajo.

## Forma de trabajo

### Las ramas de tarea se borran al llegar a una versión estable

- **Fecha:** 2027-01-01
- **Decisión:** las ramas `feature/` se conservan después de unirse. Se borran, en GitHub y en local, cuando un avance
  importante llega a `main` y se comprueba que funciona. `main` y `development` no se borran nunca.
- **Motivo:** mientras no haya una versión estable, la rama permite volver atrás. Borrarlas al unir cada pull request
  quitaría ese respaldo, y no borrarlas nunca llenaría el repositorio.
- **Implica:** tras cada unión a `main` con su versión publicada y comprobada, el orchestrator borra solo las ramas cuyos
  commits ya están en `main`. Una rama con trabajo sin unir se conserva y se avisa al usuario.

### Una rama por tarea

- **Fecha:** 2026-12-30
- **Decisión:** cada tarea se implementa en `feature/<nombre-tarea>`, creada desde `development`. Vuelve a `development`
  con un pull request, y `development` pasa a `main` con otro.
- **Motivo:** `main` queda siempre estable y cada cambio pasa por las revisiones automáticas antes de unirse.
- **Implica:** antes de delegar una tarea, el orchestrator crea su rama. Nadie trabaja sobre `main` ni `development`.

### Documentación en inglés y sitio en español

- **Fecha:** 2026-12-30
- **Decisión:** el código, sus comentarios, los README y la documentación del proyecto van en inglés. Los archivos de
  trabajo de la IA pueden seguir en español. El sitio va en español y trata al usuario de «vos».
- **Motivo:** seguir el estándar internacional sin alejar el producto de su público.
- **Implica:** los README, la visión y los comentarios de `.tools/` se traducen al cerrar la primera fase. El tablero, el
  traspaso y `.claude/` se quedan en español.

### Un documento formal de arquitectura con su PDF

- **Fecha:** 2026-12-30
- **Decisión:** `docs/architecture/ADR.md` reúne alcance, historias de usuario, requerimientos no funcionales, casos de
  uso, diagramas y registros de decisión. El PDF se genera desde ese archivo.
- **Motivo:** el proyecto necesita un documento formal único.
- **Implica:** al crearlo, las decisiones de arquitectura se mudan ahí y este archivo conserva solo la forma de trabajo.

### Un orquestador que delega en tres agentes

- **Fecha:** 2026-12-30
- **Decisión:** la sesión principal piensa y delega en `context-manager` (Haiku), `coder` (Sonnet) y
  `reviewer` (Sonnet).
- **Motivo:** equilibrar calidad y cuota; el modelo más costoso se reserva para decidir.
- **Implica:** el trabajo manual va a modelos ligeros y la revisión ocurre solo al cerrar partes grandes.

### Paneles de consola dentro del repositorio

- **Fecha:** 2026-12-30
- **Decisión:** dividir la consola con una extensión propia en `.claude/skills/console-panels/`.
- **Motivo:** se carga sola al abrir el proyecto y no depende de programas externos como tmux, que no
  existe en Windows.
- **Implica:** el panel lee el tablero y el traspaso; hay que mantenerlos al día.

### Generador de diagramas propio

- **Fecha:** 2026-12-30
- **Decisión:** describir los diagramas en JSON y generarlos con un motor local basado en ELK y los
  iconos oficiales de AWS.
- **Motivo:** draw.io exige instalar una aplicación y ubicar cada figura a mano; Mermaid no cubre bien
  casos de uso ni nube.
- **Implica:** el JSON se conserva junto al SVG y al PNG como fuente editable.
