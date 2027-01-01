# Tools

| Command | What it does |
| --- | --- |
| `python .tools/start-development.py` | Starts the daily environment with Docker Compose; `Ctrl+C` closes everything |
| `python .tools/start-production.py` | Will start the production simulation with kind, closed with `Ctrl+C`; it arrives in phase 6 |
| `python .tools/build-architecture-pdf.py` | Builds `docs/architecture/ADR.pdf` from `ADR.md`; Docker must be running |

The two scripts that start an environment accept `--reset` to delete the data and start from zero. The daily
environment starts the seven applications (see [`infrastructure/README.md`](../infrastructure/README.md)). The steps of
`start-production.py` are still empty: they are added to its `start`, `stop` and `reset` lists.

## Layout

- Root: scripts that the person runs every day.
- `lib/`: code shared by the scripts. Tests: `python -m unittest discover .tools/lib`.
- `qa/`: scripts for the agents that run tests.
- `architecture-pdf/`: Typst template and pandoc filter for the architecture PDF.

Script names say the action and its target: `start-production.py`, `seed-catalog.py`.

Each new script is added to this index. When a script is no longer useful, it is deleted together with its row.
