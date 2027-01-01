# Traspaso

**Última actualización:** 2027-01-01

## Dónde estamos

El diseño está aprobado y las siete aplicaciones arrancan juntas con `python .tools/start-development.py`: seis servicios
que responden `/health` y el sitio, con una portada sin estilos. Todo está comprobado y unido a `development`.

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

1. Crear `feature/continuous-integration` desde `development` y delegar en `coder` la tarea 9 del
   plan: la CI con la puerta de seguridad. Cada aplicación tiene su lockfile; la CI instala todo desde `workspace/`.
2. Seguir con las tareas 10 a 12 en orden, cada una en su rama. El `reviewer` se llama solo en la revisión final.

A cargo del usuario:

- Antes de la segunda fase: configurar Mailtrap y el SMTP de Gmail. **Hay que pedírselo antes de empezarla.**
- Antes de la cuarta y la quinta: claves de Tavily y Gemini, guardadas en un `.env`, nunca en el chat.
- Al existir la CI: exigir `security-gate` en las reglas de GitHub para `main` y `development`.

## Qué leer para continuar

- `docs/plans/2026-12-30-phase-1-design-and-foundations.md`: el plan actual. Para empezar bastan las restricciones
  globales, la estructura del repositorio y la tarea 9.
- `docs/architecture/ADR.md`: alcance y arquitectura. Manda sobre `docs/FOUNDATION.md`. Leer solo la sección que haga
  falta.

## Pendientes que no bloquean

- La imagen del sitio incluye el optimizador de imágenes de Next.js, que aún no se usa. Revisarlo al diseñar el sitio.
- Comprobar en Visual Studio Code que ESLint y Prettier funcionan con la configuración de `workspace/`. Requiere haber
  corrido `pnpm install` en esa carpeta.
- Revisar dominios y marca registrada de «Kardo» antes de un uso comercial.
- Tavily y Gemini no se han probado con cuentas reales.
- Antes de publicar el sitio: aviso de privacidad, y que alguien con formación legal confirme la lectura de la ley de
  datos personales.
- Quedan en español `docs/FOUNDATION.md` y `.tools/`, que se traducen en la tarea 11.
- Si otro programa escucha en todas las direcciones en un puerto del 3000 al 3006, el entorno diario arranca sin avisar.
  Las direcciones `127.0.0.1` que muestra el script llevan a Kardo; `localhost` podría llevar al otro programa.

## Preguntas abiertas

Formato: una línea por pregunta que empiece con `- [ ]`.

Ninguna por ahora.
