import React, { useState, useRef, useCallback } from "react";
import ConfigPanel from "./components/ConfigPanel";
import ChatWindow from "./components/ChatWindow";
import Controls from "./components/Controls";
import "./App.css";

const WS_URL =
  process.env.REACT_APP_WS_URL || "ws://localhost:8000/ws/conversation";
const API_URL = process.env.REACT_APP_API_URL || "http://localhost:8000";

function App() {
  const [messages, setMessages] = useState([]);
  const [isRunning, setIsRunning] = useState(false);
  const [thinkingAgent, setThinkingAgent] = useState(null);
  const [config, setConfig] = useState({
    agentA: { name: "Alice", model: "deepseek-r1:8b", persona: "You are a curious and thoughtful philosopher who loves exploring ideas." },
    agentB: { name: "Bob", model: "mistral", persona: "You are a witty skeptic who challenges assumptions with sharp logic." },
    starter: "",
  });
  const wsRef = useRef(null);

  const handleStart = useCallback(() => {
    if (!config.starter.trim()) return;

    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      setMessages([]);
      setIsRunning(true);
      ws.send(JSON.stringify({ action: "start", config }));
    };

    ws.onmessage = (event) => {
      const payload = JSON.parse(event.data);
      if (payload.type === "thinking") {
        setThinkingAgent(payload.data);
      } else if (payload.type === "message") {
        setThinkingAgent(null);
        setMessages((prev) => [...prev, payload.data]);
      } else if (payload.type === "stopped") {
        setThinkingAgent(null);
        setIsRunning(false);
      } else if (payload.type === "error") {
        setThinkingAgent(null);
        setMessages((prev) => [
          ...prev,
          { agent: "system", content: `Error: ${payload.data}` },
        ]);
        setIsRunning(false);
      }
    };

    ws.onclose = () => {
      setIsRunning(false);
    };
  }, [config]);

  const handleStop = useCallback(() => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ action: "stop" }));
    }
  }, []);

  return (
    <div className="app">
      <header className="app-header">
        <h1>ChattyBots</h1>
        <p className="subtitle">Watch two LLMs have a conversation</p>
      </header>
      <div className="app-body">
        <aside className="sidebar">
          <ConfigPanel
            config={config}
            setConfig={setConfig}
            disabled={isRunning}
            apiUrl={API_URL}
          />
          <Controls
            isRunning={isRunning}
            onStart={handleStart}
            onStop={handleStop}
            canStart={config.starter.trim().length > 0}
          />
        </aside>
        <main className="chat-area">
          <ChatWindow messages={messages} config={config} thinkingAgent={thinkingAgent} />
        </main>
      </div>
    </div>
  );
}

export default App;
