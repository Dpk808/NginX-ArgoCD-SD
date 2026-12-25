# End-to-end project steps

This guide deploys the project locally on a kind Kubernetes cluster on macOS. It uses Docker, kind, kubectl, Helm, Git, and Argo CD. Commands are intended for zsh/bash.

> Important: NGINX Gateway Fabric is the NGINX-powered Gateway API controller. The Gateway API `HTTPRoute` sends traffic to a Kubernetes Service; that Service selects the three backend Pods. This makes the responsibilities visible and avoids confusing the ingress controller with the Service load-balancing layer.

## 0. Prerequisites

Install/check these tools:

```bash
docker --version
kind version
kubectl version --client
helm version
git --version
```

If missing, install with Homebrew:

```bash
brew install docker kind kubectl helm git
```

Make sure Docker Desktop or OrbStack is running.

## 1. Inspect the project

From the extracted project directory:

```bash
cd nginx-k8s-argocd-project
```

The backend and frontend have separate package files and Dockerfiles. No cloud account is required.

## 2. Create a local kind cluster

The included `kind/cluster.yaml` creates a dedicated single-node cluster. We will use `kubectl port-forward` to access the Gateway data-plane Service locally.

```bash
kind create cluster --name nginx-lab --config kind/cluster.yaml
kubectl cluster-info --context kind-nginx-lab
kubectl get nodes
```

If the cluster already exists, do not create it again. Use:

```bash
kubectl config use-context kind-nginx-lab
```

## 3. Build the application images

Build for the architecture of your Mac. Docker Desktop/OrbStack on Apple Silicon can build arm64 images for kind on arm64.

```bash
docker build -t nginx-lab-backend:1.0 ./backend
docker build -t nginx-lab-frontend:1.0 ./frontend
```

Load both images into kind:

```bash
kind load docker-image nginx-lab-backend:1.0 --name nginx-lab
kind load docker-image nginx-lab-frontend:1.0 --name nginx-lab
```

## 4. Install Gateway API CRDs

Install the standard Gateway API CRDs required by NGINX Gateway Fabric. The project pins NGINX Gateway Fabric v2.9.2 and uses its matching CRD bundle.

```bash
kubectl kustomize "https://github.com/nginx/nginx-gateway-fabric/config/crd/gateway-api/standard?ref=v2.9.2" | kubectl apply -f -
```

Wait for CRDs:

```bash
kubectl wait --for=condition=Established --timeout=120s crd/gateways.gateway.networking.k8s.io
kubectl wait --for=condition=Established --timeout=120s crd/httproutes.gateway.networking.k8s.io
```

## 5. Install NGINX Gateway Fabric

Install the controller with Helm:

```bash
helm install nginx-gateway-fabric \
  oci://ghcr.io/nginx/charts/nginx-gateway-fabric \
  --version 2.9.2 \
  --namespace nginx-gateway-fabric \
  --create-namespace
```

Check the controller:

```bash
kubectl get pods -n nginx-gateway-fabric
kubectl get gatewayclass
```

The GatewayClass should become accepted. If the controller is still starting, wait and check again:

```bash
kubectl wait --for=condition=Available deployment/nginx-gateway-fabric-nginx-gateway-fabric \
  -n nginx-gateway-fabric --timeout=180s
```

If the Deployment name differs in a later chart release, use `kubectl get deploy -n nginx-gateway-fabric` and wait for the listed controller Deployment.

## 6. Deploy the app manually first

For the first pass, apply the manifests directly so you can verify the app before introducing GitOps:

```bash
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/backend.yaml
kubectl apply -f k8s/frontend.yaml
kubectl apply -f k8s/gateway.yaml
kubectl apply -f k8s/httproute.yaml

kubectl get pods -n nginx-lab
kubectl get svc -n nginx-lab
kubectl get gateway,httproute -n nginx-lab
```

Wait for all three backend replicas and the frontend:

```bash
kubectl rollout status deployment/backend -n nginx-lab --timeout=180s
kubectl rollout status deployment/frontend -n nginx-lab --timeout=180s
```

Check Gateway status:

```bash
kubectl describe gateway nginx-lab-gateway -n nginx-lab
kubectl describe httproute nginx-lab-route -n nginx-lab
```

Look for `Accepted=True` and `Programmed=True` conditions on the Gateway, and `Accepted=True` / `ResolvedRefs=True` on the HTTPRoute.

## 7. Access the application through NGINX

NGINX Gateway Fabric provisions a data-plane Service for the Gateway. Service naming can vary by controller/chart version and Gateway configuration. Find it:

```bash
kubectl get svc -A
```

Find the NGINX data-plane Service associated with `nginx-lab-gateway` in namespace `nginx-lab`. Then port-forward it (replace `<gateway-data-plane-service>` with the actual Service name):

```bash
kubectl port-forward -n nginx-lab svc/<gateway-data-plane-service> 8080:80
```

Keep that terminal open. Open:

- Frontend: http://localhost:8080
- Backend diagnostic endpoint: http://localhost:8080/api/instance

If the data-plane Service exposes a different service port, use the port shown by `kubectl get svc -n nginx-lab`.

## 8. Demonstrate reverse proxy routing

The browser calls `http://localhost:8080`, which reaches NGINX Gateway Fabric. The HTTPRoute sends `/` to `frontend-service` and `/api` to `backend-service`.

Test the API through NGINX:

```bash
curl -i http://localhost:8080/api/instance
```

The response includes an `instance` value and a `pod` hostname. The frontend also requests `/api/instance` using a relative URL, so it does not need to know any backend Pod address.

The backend Pods are not exposed with NodePort or LoadBalancer Services. Their `ClusterIP` Service is internal to the cluster.

## 9. Demonstrate Kubernetes Service load balancing

Run multiple requests:

```bash
for i in {1..15}; do
  curl -s http://localhost:8080/api/instance
  echo
done
```

You should see different `pod` hostnames and instance labels across requests. The exact order is not guaranteed. Kubernetes Service routing is connection-based and should not be presented as a strict round-robin guarantee.

For a compact view:

```bash
for i in {1..15}; do
  curl -s http://localhost:8080/api/instance \
    | python3 -c 'import json,sys; d=json.load(sys.stdin); print(d["instance"], d["pod"])'
done
```

Also inspect endpoints:

```bash
kubectl get endpointslice -n nginx-lab
kubectl get pods -n nginx-lab -o wide
```

## 10. Demonstrate replica failure and recovery

List Pods:

```bash
kubectl get pods -n nginx-lab -l app=backend
```

Delete one backend Pod (replace the name):

```bash
kubectl delete pod <backend-pod-name> -n nginx-lab
```

Watch Kubernetes create a replacement:

```bash
kubectl get pods -n nginx-lab -l app=backend -w
```

In another terminal, keep sending requests through NGINX. Ready endpoints should continue serving traffic while the replacement starts.

Stop watching with Ctrl+C.

## 11. Demonstrate scaling

Scale from three to five replicas:

```bash
kubectl scale deployment/backend --replicas=5 -n nginx-lab
kubectl rollout status deployment/backend -n nginx-lab
kubectl get pods -n nginx-lab -l app=backend
```

Send requests again and observe the additional Pod hostnames.

Important: this imperative scale command is a temporary experiment. Once Argo CD manages the Deployment, Git is the source of truth and Argo CD may revert manual changes. For the GitOps demonstration, change `spec.replicas` in `k8s/backend.yaml`, commit and push, then let Argo CD sync.

## 12. Put the project under Argo CD

### 12.1 Install Argo CD

```bash
kubectl create namespace argocd
kubectl apply -n argocd \
  -f https://raw.githubusercontent.com/argoproj/argo-cd/stable/manifests/install.yaml
kubectl wait --for=condition=Available deployment/argocd-server \
  -n argocd --timeout=300s
```

Access the UI in another terminal:

```bash
kubectl port-forward svc/argocd-server -n argocd 8081:443
```

Open https://localhost:8081 and accept the local self-signed certificate warning.

Get the initial admin password:

```bash
kubectl -n argocd get secret argocd-initial-admin-secret \
  -o jsonpath="{.data.password}" | base64 -d
echo
```

Username: `admin`.

### 12.2 Push this repository to GitHub

Create an empty GitHub repository, then from the project root:

```bash
git init
git add .
git commit -m "Add NGINX Kubernetes load balancing project"
git branch -M main
git remote add origin https://github.com/<YOUR-USERNAME>/<YOUR-REPOSITORY>.git
git push -u origin main
```

### 12.3 Update the Argo CD Application

Edit `argocd/application.yaml` and replace:

```yaml
repoURL: https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
```

with your actual repository URL. Commit and push the change.

Apply the Application:

```bash
kubectl apply -f argocd/application.yaml
```

Check:

```bash
kubectl get applications -n argocd
```

The Application uses automated sync and self-healing. Argo CD will reconcile the resources under `k8s/`.

If the repository is private, configure repository credentials in Argo CD before syncing. Do not put GitHub tokens in this repository.

### 12.4 Demonstrate GitOps

Change the backend replica count in `k8s/backend.yaml` from `3` to `5`, then:

```bash
git add k8s/backend.yaml
git commit -m "Scale backend to five replicas"
git push
```

Watch Argo CD:

```bash
kubectl get applications -n argocd -w
kubectl get pods -n nginx-lab -l app=backend -w
```

The desired replica count should converge to five.

## 13. Useful troubleshooting commands

```bash
kubectl get pods -A
kubectl get gatewayclass
kubectl get gateway,httproute -n nginx-lab
kubectl describe gateway nginx-lab-gateway -n nginx-lab
kubectl describe httproute nginx-lab-route -n nginx-lab
kubectl logs -n nginx-gateway-fabric deploy/nginx-gateway-fabric-nginx-gateway-fabric
kubectl logs -n nginx-lab deploy/backend
kubectl logs -n nginx-lab deploy/frontend
kubectl get endpointslice -n nginx-lab
```

To inspect actual deployment names if a log command does not match:

```bash
kubectl get deploy -A
```

## 14. Cleanup

Delete the Argo CD Application first if it is managing the app:

```bash
kubectl delete -f argocd/application.yaml
```

Then delete the local cluster:

```bash
kind delete cluster --name nginx-lab
```

## 15. What to capture for the GitHub README

1. `kubectl get pods -n nginx-lab` showing three backend replicas.
2. Browser showing the frontend through NGINX.
3. Repeated `/api/instance` requests showing different Pod hostnames.
4. Gateway and HTTPRoute status showing Accepted/Programmed.
5. Pod deletion and replacement.
6. Five replicas after scaling.
7. Argo CD Application showing Synced and Healthy.
8. Git commit changing replicas and Argo CD applying it.

## Technical distinction to explain in an interview

- NGINX Gateway Fabric is the NGINX-based HTTP gateway/reverse-proxy layer.
- `HTTPRoute` defines which Service receives each URL path.
- Kubernetes Service provides a stable virtual IP and routes traffic to ready Pods selected by its labels.
- Deployment maintains the desired number of Pods and replaces failed Pods.
- Argo CD continuously reconciles Kubernetes resources with the Git repository.

Do not claim that Kubernetes Service guarantees strict round-robin ordering. Demonstrate the different Pod hostnames and explain that request distribution depends on connections and the cluster networking implementation.
