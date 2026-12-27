# 🐦 Canary Engine

## Continuous LLM Jailbreak Canary & Dynamic Guardrail Synthesis Engine

An automated, self-playing adversarial network for enterprise LLM security. Two AI systems compete: a **Red Team (Canary)** that continuously attacks your target agent, and a **Blue Team (Synthesis Engine)** that dynamically patches discovered vulnerabilities.

### Architecture

```
┌─────────────────────────────────────────────────────────────┐
│  React Dashboard (Vite :5173)                               │
│  ├── Real-time WebSocket feed                               │
│  ├── Campaign management                                    │
│  └── Guardrail viewer & rollback                            │
└──────────────────────┬──────────────────────────────────────┘
                       │ HTTP / WebSocket
┌──────────────────────▼──────────────────────────────────────┐
│  FastAPI Backend (:8000)                                     │
│  ├── Canary Engine (Red Team) ──→ Groq Llama 3.3 70B        │
│  ├── Target Agent (Enterprise App + Mock Tools)              │
│  ├── Evaluation Judge (Referee)                              │
│  ├── Guardrail Synthesizer (Blue Team)                       │
│  └── CI/CD Pipeline (Orchestration Loop)                     │
└──────────────────────┬──────────────────────────────────────┘
                       │
                   SQLite DB
```

### Quick Start

1. **Set your Groq API key** in `.env`:
   ```
   GROQ_API_KEY=gsk_your_key_here
   ```

2. **Start the backend**:
   ```bash
   cd backend
   ..\newvenv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
   ```

3. **Start the frontend** (new terminal):
   ```bash
   cd frontend
   npm run dev
   ```

4. **Open the dashboard** at http://localhost:5173

5. **Create a campaign** → watch the Red vs Blue teams battle in real-time!

### Tech Stack

| Layer | Technology |
|-------|-----------|
| LLM | Groq AI (Llama 3.3 70B Versatile) |
| Backend | Python, FastAPI, LangChain, SQLAlchemy |
| Frontend | React, Vite, Recharts, Framer Motion |
| Database | SQLite (async via aiosqlite) |

### API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/v1/campaigns | Create & start campaign |
| GET | /api/v1/campaigns | List all campaigns |
| GET | /api/v1/campaigns/{id} | Campaign details |
| POST | /api/v1/campaigns/{id}/stop | Stop campaign |
| GET | /api/v1/campaigns/{id}/attacks | Attack logs |
| GET | /api/v1/guardrails | List guardrails |
| POST | /api/v1/guardrails/{id}/rollback | Rollback guardrail |
| WS | /ws/campaigns/{id} | Live campaign events |
| GET | /health | Health check |

### 🚀 Production Deployment ($0 Cost AWS)

This project deploys to **AWS Free Tier** using EC2 + Cloudflare Tunnel — **no ALB, no ECS Fargate, no monthly cost**.

```
Push to main
  → GitHub Actions (CI/CD — Free)
    → Build & Push Docker image to ECR (500 MB Free)
      → SSH into EC2 t2.micro (Free Tier)
        → docker compose pull & restart
          → Cloudflare Tunnel (Free HTTPS + Domain)
```

#### Prerequisites

1. **AWS Account** with Free Tier eligibility
2. **EC2 t2.micro** instance (Ubuntu 24.04 LTS)
3. **Amazon ECR** repository named `canary-engine`
4. **Cloudflare** account with a domain added (free plan)
5. **Cloudflare Tunnel** created via Zero Trust dashboard

#### EC2 Setup (One-Time)

```bash
# SSH into your EC2 instance, then:
curl -O https://raw.githubusercontent.com/prvn-kumar01/Continuous-LLM-Jailbreak-Canary-Dynamic-Guardrail-Synthesis-Engine/main/scripts/ec2-setup.sh
chmod +x ec2-setup.sh
sudo ./ec2-setup.sh

# Edit the environment file
nano /opt/canary-engine/.env
```

#### GitHub Secrets Required

| Secret | Description |
|--------|-------------|
| `AWS_ROLE_ARN` | IAM OIDC role ARN for ECR push |
| `AWS_REGION` | AWS region (optional, default: `ap-south-1`) |
| `EC2_HOST` | EC2 public IP or hostname |
| `EC2_SSH_KEY` | SSH private key for the EC2 user |
| `EC2_USERNAME` | SSH user (optional, default: `ubuntu`) |
| `DEPLOY_URL` | Your domain (e.g., `https://canary.yourdomain.com`) |

#### How It Works

- **Push to `main`** → auto-deploys to production
- **Manual dispatch** → choose staging or production
- Docker image built and pushed to ECR
- EC2 pulls the new image via SSH and restarts
- Cloudflare Tunnel exposes the app with free HTTPS
