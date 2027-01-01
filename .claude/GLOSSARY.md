# Glosario

Usa estas palabras al hablar con el usuario. Nunca respondas con IDs de funciones, tareas o decisiones.

## Proyecto

| Término | Significado |
| --- | --- |
| Repuesto o pieza | Componente automotriz que el usuario busca |
| Compatibilidad | Que una pieza sirva para un vehículo concreto, con evidencia que lo respalde |
| Número OEM | Código que el fabricante del vehículo asigna a una pieza original |
| VIN | Número único que identifica un vehículo |
| Oferta | Enlace a una tienda donde se vende una pieza; por ahora, sin precio |
| Equivalencia | Código de otra marca que reemplaza a una pieza, según una fuente registrada |
| Catálogo local | Nuestra propia base de piezas y compatibilidades, útil sin servicios externos |

## Técnico

| Término | Cómo explicarlo |
| --- | --- |
| Evento | Aviso que un servicio publica cuando algo cambió, para que otros reaccionen |
| Outbox | Guardar el aviso junto con el dato, para no perderlo si algo falla al enviarlo |
| Idempotente | Que procesar dos veces el mismo aviso no cause efectos duplicados |
| Liberación canary | Dar la versión nueva a pocos usuarios primero y ampliar si todo va bien |
| RAG | Que la IA consulte documentos antes de responder, en vez de confiar en su memoria |
| Prueba de humo | Revisión rápida de que lo esencial enciende y responde |
| Prueba de extremo a extremo | Recorrer el sistema completo como lo haría un usuario |
| CI | Revisiones automáticas que GitHub corre antes de aceptar un cambio |
| CD | Publicación automática después de aceptar un cambio; aquí solo se simula |
| Puerta de seguridad | Revisión final que impide unir un cambio si algo falló |
| Llave por usuario | Clave propia de cada persona con la que se cifran sus datos; se guarda cifrada |
| Llave maestra | Secreto de la aplicación que cifra las llaves por usuario; nunca está en la base de datos |
| Derecho al olvido | Que una persona pida que nadie vuelva a leer sus datos; se cumple destruyendo su llave |
| Borrado suave | Marcar un registro como borrado con una fecha, sin quitarlo |
| Core | Carpeta de un servicio con lo que usan dos o más de sus funcionalidades |
| SBOM | Lista de todos los componentes que lleva una imagen, para rastrear vulnerabilidades |
| Lockfile | `pnpm-lock.yaml`: la versión exacta de cada dependencia, para instalar siempre lo mismo |
| Workspace | Carpeta `workspace/` con los comandos y revisiones comunes a todas las aplicaciones; no se despliega |
| Adaptador | Pieza que traduce una fuente externa a nuestro formato, para poder reemplazarla |

## Forma de trabajo

| Término | Significado |
| --- | --- |
| Tablero | `docs/IMPLEMENTATION_LEDGER.md`, el avance del plan actual |
| Traspaso | `docs/HANDOFF.md`, lo necesario para retomar en otra sesión |
| Cuota | Uso permitido de Claude, en ventanas de 5 horas y semanal |
