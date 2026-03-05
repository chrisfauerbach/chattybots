import os
import asyncio
import httpx
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from conversation import Conversation, AgentConfig

app = FastAPI(title="ChattyBots")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")

# Store active conversation per websocket
active_conversations: dict[int, Conversation] = {}


@app.get("/api/models")
async def list_models():
    """List available Ollama models."""
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(f"{OLLAMA_BASE_URL}/api/tags")
            response.raise_for_status()
            data = response.json()
            return {"models": [m["name"] for m in data.get("models", [])]}
    except Exception as e:
        return {"models": [], "error": str(e)}


@app.websocket("/ws/conversation")
async def conversation_ws(websocket: WebSocket):
    await websocket.accept()
    ws_id = id(websocket)

    try:
        while True:
            data = await websocket.receive_json()
            action = data.get("action")

            if action == "start":
                # Stop any existing conversation
                if ws_id in active_conversations:
                    active_conversations[ws_id].stop()

                config = data.get("config", {})
                conversation = Conversation(
                    agent_a=AgentConfig(
                        name=config["agentA"]["name"],
                        model=config["agentA"]["model"],
                        persona=config["agentA"]["persona"],
                    ),
                    agent_b=AgentConfig(
                        name=config["agentB"]["name"],
                        model=config["agentB"]["model"],
                        persona=config["agentB"]["persona"],
                    ),
                    ollama_base_url=OLLAMA_BASE_URL,
                )
                active_conversations[ws_id] = conversation

                async def on_message(msg):
                    await websocket.send_json({"type": "message", "data": msg})

                async def on_thinking(agent_name):
                    await websocket.send_json({"type": "thinking", "data": agent_name})

                # Run conversation in background task
                async def run_conversation():
                    try:
                        await conversation.run(config["starter"], on_message, on_thinking)
                    except Exception as e:
                        try:
                            await websocket.send_json(
                                {"type": "error", "data": str(e)}
                            )
                        except Exception:
                            pass
                    finally:
                        await websocket.send_json({"type": "stopped"})

                asyncio.create_task(run_conversation())

            elif action == "stop":
                if ws_id in active_conversations:
                    active_conversations[ws_id].stop()

    except WebSocketDisconnect:
        if ws_id in active_conversations:
            active_conversations[ws_id].stop()
            del active_conversations[ws_id]
