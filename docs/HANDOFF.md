# Traspaso

**Última actualización:** 2026-12-30

## Dónde estamos

El diseño de la primera fase está terminado y aprobado por el usuario: el documento de arquitectura, sus 26 diagramas y
la marca. Todo está en un commit en `main`, y la rama `development` ya se creó a partir de él. No hay código de la
aplicación todavía: lo que sigue es empezarlo.

## Lo último que se hizo

- El usuario aprobó la arquitectura (`docs/architecture/ADR.pdf`) y la marca (`docs/brand/`).
- Se permite cambiar el correo de la cuenta, confirmándolo con un enlace. Por eso el envío de correos pasó al `core` de
  Identity: lo usan la recuperación de contraseña y el perfil.
- El generador de diagramas ubica solo los títulos de los carriles donde ninguna línea los tape.

## Ramas

**No se implementa nada en `main` ni en `development`.** Cada tarea exige su propia rama, creada desde `development`:

```bash
git switch development
git switch -c feature/<nombre-tarea>
```

Al terminar, la rama vuelve a `development` con un pull request. Commits, push y pull requests, solo cuando el usuario
lo pida. Ambas ramas ya están en GitHub.

## Siguientes pasos

1. Crear la rama `feature/workspace-and-identity` desde `development`.
2. Delegar en `coder` la tarea 6 del plan: base del repositorio y servicio de identidad. Incluye la regla de ESLint que
   impide que una funcionalidad importe de otra y que `core` importe de una funcionalidad.
3. Seguir con las tareas 7 a 12 en orden, cada una en su rama. El `reviewer` se llama solo en la revisión final.

A cargo del usuario:

- Antes de la segunda fase: configurar Mailtrap y el SMTP de Gmail. **Hay que pedírselo antes de empezarla.**
- Antes de la cuarta y la quinta: claves de Tavily y Gemini, guardadas en un `.env`, nunca en el chat.
- Al existir la CI: exigir `security-gate` en las reglas de GitHub para `main` y `development`.

## Qué leer para continuar

- `docs/plans/2026-12-30-phase-1-design-and-foundations.md`: el plan actual. Para empezar bastan las restricciones
  globales, la estructura del repositorio y la tarea 6.
- `docs/architecture/ADR.md`: alcance y arquitectura. Manda sobre `docs/FOUNDATION.md`. Leer solo la sección que haga
  falta.

## Pendientes que no bloquean

- Revisar dominios y marca registrada de «Kardo» antes de un uso comercial.
- Tavily y Gemini no se han probado con cuentas reales.
- Antes de publicar el sitio: aviso de privacidad, y que alguien con formación legal confirme la lectura de la ley de
  datos personales.
- El README ya está en inglés. Quedan en español `docs/FOUNDATION.md` y `.tools/`, que se traducen en la tarea 11. Al
  existir código, el README necesita los comandos para levantar el sistema.

## Preguntas abiertas

Formato: una línea por pregunta que empiece con `- [ ]`.

Ninguna por ahora.
