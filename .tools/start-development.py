"""Starts the development environment: python .tools/start-development.py [--reset]"""

from lib.environment import Environment, Step, main

COMPOSE = ["docker", "compose", "-f", "infrastructure/docker/compose.yaml"]

APPLICATIONS = {
    "frontend": 3000,
    "identity-service": 3001,
    "vehicle-service": 3002,
    "catalog-service": 3003,
    "marketplace-service": 3004,
    "ai-service": 3005,
    "library-service": 3006,
}

ENVIRONMENT = Environment(
    name="Entorno de desarrollo",
    requires=["docker"],
    start=[
        Step(
            "Construir y levantar las aplicaciones y esperar a que estén sanas",
            [*COMPOSE, "up", "--build", "--detach", "--wait"],
        )
    ],
    stop=[Step("Detener y quitar los contenedores", [*COMPOSE, "down"])],
    reset=[Step("Borrar los contenedores y sus datos", [*COMPOSE, "down", "--volumes"])],
    urls={application: f"http://127.0.0.1:{port}" for application, port in APPLICATIONS.items()},
)

if __name__ == "__main__":
    main(ENVIRONMENT)
