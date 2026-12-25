# NGINX Reverse Proxy & Kubernetes Load Balancing

A local DevOps portfolio project demonstrating:

- NGINX Gateway Fabric as an NGINX-powered Kubernetes Gateway API implementation.
- HTTP reverse proxy routing: `/` to the frontend and `/api` to the backend.
- Kubernetes Service load balancing across three backend Pods.
- Replica recovery and horizontal scaling.
- Argo CD GitOps synchronization from Git.

## Architecture

```text
Browser (localhost:8080)
        |
        v
NGINX Gateway Fabric (NGINX data plane)
        |
        +---- / ------------------> frontend-service
        |
        +---- /api/* -------------> backend-service
                                         |
                              Kubernetes Service
                                         |
                         +---------------+---------------+
                         |               |               |
                     backend Pod 1  backend Pod 2  backend Pod 3
```

NGINX Gateway Fabric handles the HTTP reverse-proxy/routing layer. The Kubernetes `backend-service` selects ready backend Pods and distributes connections across them. Argo CD reconciles the application manifests from Git; it is not in the request path.

## Repository layout

- `frontend/`: React + TypeScript + Vite UI.
- `backend/`: NestJS API with instance-identification endpoint.
- `k8s/`: Kubernetes namespace, deployments, services, Gateway and HTTPRoute.
- `argocd/`: Argo CD Application manifest.
- `steps.md`: end-to-end setup and demonstration guide.

See [steps.md](steps.md) and follow it in order.
