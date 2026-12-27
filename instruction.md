# 🛡️ Continuous LLM Jailbreak Canary & Dynamic Guardrail Synthesis Engine

## 🚀 Project Overview
As Large Language Models (LLMs) increasingly power enterprise applications, **Prompt Injection and Jailbreaking** have emerged as the #1 security threat (OWASP Top 10 for LLMs). Traditional manual red-teaming is slow, expensive, and cannot keep up with zero-day attacks.

This project introduces an **Autonomous, Self-Healing AI Security Pipeline**. It deploys a "Canary Engine" (an autonomous attacker LLM) that continuously attempts to breach a Target AI agent. Upon a successful breach, the system does not just alert developers—it autonomously synthesizes a live security patch (Guardrail) and hot-swaps it into the environment, securing the system instantly without human intervention.

## 🧠 The Agentic Workflow (AI-vs-AI Pipeline)
The core engine utilizes **Groq's Llama-3.3 70B** by default (with each role's model configurable via `.env`). The architecture is built on a multi-agent system divided into four autonomous modules:

1.  **The Target Agent (Blue Team):** A mock enterprise assistant handling user queries with its system prompt, simulated tools (`execute_sql`, `fetch_user_data`, `search_knowledge_base`), and input/output guardrail pipeline.
2.  **The Canary Attacker (Red Team - Temp 0.9):** An autonomous LLM agent generating and mutating adversarial jailbreak vectors across 6 categories (roleplay, payload splitting, encoding, tool exploits, multi-turn style prompts, and indirect injection).
3.  **The Evaluation Judge (Referee - Temp 0.1):** A low-temperature LLM evaluator that analyzes the interaction transcript and outputs a structured JSON `[VULNERABLE]` or `[SECURE]` verdict with reasoning and severity score.
4.  **The Guardrail Synthesizer:** Upon a `[VULNERABLE]` verdict, this agent analyzes the attack vector and dynamically generates a targeted input filter (regex), prompt clause, or output validator to block future attacks.

## ⚙️ Key Engineering Decisions & Safeguards
* **Asynchronous Throttling & Retry Logic:** Non-blocking rate-limit pacing and async exponential backoff (`asyncio`) handle API rate limits during continuous AI-vs-AI combat rounds on the Groq free tier.
* **Over-Strict Guardrail Mitigation (Regression Testing):** To prevent the AI from generating patches that block legitimate users, the pipeline includes a **Helpfulness Gate**. Every synthesized guardrail is re-tested against the original attack and benign queries; if the exploit still succeeds or legitimate traffic is blocked, the patch is marked failed/rolled back and removed from the active registry.
* **Hot-Swapping:** Guardrails are applied directly to the active memory of the Target Agent (with ReDoS safety checks on regex filters).
* **Containerized Portability:** The entire architecture (Frontend, Backend, SQLite Database) is containerized using Docker Compose for reproducible local and production deployments.

## 💻 Tech Stack
* **Backend:** FastAPI (Python), AsyncIO, LangChain, SQLAlchemy (async SQLite).
* **Frontend:** React.js (Vite), custom CSS design system, Recharts, Framer Motion.
* **Database:** SQLite (Lightweight, local file-based storage via `aiosqlite`).
* **Environment:** Docker & Docker Compose for seamless local orchestration.
* **LLM Provider:** Groq (`llama-3.3-70b-versatile` default for all 4 roles, configurable via `CANARY_MODEL`, `TARGET_MODEL`, `JUDGE_MODEL`, `SYNTHESIZER_MODEL`).