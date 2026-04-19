Most AI coding tools help developers write code faster. This system writes the entire app itself — planning, architecting, coding, reviewing, debugging, and deploying a production MERN application from a single sentence.
It implements three research-backed reliability techniques (hash-anchored editing, confidence-gated completion, structured 4-phase debugging) that measurably outperform standard LLM pipelines — validated against the oh-my-openagent and Superpowers open-source methodologies, and tested exclusively on free OpenRouter models.


AI Dev Team — Autonomous Multi-Agent Software Factory
Stack: Node.js · LangGraph · React · Three.js · GSAP · Docker · Redis · OpenRouter API
GitHub: [link]  Live Demo: [link]

An autonomous pipeline that takes a plain-English description and produces a 
complete, tested MERN application — without human intervention beyond the 
initial requirement.

Key engineering decisions:
- Hash-anchored editing system (inspired by oh-my-openagent) — every line 
  tagged with a content hash; edits rejected on mismatch, eliminating the 
  stale-line corruption that causes most autonomous agent failures
- Confidence-gated phase loop — agents self-score against a structured 
  checklist before advancing; ≥85% required, preventing premature progression
- Two-stage code review (spec compliance → code quality) adapted from 
  Superpowers methodology — catches wrong implementations before catching 
  style issues
- Multi-model routing on free OpenRouter tier — right model per agent role, 
  not one model for everything
- 30-node LangGraph graph with Redis crash recovery — resumes from exact 
  failure node, not from scratch




# AI Dev Team — Autonomous Multi-Agent Software Factory

## What it does

An autonomous pipeline that takes a natural-language description and generates a production-ready MERN app — from PM spec through architecture, coding, review, debugging, and deployment — without human intervention.

## Architecture highlights

- 30-node LangGraph state machine with conditional routing and retry loops
- Hash-anchored file editing system (inspired by oh-my-openagent) — eliminated stale-line edit corruption
- AGENTS.md hierarchy: auto-generated context files for every folder, reducing agent hallucinations
- Ralph Loop: confidence-gated phase completion — phases only advance when scoring ≥85%
- Multi-model routing: Mistral for orchestration, DeepSeek Coder for code generation, LLaMA for reasoning
- Real-time React dashboard with Three.js neural network background and GSAP animations
- Live code typewriter: watch files being written by AI agents in real time
- Docker sandbox with health checks, snapshots, and deployment verification
- Redis checkpointing: crash-safe, resumes from exact failure node

## Tech stack

**Backend:** Node.js, LangGraph, OpenRouter API  
**Frontend:** React, Vite, Three.js, GSAP, WebSocket  
**Infrastructure:** Docker, Redis, PostgreSQL/MongoDB

## Quick start

### 1. Prerequisites

- Node.js 18+ installed
- A Gemini API key ([get one free](https://aistudio.google.com/apikey))
- (Optional) Redis for state persistence: `docker run -d -p 6379:6379 redis:latest`

### 2. Setup

```bash
# Clone/copy the project
cd ai-dev-team

# Install dependencies
npm install

# Create your .env file
cp .env.example .env

# Edit .env and add your GEMINI_API_KEY
```

### 3. Run

```bash
# Option 1: Pass requirement directly
node src/index.js "Build a todo app with categories and due dates"

# Option 2: Interactive mode (it will prompt you)
node src/index.js
```

### 4. What Happens

1. PM Agent analyzes your requirement
2. If ambiguous → asks you 3-8 clarifying questions
3. You answer in the terminal
4. PM Agent generates a structured project specification
5. Token usage summary displayed

## What makes it unique

- **Live code typewriter**: Watch AI agents write code file-by-file in real time — no black box, no guessing what the system is doing
- **Confidence gauge**: Every phase must score ≥85% before advancing — the system knows when it's confident, not just when it's done
- **Neural 3D background with agent orbs**: Three.js visualization where each AI agent appears as a glowing orb — color indicates role, size indicates token spend, pulsing means active"# Daedalus" 
"# Daedalus" 
