"""Levanta el entorno de desarrollo: python .tools/start-development.py [--reset]"""

from lib.environment import Environment, main

ENVIRONMENT = Environment(
    name="Entorno de desarrollo",
    requires=["docker"],
    # Usa Docker Compose. Los pasos (imágenes, migraciones, datos de prueba) se añaden con el primer servicio.
)

if __name__ == "__main__":
    main(ENVIRONMENT)
