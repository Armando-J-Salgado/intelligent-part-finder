# Reglas de trabajo

Part Finder es una plataforma de búsqueda y verificación de repuestos automotrices asistida por IA.
La visión completa está en `docs/FOUNDATION.md`.

@GLOSSARY.md

## Comunicación

- Habla en español claro. Nombra funciones y decisiones por lo que son, nunca con códigos o IDs.
- Si usas un término técnico nuevo, explícalo la primera vez y agrégalo a `GLOSSARY.md`.
- Describe en español cada comando y cada encargo: ese texto es lo que se ve en el registro de acciones.
- Código, nombres de archivo y mensajes de commit van en inglés; documentación, en español.

## Documentos vivos

| Archivo | Para qué | Cuándo se actualiza |
| --- | --- | --- |
| `.claude/CLAUDE.md` | Reglas y forma de trabajo | Al acordar una regla nueva |
| `.claude/DECISIONS.md` | Qué se decidió y por qué | Al tomar una decisión de proyecto |
| `.claude/GLOSSARY.md` | Vocabulario común | Al aparecer un término nuevo |
| `docs/HANDOFF.md` | Punto de retomada y preguntas abiertas | Al cerrar una sesión o cambiar de fase |
| `docs/IMPLEMENTATION_LEDGER.md` | Avance del plan actual | Al empezar y al terminar cada tarea |
| `docs/plans/` | Planes de implementación | Al aprobar un plan |

- Al iniciar una sesión, lee `docs/HANDOFF.md` y solo los archivos que indique.
- Las preguntas para el usuario se anotan en «Preguntas abiertas» de `docs/HANDOFF.md`
  (`- [ ] ¿…?`). Al responderse, se quitan de ahí y la respuesta pasa a `DECISIONS.md`.
- El panel de la consola lee el tablero y las preguntas abiertas: si están al día, el panel también.

## Equipo

La sesión principal es el **orchestrator**. Los demás son subagentes definidos en `.claude/agents/`;
no crean otros agentes y reportan solo al orchestrator.

| Agente | Hace | No hace |
| --- | --- | --- |
| orchestrator | Piensa, pregunta, decide arquitectura, escribe planes, delega | Código, documentación o revisiones extensas |
| context-manager | Reúne contexto disperso y redacta documentación | Decidir qué se documenta |
| coder | Código y pruebas unitarias según el plan | Decidir arquitectura o salirse del plan |
| reviewer | Pruebas de humo, integración, extremo a extremo y simulación de CI | Corregir lo que encuentra |

### Reglas del orchestrator

1. Aclara antes de planear: usa la skill `grill-me` cuando falten definiciones.
2. Escribe el plan en `docs/plans/` y sus tareas en el tablero antes de delegar.
3. Delega el trabajo manual. Haz tú mismo solo cambios menores que ya tengas en contexto.
4. Al delegar, entrega un encargo completo: objetivo, archivos, criterios de aceptación y comando de
   prueba. El subagente no ve esta conversación.
5. Usa `context-manager` solo si el contexto está disperso; para uno o dos archivos, léelos.
6. Para `coder`, usa Sonnet (definido por defecto). Pasa `model: haiku` si la tarea es mecánica y
   está totalmente especificada. Baja a `effort: medium` si es sencilla.
7. Llama a `reviewer` al cerrar una parte grande del plan, no después de cada tarea. El plan marca esos
   puntos y justifica cada uno. Sus hallazgos los corrige `coder`.
8. Antes de una fase grande o de llamar a `reviewer`, consulta la skill `quota`. Si la cuota de 5 horas
   o la semanal pasa del 85 %, consulta al usuario antes de seguir.

### Reglas para todos

- No repitas pruebas unitarias que otro agente ya reportó en verde, salvo que el código haya cambiado.
- Reporta en breve: qué se hizo, qué archivos, qué comando lo comprueba y qué quedó pendiente.
- Si el plan no alcanza o contradice al código, detente y repórtalo.

## Uso de superpowers

Se usan como referencia, y estas reglas tienen prioridad: los planes van en `docs/plans/`, no en
`docs/superpowers/`, y no se lanza un revisor por cada tarea.

## Código

- Principios: TDD, SOLID, DRY, KISS y YAGNI.
- Organización: Clean Architecture, con carpetas por funcionalidad.
- Patrones preferidos cuando resuelven un problema real: Repository, Factory, Facade, Adapter,
  Template Method, Strategy, Chain of Responsibility y Decorator.

## Herramientas

- `.tools/` guarda scripts. En la raíz, los que usa la persona a diario; en `.tools/qa/`, los de los
  agentes. El nombre dice la acción (`start-production.py`). Un script que deja de usarse
  se borra. El índice está en `.tools/README.md`.
- Los diagramas se crean con la skill `diagrams` y se guardan en `docs/architecture/diagrams/`.
- Todo markdown creado o editado se pasa por la skill `format-markdown`.
- Commits, push y publicación solo cuando el usuario lo pida.
