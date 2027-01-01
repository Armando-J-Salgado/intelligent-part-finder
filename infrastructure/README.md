# Infrastructure

Everything about deployment lives here. Application folders keep only their code and their `Dockerfile`.

| Path | Content |
| --- | --- |
| `docker/compose.yaml` | Daily environment: the seven applications |
| `helm/` | Production simulation on Kubernetes. Arrives in phase 6 |

## Daily environment

It needs Docker and Python. From the repository root:

```bash
python .tools/start-development.py          # builds, starts and waits until every application is healthy
python .tools/start-development.py --reset  # removes the environment and its volumes before starting
```

`Ctrl+C` closes everything. Ports are published only on `127.0.0.1`, and each application answers on `/health`.

| Application | Port |
| --- | --- |
| `frontend` | 3000 |
| `identity-service` | 3001 |
| `vehicle-service` | 3002 |
| `catalog-service` | 3003 |
| `marketplace-service` | 3004 |
| `ai-service` | 3005 |
| `library-service` | 3006 |

PostgreSQL, RabbitMQ and Kong arrive in phase 2, when something uses them.
