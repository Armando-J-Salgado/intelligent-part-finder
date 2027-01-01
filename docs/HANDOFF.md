# Traspaso

**Última actualización:** 2027-01-01

## Dónde estamos

El diseño está aprobado y las siete aplicaciones arrancan juntas con `python .tools/start-development.py`: seis servicios
que responden `/health` y el sitio, con una portada sin estilos. La CI revisa cada pull request y ya corrió completa en
GitHub, en verde. La publicación simulada está comprobada en local y se probará en GitHub con la primera unión a `main`.
Todo eso está en `development`.

## Lo último que se hizo

- Cada servicio es autosuficiente: sus versiones, su `pnpm-lock.yaml` y su imagen salen de su propia carpeta. `workspace/`
  guarda los comandos comunes, ESLint y Prettier, y no se despliega.
- El usuario decidió que se publiquen solo los servicios que cambiaron, cada uno con su versión. Está en la tarea 10 del
  plan y en el documento de arquitectura, con su PDF al día.
- Una regla propia de ESLint impide que una funcionalidad importe de otra y que `core` importe de una funcionalidad. Solo
  mira rutas relativas: si se agregan alias, hay que ampliarla.

## Ramas

**No se implementa nada en `main` ni en `development`.** Cada tarea exige su propia rama, creada desde `development`:

```bash
git switch development
git switch -c feature/<nombre-tarea>
```

Al terminar, la rama vuelve a `development` con un pull request. Commits, push y pull requests, solo cuando el usuario
lo pida. Las ramas ya unidas se conservan hasta la siguiente versión estable en `main`; la regla está en
`.claude/DECISIONS.md`.

## Siguientes pasos

1. Unir `development` a `main`, cuando el usuario lo apruebe. Es la primera prueba real de la publicación: saldrán las
   siete aplicaciones. Comprobar los permisos, las versiones y si los paquetes quedaron públicos.
2. Con esa versión comprobada, borrar las ramas `feature/` ya unidas, según la regla de `.claude/DECISIONS.md`.
3. Planificar la segunda fase, cuentas y vehículos, a partir de la pregunta abierta de este documento.

A cargo del usuario:

- Mailtrap y la clave de aplicación de Gmail ya los tiene. Al empezar la segunda fase se crea `.env.example` y el usuario
  pone los valores en su `.env`; nunca en el chat.
- Antes de la cuarta y la quinta: claves de Tavily y Gemini, guardadas en un `.env`, nunca en el chat.

## Qué leer para continuar

- `docs/plans/2026-12-30-phase-1-design-and-foundations.md`: el plan actual. Para empezar bastan las restricciones
  globales, la estructura del repositorio y la tarea 12.
- `docs/architecture/ADR.md`: alcance y arquitectura. Manda sobre `docs/FOUNDATION.md`. Leer solo la sección que haga
  falta.

## Pendientes que no bloquean

- No volver a ejecutar en GitHub una publicación antigua completa: publicaría código anterior como si fuera nuevo. Para
  volver atrás se revierte el cambio con un pull request.
- La imagen de Trivy está fijada en `ci.yml` y en `cd.yml`: al actualizarla hay que cambiar los dos.
- Ninguna prueba de `.claude/skills/` corre en la CI.
- Una vulnerabilidad nueva en la imagen base deja en rojo la CI y la publicación hasta corregirla. Es a propósito.
- La CI solo guarda caché dentro de cada pull request, así que la primera ejecución de cada uno empieza sin ella. Revisarlo
  si tarda demasiado.
- El disco C: de la máquina del usuario tiene 14 GB libres de 476 (2027-01-01). Las imágenes de Docker necesitan espacio.
- La imagen del sitio incluye el optimizador de imágenes de Next.js, que aún no se usa. Revisarlo al diseñar el sitio.
- Comprobar en Visual Studio Code que ESLint y Prettier funcionan con la configuración de `workspace/`. Requiere haber
  corrido `pnpm install` en esa carpeta.
- Revisar dominios y marca registrada de «Kardo» antes de un uso comercial.
- Tavily y Gemini no se han probado con cuentas reales.
- Antes de publicar el sitio: aviso de privacidad, y que alguien con formación legal confirme la lectura de la ley de
  datos personales.
- Si otro programa escucha en todas las direcciones en un puerto del 3000 al 3006, el entorno diario arranca sin avisar.
  Las direcciones `127.0.0.1` que muestra el script llevan a Kardo; `localhost` podría llevar al otro programa.

## Preguntas abiertas

Formato: una línea por pregunta que empiece con `- [ ]`.

- [ ] ¿De dónde salen las marcas, modelos y motores para agregar un vehículo en la fase 2, si su importación está en la 3?

### Opciones para los datos de los vehículos

El criterio aprobado pide elegir marca, modelo, año y motor entre los vehículos que publica Catálogo. Comprobado en la API
de NHTSA el 2027-01-01, con las cinco marcas y el año 2014:

- Da modelos por marca y año, pero **no da el motor**: solo lo devuelve al consultar un VIN.
- Es del mercado de Estados Unidos: no aparecen Hilux, Fortuner, Picanto, Cerato, March, Tiida ni Navara.
- Mezcla carros con motos en Honda. Se puede filtrar por tipo de vehículo.

| Opción | A favor | En contra |
| --- | --- | --- |
| **1. Adelantar a la fase 2 solo la importación de vehículos de NHTSA, con el motor opcional (recomendada)** | No hay trabajo desechable: el adaptador, el contrato y el evento ya están en la arquitectura y solo cambian de fase. Prueba RabbitMQ con datos reales | Hasta la fase 3 no hay motor y faltan modelos de la región. Quien guarde un vehículo sin motor tendrá que completarlo, y sus compatibilidades no podrán ser «verificadas» |
| 2. Adelantar los vehículos del catálogo de filtros MAHLE | Debería traer el motor y modelos de la región; hay que comprobarlo con el PDF | Leer el PDF es lo más difícil de la fase 3, y retrasa las cuentas. Necesita el archivo y MinIO |
| 3. Una lista pequeña escrita a mano, cargada con el mismo comando | La más rápida, con motor y modelos locales | No viene de una fuente registrada. Hay que reemplazarla en la fase 3 sin romper los vehículos guardados |
| 4. Pasar los vehículos a la fase 3 y dejar la 2 solo con cuentas | La fase 2 queda más corta y cada vehículo nace completo | La fase 3, ya la más grande, crece. Los eventos entre servicios se prueban más tarde |

**Por qué la 1:** es la que menos retrabajo deja y mantiene el orden de las fases. Exige aceptar que el motor sea opcional,
que la base de datos ya permite. Si para el usuario es imprescindible elegir el motor desde el principio, la alternativa es
la 4. Al decidir, hay que ajustar los criterios de «Add a vehicle» y la tabla de fases en `docs/architecture/ADR.md`.
