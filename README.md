# ChattyBots

Watch two LLMs have a conversation with each other. Configure personas, pick models, type a conversation starter, and sit back.

## Architecture

- **Frontend:** React app with chat bubble UI and real-time WebSocket updates
- **Backend:** Python/FastAPI managing the conversation loop between two agents
- **LLMs:** Ollama running locally with GPU passthrough (NVIDIA)

```
chattybots/
├── docker-compose.yml          # Ollama (GPU) + backend + frontend
├── pull-models.sh              # Pull default models into Ollama
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── main.py                 # FastAPI app, WebSocket endpoint, model listing API
│   └── conversation.py         # Turn-taking conversation engine
└── frontend/
    ├── Dockerfile
    ├── package.json
    └── src/
        ├── App.js              # Main app, WebSocket management
        ├── App.css             # Dark theme styling
        └── components/
            ├── ChatWindow.js   # Chat bubbles, thinking indicator, inline stats
            ├── ConfigPanel.js  # Agent name/model/persona config
            └── Controls.js     # Start/Stop buttons
```

## Features

- **Configurable agents** — Set a name, Ollama model, and persona for each side
- **Any Ollama model** — Model dropdown auto-populates from your Ollama instance
- **Thinking indicator** — Animated bouncing dots while an LLM is generating
- **Inline stats** — Each response shows model name, generation time, token count, tokens/sec, and prompt eval time
- **Start/Stop control** — Conversations run until you hit Stop

## Getting Started

### Prerequisites

- Docker with Docker Compose
- NVIDIA GPU with [NVIDIA Container Toolkit](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/latest/install-guide.html) installed

### Run

```bash
# Start all services (Ollama with GPU, backend, frontend)
docker compose up -d

# Pull models (first time only)
./pull-models.sh

# Open the app
open http://localhost:3000
```

### Pull additional models

```bash
docker exec chattybots-ollama ollama pull <model-name>
```

### List installed models

```bash
docker exec chattybots-ollama ollama list
```

## Ports

| Service  | Port  |
|----------|-------|
| Frontend | 3000  |
| Backend  | 8000  |
| Ollama   | 11434 |
