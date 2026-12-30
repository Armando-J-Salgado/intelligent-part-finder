"""Levanta un entorno completo y lo cierra al terminar.

Cada entorno es una lista de pasos. Si un paso falla, o al pulsar Ctrl+C, se
ejecutan siempre los pasos de cierre.
"""

import argparse
import shutil
import subprocess
import sys
import time
from dataclasses import dataclass, field
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


@dataclass(frozen=True)
class Step:
    description: str
    command: list[str]


@dataclass(frozen=True)
class Environment:
    name: str
    requires: list[str] = field(default_factory=list)
    start: list[Step] = field(default_factory=list)
    stop: list[Step] = field(default_factory=list)
    reset: list[Step] = field(default_factory=list)
    urls: dict[str, str] = field(default_factory=dict)


def run_step(step: Step) -> bool:
    print(f"→ {step.description}", flush=True)
    # which() encuentra también los .cmd de Windows (npm, pnpm).
    program = shutil.which(step.command[0]) or step.command[0]
    try:
        return subprocess.run([program, *step.command[1:]], cwd=ROOT).returncode == 0
    except OSError as error:
        print(f"  {error}")
        return False


def close(environment: Environment) -> bool:
    print(f"\nCerrando {environment.name}…")
    # Se intentan todos los cierres aunque uno falle.
    return all([run_step(step) for step in environment.stop])


def wait_for_interrupt() -> None:
    while True:
        time.sleep(1)


def run(environment: Environment, reset: bool = False, wait=wait_for_interrupt) -> int:
    if not environment.start:
        print(f"{environment.name} aún no tiene pasos: se definen al crear el primer servicio.")
        return 1
    missing = [program for program in environment.requires if not shutil.which(program)]
    if missing:
        print(f"Falta instalar: {', '.join(missing)}")
        return 1

    code = 0
    try:
        for step in [*(environment.reset if reset else []), *environment.start]:
            if not run_step(step):
                print(f"✗ Falló: {step.description}")
                code = 1
                break
        else:
            print(f"\n✓ {environment.name} está listo.")
            for name, url in environment.urls.items():
                print(f"  {name}: {url}")
            print("Pulsa Ctrl+C para cerrarlo todo.")
            wait()
    except KeyboardInterrupt:
        pass
    finally:
        closed = close(environment)
    return code if closed else 1


def main(environment: Environment) -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    parser = argparse.ArgumentParser(description=f"Levanta {environment.name} y lo cierra con Ctrl+C.")
    parser.add_argument("--reset", action="store_true", help="borra los datos y empieza de cero")
    sys.exit(run(environment, parser.parse_args().reset))
