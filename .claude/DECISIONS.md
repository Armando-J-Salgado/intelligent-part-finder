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

## Forma de trabajo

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

## Arquitectura inicial

Estas decisiones provienen de `docs/FOUNDATION.md` y pueden cambiar tras las pruebas de viabilidad.

### Microservicios con coreografía de eventos

- **Fecha:** 2026-12-30
- **Decisión:** servicios independientes, cada uno dueño de sus datos, que se comunican por HTTP y por
  eventos en RabbitMQ.
- **Motivo:** demostrar conceptos de sistemas distribuidos es parte del objetivo académico.
- **Implica:** ningún servicio consulta la base de datos de otro.

### Tecnologías base

- **Fecha:** 2026-12-30
- **Decisión:** Next.js en la interfaz, NestJS en los servicios, PostgreSQL con pgvector, Redis, MinIO y
  Kong como puerta de entrada.
- **Motivo:** TypeScript en todo el sistema y herramientas maduras con uso local gratuito.
- **Implica:** un solo lenguaje para servicios e interfaz.

### Docker Compose para el día a día y Kubernetes para simular producción

- **Fecha:** 2026-12-30
- **Decisión:** el desarrollo diario corre en Docker Compose. La simulación de producción corre en un
  clúster local de kind, con Helm y liberaciones graduales mediante Argo Rollouts.
- **Motivo:** Compose arranca más rápido y consume menos; Kubernetes queda para practicar operación real
  sin costo de nube. Se eligió kind sobre k3d porque ya está instalado.
- **Implica:** la visión inicial proponía Helm en ambos entornos; ahora solo se usa en la simulación.

### La IA ayuda a descubrir; los datos verifican

- **Fecha:** 2026-12-30
- **Decisión:** el agente nunca afirma compatibilidad sin evidencia registrada con fuente y fecha.
- **Motivo:** una pieza equivocada cuesta dinero y puede afectar la seguridad.
- **Implica:** todo resultado se clasifica como compatible verificado, potencialmente compatible, no
  verificado o incompatible.
