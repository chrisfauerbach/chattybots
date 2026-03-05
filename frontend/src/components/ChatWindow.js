import React, { useEffect, useRef } from "react";

function ThinkingBubble({ agentName, side }) {
  return (
    <div className={`bubble-row ${side}`}>
      <div className={`bubble ${side} thinking-bubble`}>
        <div className="bubble-name">{agentName}</div>
        <div className="thinking-dots">
          <span className="dot"></span>
          <span className="dot"></span>
          <span className="dot"></span>
        </div>
      </div>
    </div>
  );
}

function ChatWindow({ messages, config, thinkingAgent }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, thinkingAgent]);

  if (messages.length === 0 && !thinkingAgent) {
    return (
      <div className="chat-window empty">
        <p>Configure the agents, type a conversation starter, and hit Start.</p>
      </div>
    );
  }

  const thinkingSide = thinkingAgent === config.agentA.name ? "left" : "right";

  return (
    <div className="chat-window">
      {messages.map((msg, i) => {
        const isAgentA = msg.agent === config.agentA.name;
        const isSystem = msg.agent === "system";
        const side = isSystem ? "system" : isAgentA ? "left" : "right";

        return (
          <div key={i} className={`bubble-row ${side}`}>
            <div className={`bubble ${side}`}>
              <div className="bubble-name">{msg.agent}</div>
              <div className="bubble-content">{msg.content}</div>
              {msg.stats && (
                <div className="bubble-stats">
                  <span>{msg.stats.model}</span>
                  <span>{msg.stats.total_duration}s</span>
                  <span>{msg.stats.tokens_generated} tokens</span>
                  <span>{msg.stats.tokens_per_second} t/s</span>
                  <span>prompt: {msg.stats.prompt_eval_duration}s</span>
                </div>
              )}
            </div>
          </div>
        );
      })}
      {thinkingAgent && (
        <ThinkingBubble agentName={thinkingAgent} side={thinkingSide} />
      )}
      <div ref={bottomRef} />
    </div>
  );
}

export default ChatWindow;
