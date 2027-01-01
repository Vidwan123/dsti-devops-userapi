# dsti-devops-userapi

## CI/CD and Docker

### Run the app locally

Requires Docker Desktop.

```bash
docker compose up --build
```

This starts the API and Redis together. Check it at http://localhost:3000/health. To stop it, press `Ctrl+C`.

### Run the tests

Requires Node.js 24 and Docker Desktop.

```bash
docker compose up -d redis
npm ci
npm test
```

### CI/CD pipeline

The GitHub Actions workflow is in `.github/workflows/ci.yml`.

1. **test**: starts Redis, installs the dependencies and runs the tests.
2. **docker**: if the tests pass, builds the image and pushes it to Docker Hub.

On pull requests, only the **test** job runs. Docker Hub credentials are stored as GitHub Actions secrets.

### Docker image

Image: [vidwanreddy/userapi](https://hub.docker.com/r/vidwanreddy/userapi)

| Setting | Value |
|---|---|
| Port | `3000` |
| `REDIS_URL` | `redis://redis:6379` |
| Health check | `/health` |
