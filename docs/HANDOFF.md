# Traspaso

**Última actualización:** 2027-01-01

## Dónde estamos

El diseño está aprobado y ya existe el primer código: la carpeta `workspace/` y `identity-service/`, que por ahora solo lee
su puerto y responde `/health`. Están terminados, comprobados y unidos a `development`.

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
lo pida. Ambas ramas ya están en GitHub.

## Siguientes pasos

1. Crear `feature/services-and-site` desde `development` y delegar en `coder` la tarea 7 del plan:
   los otros cinco servicios y el sitio, copiando la estructura de `identity-service/`, incluido el bloque `pnpm` de su
   `package.json`.
2. Seguir con las tareas 8 a 12 en orden, cada una en su rama. El `reviewer` se llama solo en la revisión final.

A cargo del usuario:

- Antes de la segunda fase: configurar Mailtrap y el SMTP de Gmail. **Hay que pedírselo antes de empezarla.**
- Antes de la cuarta y la quinta: claves de Tavily y Gemini, guardadas en un `.env`, nunca en el chat.
- Al existir la CI: exigir `security-gate` en las reglas de GitHub para `main` y `development`.

## Qué leer para continuar

- `docs/plans/2026-12-30-phase-1-design-and-foundations.md`: el plan actual. Para empezar bastan las restricciones
  globales, la estructura del repositorio y la tarea 7.
- `docs/architecture/ADR.md`: alcance y arquitectura. Manda sobre `docs/FOUNDATION.md`. Leer solo la sección que haga
  falta.

## Pendientes que no bloquean

- Comprobar en Visual Studio Code que ESLint y Prettier funcionan con la configuración de `workspace/`. Requiere haber
  corrido `pnpm install` en esa carpeta.
- Revisar dominios y marca registrada de «Kardo» antes de un uso comercial.
- Tavily y Gemini no se han probado con cuentas reales.
- Antes de publicar el sitio: aviso de privacidad, y que alguien con formación legal confirme la lectura de la ley de
  datos personales.
- El README ya está en inglés. Quedan en español `docs/FOUNDATION.md` y `.tools/`, que se traducen en la tarea 11. Al
  existir código, el README necesita los comandos para levantar el sistema.

## Preguntas abiertas

Formato: una línea por pregunta que empiece con `- [ ]`.

Ninguna por ahora.
