# Agiles Tasks API

API REST sencilla de tareas (Node.js + Express) usada como caso práctico para la tarea individual de
**CESA7000 – Agile Development and Software DevOps**: pipeline CI/CD con Jenkins y GitHub Actions,
pruebas automatizadas, imagen Docker publicada en DockerHub, análisis de calidad con SonarQube y
escaneo de vulnerabilidades con Trivy.

## Endpoints

| Método | Ruta                    | Descripción                         |
|--------|-------------------------|-------------------------------------|
| GET    | `/health`               | Estado del servicio y versión       |
| GET    | `/api/sum?a=1&b=2`      | Suma dos números (ejemplo simple)   |
| GET    | `/api/tasks`            | Lista las tareas                    |
| POST   | `/api/tasks`            | Crea una tarea `{ "title": "..." }` |
| GET    | `/api/tasks/:id`        | Obtiene una tarea                   |
| PATCH  | `/api/tasks/:id`        | Actualiza `title` y/o `done`        |
| DELETE | `/api/tasks/:id`        | Elimina una tarea                   |

## Uso local

```bash
npm ci
npm test          # Jest + Supertest, genera coverage/ y reports/junit.xml
npm start         # http://localhost:3000
```

## Docker

```bash
docker build -t agiles-tasks-api .
docker run -p 3000:3000 agiles-tasks-api
```

## CI/CD

- `Jenkinsfile`: pipeline declarativo (checkout → tests → SonarQube → build → Trivy → push a DockerHub).
- `.github/workflows/ci-cd.yml`: pipeline equivalente en GitHub Actions.
- `infra/docker-compose.yml`: infraestructura como código para levantar Jenkins y SonarQube en local.
