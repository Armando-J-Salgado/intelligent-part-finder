"""Starts a whole environment and closes it when it ends.

Each environment is a list of steps. If a step fails, or when Ctrl+C is pressed,
the closing steps always run.
"""

import argparse
import shutil
import signal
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


def own_process_group() -> dict:
    # A Ctrl+C in the console reaches every process of its group, so a program outside it never gets that signal.
    if sys.platform == "win32":
        return {"creationflags": subprocess.CREATE_NEW_PROCESS_GROUP}
    return {"start_new_session": True}


def run_step(step: Step, **options) -> bool:
    print(f"→ {step.description}", flush=True)
    # which() also finds the Windows .cmd files (npm, pnpm).
    program = shutil.which(step.command[0]) or step.command[0]
    try:
        return subprocess.run([program, *step.command[1:]], cwd=ROOT, **options).returncode == 0
    except OSError as error:
        print(f"  {error}")
        return False


def close(environment: Environment) -> bool:
    print(f"\nCerrando {environment.name}…")
    # All closing steps are tried, even if one fails.
    return all([run_step(step, **own_process_group()) for step in environment.stop])


def interrupt_only_once(signum, frame) -> None:
    # Ignoring the next ones here, not later, leaves no moment in which a second Ctrl+C can skip the closing.
    signal.signal(signal.SIGINT, signal.SIG_IGN)
    raise KeyboardInterrupt


def wait_for_interrupt() -> None:
    while True:
        time.sleep(1)


def run(environment: Environment, reset: bool = False, wait=wait_for_interrupt) -> int:
    if not environment.start:
        print(f"{environment.name} aún no tiene pasos.")
        return 1
    missing = [program for program in environment.requires if not shutil.which(program)]
    if missing:
        print(f"Falta instalar: {', '.join(missing)}")
        return 1

    code = 0
    previous = signal.signal(signal.SIGINT, interrupt_only_once)
    try:
        # The except is outside, so it also catches a Ctrl+C that arrives just before SIGINT is ignored.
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
        finally:
            signal.signal(signal.SIGINT, signal.SIG_IGN)
    except KeyboardInterrupt:
        pass
    try:
        closed = close(environment)
    finally:
        signal.signal(signal.SIGINT, previous)
    return code if closed else 1


def main(environment: Environment) -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    parser = argparse.ArgumentParser(description=f"Levanta {environment.name} y lo cierra con Ctrl+C.")
    parser.add_argument("--reset", action="store_true", help="borra los datos y empieza de cero")
    sys.exit(run(environment, parser.parse_args().reset))
