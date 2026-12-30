"""Muestra la cuota usada de 5 horas y semanal.

    python quota.py             lee la última medición guardada
    python quota.py statusline  la recibe de Claude Code por stdin, la guarda y dibuja la línea de estado
"""

import json
import os
import sys
import time
from pathlib import Path

CACHE = Path(os.environ.get("CLAUDE_CONFIG_DIR", Path.home() / ".claude")) / "cache" / "part-finder-quota.json"
WINDOWS = {"five_hour": "5 horas", "seven_day": "Semana"}
BAR_CELLS = 20
WARNING_AT, CRITICAL_AT = 60, 85
GREEN, YELLOW, RED, DIM, RESET = "\033[32m", "\033[33m", "\033[31m", "\033[2m", "\033[0m"


def duration(seconds: float) -> str:
    minutes = max(0, int(seconds // 60))
    days, hours, minutes = minutes // 1440, minutes % 1440 // 60, minutes % 60
    if days:
        return f"{days} d {hours} h"
    return f"{hours} h {minutes} min" if hours else f"{minutes} min"


def bar(percent: float) -> str:
    color = RED if percent >= CRITICAL_AT else YELLOW if percent >= WARNING_AT else GREEN
    filled = min(BAR_CELLS, round(percent / 100 * BAR_CELLS))
    return f"{color}{'█' * filled}{DIM}{'░' * (BAR_CELLS - filled)}{RESET}"


def describe(limits: dict, now: float) -> list[str]:
    lines = []
    for key, name in WINDOWS.items():
        window = limits.get(key)
        if not window or window["resets_at"] <= now:
            continue
        percent = window["used_percentage"]
        reset = duration(window["resets_at"] - now)
        lines.append(f"{name:<7} {bar(percent)} {percent:>3.0f}% usado {DIM}· se renueva en {reset}{RESET}")
    return lines


def load() -> dict:
    try:
        return json.loads(CACHE.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def save(limits: dict, now: float) -> None:
    CACHE.parent.mkdir(parents=True, exist_ok=True)
    # Varias sesiones pueden escribir a la vez: se reemplaza el archivo completo.
    temporary = CACHE.with_suffix(f".{os.getpid()}.tmp")
    temporary.write_text(json.dumps({"measured_at": now, "limits": limits}), encoding="utf-8")
    temporary.replace(CACHE)


def statusline(session: dict, now: float) -> str:
    limits = session.get("rate_limits")
    if limits:
        save(limits, now)
    else:
        limits = load().get("limits", {})
    model = session.get("model", {}).get("display_name", "")
    context = session.get("context_window", {}).get("used_percentage") or 0
    lines = describe(limits, now) or [f"{DIM}Cuota: aparece tras la primera respuesta{RESET}"]
    return "\n".join([*lines, f"{DIM}{model} · contexto {context:.0f}% usado{RESET}"])


def report(now: float) -> str:
    cached = load()
    lines = describe(cached.get("limits", {}), now)
    if not lines:
        return "Sin medición vigente. Aparece tras la primera respuesta de una sesión interactiva; también sirve /usage."
    return "\n".join([*lines, f"Medido hace {duration(now - cached['measured_at'])}"])


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    now = time.time()
    if sys.argv[1:] == ["statusline"]:
        print(statusline(json.loads(sys.stdin.buffer.read()), now))
    else:
        print(report(now))


if __name__ == "__main__":
    main()
