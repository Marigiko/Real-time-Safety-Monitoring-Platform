# Infrastructure

## Kubernetes (base)

Manifests live in `infra/kubernetes/base` and `infra/kubernetes/apps`.

### Secrets

Credentials are **not** stored in the repository. Deployments read them from a
Secret named `rtsp-credentials` (keys `postgres-password` and
`rabbitmq-password`, `rabbitmq-url`). Create it before deploying:

```bash
kubectl create secret generic rtsp-credentials \
  --from-literal=postgres-password=... \
  --from-literal=rabbitmq-password=... \
  --from-literal=rabbitmq-url='amqp://rtsp:<password>@rabbitmq:5672' \
  -n rtsp
```

`secret.example.yaml` shows the expected shape with empty values; it is not
referenced by any kustomization.
