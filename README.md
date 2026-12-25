# NGINX Reverse Proxy & Kubernetes Load Balancing

A local DevOps portfolio project demonstrating containerized application deployment, NGINX reverse proxying, Kubernetes load balancing, self-healing, horizontal scaling, and GitOps using Argo CD.

The project uses a React frontend and NestJS backend, deployed locally on a Kubernetes cluster created with kind. NGINX Gateway Fabric provides a single entry point for application traffic, while Kubernetes Services distribute backend requests across multiple replicas. Argo CD manages application deployment through Git.

## Key Features

- **Containerization:** Dockerized frontend and backend applications.
- **Kubernetes Orchestration:** Deployments, Services, replica management, and health probes.
- **NGINX Reverse Proxy:** Routes frontend and backend traffic through a single entry point.
- **Path-Based Routing:** `/` routes to the frontend, while `/api` routes to the backend.
- **Load Balancing:** Kubernetes Service distributes requests across three backend Pods.
- **Self-Healing:** Kubernetes automatically replaces failed backend Pods.
- **Horizontal Scaling:** Scale backend replicas by modifying Kubernetes manifests.
- **GitOps:** Argo CD automatically synchronizes Kubernetes resources with the GitHub repository.
- **Local Environment:** kind, Docker, and Kubernetes without cloud infrastructure.

## Architecture

```text
                    Browser
               (localhost:8080)
                       |
                       v
             NGINX Gateway Fabric
                (NGINX Data Plane)
                       |
              +--------+--------+
              |                 |
           /  |              /api
              |                 |
              v                 v
       frontend-service   backend-service
              |                 |
              v          Kubernetes Service
        Frontend Pod             |
                         +-------+-------+
                         |       |       |
                         v       v       v
                      Backend Backend Backend
                       Pod 1   Pod 2   Pod 3


              GitHub Repository
                       |
                       v
                    Argo CD
                       |
                       v
               Kubernetes Cluster
```

NGINX Gateway Fabric handles incoming HTTP traffic and routes requests to the appropriate Kubernetes Service. The backend Service selects ready backend Pods and distributes connections across them.

Argo CD monitors the Git repository and reconciles the Kubernetes cluster with the desired configuration. It operates independently of the application's HTTP request path.

## Technology Stack

| Technology | Purpose |
|---|---|
| React + TypeScript + Vite | Frontend application |
| NestJS + TypeScript | Backend API |
| Docker | Containerization |
| kind | Local Kubernetes cluster |
| Kubernetes | Container orchestration |
| NGINX Gateway Fabric | Reverse proxy and HTTP routing |
| Gateway API | Gateway and HTTPRoute configuration |
| Argo CD | GitOps continuous delivery |
| GitHub | Source code and Kubernetes manifests |

---

# Project Implementation & Screenshots

## 1. Local Kubernetes Environment Setup

The project begins by creating a local Kubernetes cluster using kind. This provides a lightweight Kubernetes environment for deploying and testing the application without requiring cloud infrastructure.

### 1.1 Create the kind Cluster

Created a local Kubernetes cluster named `nginx-lab` using the kind configuration.

![Create a local kind cluster](https://github.com/Dpk808/NginX-ArgoCD-SD/blob/main/Screenshots/1a.%20Create%20a%20local%20kind%20cluster.png)

### 1.2 Build the Frontend and Backend Images

Switched to the newly created Kubernetes context and built Docker images for both the frontend and backend applications.

![Switch context and build applications](https://github.com/Dpk808/NginX-ArgoCD-SD/blob/main/Screenshots/1b%20switch%20to%20the%20newly%20created%20context%20and%20build%20the%20apps%20backend%20and%20frontend.png)

### 1.3 Load Docker Images into kind

Loaded the locally built Docker images into the kind cluster so Kubernetes could deploy the applications without pulling them from an external registry.

![Load Docker images into kind](https://github.com/Dpk808/NginX-ArgoCD-SD/blob/main/Screenshots/1c%20Load%20the%20docker%20images%20to%20the%20cluster.png)

### 1.4 Install Gateway API CRDs

Installed the Kubernetes Gateway API Custom Resource Definitions (CRDs), which enable the use of Gateway and HTTPRoute resources.

![Install Gateway API CRDs](https://github.com/Dpk808/NginX-ArgoCD-SD/blob/main/Screenshots/1d%20Install%20Gateway%20API%20CRDs%20of%20nginx.png)

### 1.5 Install NGINX Gateway Fabric

Installed NGINX Gateway Fabric to provide an NGINX-powered implementation of the Kubernetes Gateway API.

![Install NGINX Gateway Fabric](https://github.com/Dpk808/NginX-ArgoCD-SD/blob/main/Screenshots/1e%20Install%20NGINX%20Gateway%20Fabric.png)

### 1.6 Verify NGINX Gateway Fabric

Verified that the NGINX Gateway Fabric controller and data-plane components were successfully deployed and running.

![Verify NGINX Gateway Fabric components](https://github.com/Dpk808/NginX-ArgoCD-SD/blob/main/Screenshots/1f%20Checking%20Controllers.png)

---

## 2. Application Deployment and Reverse Proxy Configuration

Before introducing GitOps, the application was deployed manually using Kubernetes manifests. This helped verify that the frontend, backend, Services, Gateway, and HTTPRoute were working correctly.

![Yaml Files for configuring Nginx](https://github.com/Dpk808/NginX-ArgoCD-SD/blob/main/Screenshots/2%20Yaml%20files%20that%20configured%20Nginx.png) 

### 2.1 Deploy the Application Manually 

Applied the Kubernetes manifests to deploy the frontend and backend applications, along with their respective Services and Gateway API resources.

![Deploy the application manually](https://github.com/Dpk808/NginX-ArgoCD-SD/blob/main/Screenshots/2a%20Deploy%20the%20app%20manually%20first.png)

### 2.2 Verify Kubernetes Deployments and Services

Verified the running frontend and backend Pods, their Deployments, and the corresponding Kubernetes Services.

The backend was deployed with three replicas to demonstrate traffic distribution and replica management.

![Verify Pods and Services](https://github.com/Dpk808/NginX-ArgoCD-SD/blob/main/Screenshots/2b%20Verify%20the%20deployment%20of%20pods%2C%20services.png)

### 2.3 Access the Application Through NGINX

Configured the Gateway and HTTPRoute resources to expose the application through the NGINX Gateway.

The application was accessed through a single entry point:

`http://localhost:8080`

![Access application through NGINX](https://github.com/Dpk808/NginX-ArgoCD-SD/blob/main/Screenshots/2c%20Access%20the%20application%20through%20NGINX.png)

### 2.4 Verify Frontend Routing

Accessed the frontend through the NGINX reverse proxy. Requests to `/` were routed to the internal `frontend-service`.

![Frontend application through NGINX](https://github.com/Dpk808/NginX-ArgoCD-SD/blob/main/Screenshots/2d%20frontend%20App%20works.png)

### 2.5 Verify Backend Routing Through NGINX

Tested the backend API through the same NGINX entry point.

Requests to `/api` were forwarded to `backend-service`, which routed them to one of the available backend Pods.

![Backend through NGINX reverse proxy](https://github.com/Dpk808/NginX-ArgoCD-SD/blob/main/Screenshots/2d.2%20Backend%20also%20works%20via%20reverse%20proxy.png)

### 2.6 Verify Direct Backend Access

Tested direct access to a backend Pod using Kubernetes port-forwarding.

This demonstrated the difference between accessing a backend directly and accessing it through the NGINX reverse proxy.

![Direct backend access without reverse proxy](https://github.com/Dpk808/NginX-ArgoCD-SD/blob/main/Screenshots/2e%20Backend%20without%20the%20reverse%20proxy.png)

![Backend response without reverse proxy](https://github.com/Dpk808/NginX-ArgoCD-SD/blob/main/Screenshots/2e.2%20Backend%20page%20without%20the%20reverse-proxy.png)

---

## 3. Kubernetes Load Balancing and Self-Healing

This stage demonstrates how Kubernetes manages multiple backend replicas, distributes incoming traffic, and maintains the desired number of Pods.

### 3.1 Demonstrate Kubernetes Service Load Balancing

Sent multiple HTTP requests through the NGINX Gateway to the backend API.

The responses showed different backend Pod names, confirming that requests were reaching multiple backend replicas through the Kubernetes Service.

![Load balancing across three backend Pods](https://github.com/Dpk808/NginX-ArgoCD-SD/blob/main/Screenshots/3a%20Loadbalancing%20works%20since%20my%2015%20requests%20reached%20all%20three%20pods.png)

### 3.2 Simulate Backend Pod Failure

Manually deleted one of the running backend Pods to simulate a failure.

This demonstrated how Kubernetes responds when a Pod managed by a Deployment becomes unavailable.

![Delete a backend Pod](https://github.com/Dpk808/NginX-ArgoCD-SD/blob/main/Screenshots/3b%20Lets%20check%20replica%20failure%20and%20recovery%20by%20deleting%20a%20pod.png)

### 3.3 Verify Automatic Pod Recovery

Kubernetes detected that the actual number of backend replicas was below the desired replica count.

The Deployment controller automatically created a replacement Pod to restore the desired state of three replicas.

![Kubernetes automatically recreates backend Pod](https://github.com/Dpk808/NginX-ArgoCD-SD/blob/main/Screenshots/3c%20Kubernetes%20auto%20creates%20the%20third%20pod.png)

---

## 4. Argo CD GitOps Integration

After verifying the application through manual deployment, Argo CD was introduced to manage Kubernetes resources through GitOps.

The GitHub repository serves as the source of truth for the desired Kubernetes configuration.

### 4.1 Prepare the Project for Argo CD

Organized the Kubernetes manifests and prepared the project repository for GitOps-based deployment.

![Prepare project for Argo CD](https://github.com/Dpk808/NginX-ArgoCD-SD/blob/main/Screenshots/4a%20Moving%20the%20project%20to%20argocd.png)

### 4.2 Push the Project to GitHub

Pushed the application source code, Dockerfiles, Kubernetes manifests, and Argo CD configuration to GitHub.

![Push project to GitHub](https://github.com/Dpk808/NginX-ArgoCD-SD/blob/main/Screenshots/4b%20Pushed%20the%20code%20to%20github.png)

### 4.3 Access the Argo CD Dashboard

Installed Argo CD in the local Kubernetes cluster and accessed its web interface.

![Access Argo CD UI](https://github.com/Dpk808/NginX-ArgoCD-SD/blob/main/Screenshots/4c%20Access%20the%20ArgoCD%20UI.png)

### 4.4 Retrieve Initial Argo CD Password

Retrieved the initial administrator password generated during the Argo CD installation.

![Retrieve initial Argo CD password](https://github.com/Dpk808/NginX-ArgoCD-SD/blob/main/Screenshots/4c.2%20getting%20the%20initial%20argoCD%20password.png)

### 4.5 Configure the Argo CD Application

Updated the Argo CD Application manifest with the correct GitHub repository URL and Kubernetes manifest path.

![Configure GitHub repository in Argo CD Application](https://github.com/Dpk808/NginX-ArgoCD-SD/blob/main/Screenshots/4d%20Make%20sure%20the%20repo%20name%20is%20placed%20correctly%20in%20the%20argocd's%20application.yaml%20file.png)

### 4.6 Deploy the Argo CD Application

Applied the Argo CD Application manifest to connect the GitHub repository with the local Kubernetes cluster.

![Deploy Argo CD Application](https://github.com/Dpk808/NginX-ArgoCD-SD/blob/main/Screenshots/4e%20Deploy%20the%20ArgoCD%20App.png)

### 4.7 Verify GitHub Repository Connection

Verified that Argo CD successfully connected to the GitHub repository and retrieved the Kubernetes manifests.

![GitHub repository connected to Argo CD](https://github.com/Dpk808/NginX-ArgoCD-SD/blob/main/Screenshots/4f%20the%20Github%20project%20is%20connected%20to%20the%20ArgoCD.png)

### 4.8 Verify Application in Argo CD

Verified the application resources and their synchronization status through the Argo CD dashboard.

![Argo CD application dashboard](https://github.com/Dpk808/NginX-ArgoCD-SD/blob/main/Screenshots/4g%20The%20ArgoCD%20displays%20the%20nginx%20project's%20app.png)

---

## 5. GitOps-Based Horizontal Scaling

Demonstrated how application scaling can be managed through Git rather than manually modifying the running Kubernetes resources.

### 5.1 Inspect the Initial Replica Configuration

Reviewed the backend Deployment manifest and its initial replica configuration.

![Inspect backend replica configuration](https://github.com/Dpk808/NginX-ArgoCD-SD/blob/main/Screenshots/5a%20Checking%20the%20scaling%20property%20via%20GitOps.png)

### 5.2 Update the Replica Count in Git

Changed the backend Deployment replica count from three to five in the Kubernetes manifest and pushed the update to GitHub.

![Push updated replica configuration to GitHub](https://github.com/Dpk808/NginX-ArgoCD-SD/blob/main/Screenshots/5b%20Pushed%20the%20changed%20yaml%20file%20to%20github%20with%20replica%20value%205.png)

### 5.3 Argo CD Detects the Git Change

Argo CD detected the updated desired state in the Git repository and synchronized the Kubernetes resources.

![Argo CD detects updated configuration](https://github.com/Dpk808/NginX-ArgoCD-SD/blob/main/Screenshots/5b.2%20New%20pods%20are%20being%20created.png)

### 5.4 Verify Automatic Scaling

Kubernetes created two additional backend Pods to match the updated desired replica count.

![Two additional backend Pods being created](https://github.com/Dpk808/NginX-ArgoCD-SD/blob/main/Screenshots/5c%20Two%20new%20pods%20were%20automatically%20created%20and%20total%205.png)


## Verified that the backend Deployment now maintains five running replicas after the GitOps synchronization.


---

## Repository Structure

```text
.
├── backend/
│   ├── src/
│   └── Dockerfile
├── frontend/
│   ├── src/
│   └── Dockerfile
├── k8s/
│   ├── namespace.yaml
│   ├── backend.yaml
│   ├── frontend.yaml
│   ├── gateway.yaml
│   └── httproute.yaml
├── argocd/
│   └── application.yaml
├── kind/
│   └── cluster.yaml
├── README.md
└── steps.md
```

## Key Takeaways

Through this project, I gained practical experience with:

- Building and containerizing separate frontend and backend applications.
- Deploying containerized applications to a local Kubernetes cluster.
- Configuring NGINX Gateway Fabric using Kubernetes Gateway API resources.
- Implementing path-based reverse proxy routing.
- Understanding the role of Kubernetes Services in backend traffic distribution.
- Demonstrating Pod failure recovery through Kubernetes Deployments.
- Scaling backend replicas using declarative Kubernetes manifests.
- Implementing GitOps workflows using GitHub and Argo CD.
- Managing Kubernetes desired state through version-controlled configuration.

## Environment

This project was implemented locally using Docker, kind, Kubernetes, NGINX Gateway Fabric, and Argo CD. No cloud infrastructure was required.

## Documentation

See [`steps.md`](steps.md) for the complete setup instructions, commands, deployment process, and testing procedures.
