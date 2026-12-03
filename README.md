# End-to-End DevOps CI/CD & Kubernetes Deployment: 2048 Game

An automated, end-to-end DevOps pipeline that provisions cloud infrastructure on AWS using **Terraform**, containerizes a web-based **2048 Game** with **Docker**, automates builds and deployments via **Jenkins** and **GitHub Webhooks**, and orchestrates high-availability pods on **Kubernetes (`k3s`)**.

---

## Architecture Overview

```text
Developer (Git Push) ──► GitHub (Webhook) ──► Jenkins CI/CD Pipeline
                                                     │
                   ┌─────────────────────────────────┴─────────────────────────────────┐
                   ▼                                                                   ▼
       Build & Push Docker Image                                           Deploy to Kubernetes (k3s)
     (nukalarani/2048-game:latest)                                       (Rolling Update + NodePort 30080)
                   │                                                                   │
                   └─────────────────────────► Docker Hub ◄────────────────────────────┘
```

### Tech Stack
* **Cloud & IaC:** AWS EC2 (`Ubuntu 24.04`), Security Groups, Terraform
* **CI/CD Automation:** GitHub, GitHub Webhooks, Jenkins Declarative Pipeline
* **Containerization & Registry:** Docker (`nginx:alpine`), Docker Hub
* **Orchestration:** Kubernetes (`k3s`), `kubectl`, `Deployment` & `NodePort` Service
* **Application:** HTML5, CSS3, Vanilla JavaScript (2048 Game with keyboard & touch support)

---

## Repository Structure

```text
2048-game/
├── terraform/
│   ├── provider.tf        # AWS provider configuration
│   ├── main.tf            # EC2, Security Group, & automated bootstrap (Docker, Jenkins, k3s)
│   └── outputs.tf         # Public IP, Jenkins URL, and Live Game URL outputs
├── index.html             # 2048 game UI layout
├── style.css              # Responsive tile styling and animations
├── script.js              # Game logic, scoring, keyboard & swipe controls
├── Dockerfile             # Lightweight Nginx container build
├── Jenkinsfile            # Automated 4-stage CI/CD pipeline
├── k8s.yaml               # Kubernetes Deployment (2 replicas) & NodePort Service (30080)
└── README.md              # Project documentation
```

---

## Step 1: Provision Infrastructure with Terraform

Terraform provisions an AWS EC2 instance (`t3.small` / `20 GB gp3`), configures firewall rules (`22`, `80`, `8080`, `30080`), and automatically installs **Docker**, **Jenkins**, and **Kubernetes (`k3s`)** via `user_data`.

```bash
cd terraform
terraform init
terraform apply -auto-approve
```

After provisioning completes (~3 minutes), Terraform outputs:
* **Jenkins Dashboard:** `http://<EC2-PUBLIC-IP>:8080`
* **Live 2048 Game:** `http://<EC2-PUBLIC-IP>:30080`

---

## Step 2: Configure Jenkins & GitHub Webhook

### 1. Unlock Jenkins & Add Credentials
1. Retrieve the initial admin password from the EC2 instance:
   ```bash
   sudo cat /var/lib/jenkins/secrets/initialAdminPassword
   ```
2. Install suggested plugins and navigate to **Manage Jenkins → Credentials → System → Global credentials**.
3. Add a **Username with password** credential:
   * **ID:** `dockerhub-creds`
   * **Username:** `nukalarani`
   * **Password:** Docker Hub Personal Access Token

### 2. Create Pipeline Job
1. Create a **New Item → Pipeline** (`2048-pipeline`).
2. Under **Triggers**, enable **`GitHub hook trigger for GITScm polling`**.
3. Under **Pipeline**, select **Pipeline script from SCM → Git**:
   * **Repository URL:** `https://github.com`
   * **Branch:** `*/main`
   * **Script Path:** `Jenkinsfile`

### 3. Configure GitHub Webhook
1. Go to **GitHub Repository → Settings → Webhooks → Add webhook**.
2. Set **Payload URL** to `http://<EC2-PUBLIC-IP>:8080/github-webhook/`.
3. Set **Content type** to `application/json` and select **Just the push event**.
4. Every `git push` to `main` now automatically triggers Jenkins to build a new image, push to Docker Hub, and roll out the update to Kubernetes.

---

## Step 3: Kubernetes Scaling, Self-Healing & Exposure

The `k8s.yaml` manifest deploys **2 replicas** of the 2048 container behind a `NodePort` service on port **`30080`**.

### Verify Deployment & Service Exposure
```bash
kubectl get all -o wide
kubectl describe svc game-2048-service
```

### Horizontal Scaling (2 → 5 Replicas)
```bash
kubectl scale deployment/game-2048 --replicas=5
kubectl get pods -w
```

### Scale Back Down (5 → 2 Replicas)
```bash
kubectl scale deployment/game-2048 --replicas=2
kubectl get pods
```

### Verify Self-Healing (High Availability)
Deleting an active pod triggers Kubernetes to automatically spin up a replacement pod:
```bash
kubectl delete pod \$(kubectl get pods -l app=game-2048 -o jsonpath='{.items[0].metadata.name}')
kubectl get pods
```

---

## Cleanup (AWS Cost Management)

To avoid ongoing AWS charges when testing is complete, destroy all provisioned cloud resources:

```bash
cd terraform
terraform destroy -auto-approve
```
