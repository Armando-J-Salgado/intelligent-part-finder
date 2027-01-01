"""Starts the production simulation: python .tools/start-production.py [--reset]"""

from lib.environment import Environment, main

ENVIRONMENT = Environment(
    name="Simulación de producción",
    requires=["docker", "kind", "kubectl", "helm"],
    # Uses a local kind cluster. The steps (cluster, images, Helm, migrations) are added in phase 6.
)

if __name__ == "__main__":
    main(ENVIRONMENT)
