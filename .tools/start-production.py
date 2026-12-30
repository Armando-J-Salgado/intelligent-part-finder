"""Levanta la simulación de producción: python .tools/start-production.py [--reset]"""

from lib.environment import Environment, main

ENVIRONMENT = Environment(
    name="Simulación de producción",
    requires=["docker", "kind", "kubectl", "helm"],
    # Usa un clúster local de kind. Los pasos (clúster, imágenes, Helm, migraciones) se añaden con el primer servicio.
)

if __name__ == "__main__":
    main(ENVIRONMENT)
