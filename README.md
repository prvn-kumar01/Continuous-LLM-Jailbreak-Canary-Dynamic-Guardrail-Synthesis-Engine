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
