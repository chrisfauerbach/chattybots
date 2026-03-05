import React, { useEffect, useState } from "react";

function AgentFields({ label, agent, onChange, disabled, models }) {
  return (
    <fieldset className="agent-config" disabled={disabled}>
      <legend>{label}</legend>
      <label>
        Name
        <input
          type="text"
          value={agent.name}
          onChange={(e) => onChange({ ...agent, name: e.target.value })}
        />
      </label>
      <label>
        Model
        <select
          value={agent.model}
          onChange={(e) => onChange({ ...agent, model: e.target.value })}
        >
          {models.length === 0 && <option value="">Loading models...</option>}
          {models.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </label>
      <label>
        Persona
        <textarea
          rows={3}
          value={agent.persona}
          onChange={(e) => onChange({ ...agent, persona: e.target.value })}
        />
      </label>
    </fieldset>
  );
}

function ConfigPanel({ config, setConfig, disabled, apiUrl }) {
  const [models, setModels] = useState([]);

  useEffect(() => {
    fetch(`${apiUrl}/api/models`)
      .then((r) => r.json())
      .then((data) => {
        if (data.models && data.models.length > 0) {
          setModels(data.models);
          // Sync config model values to actual Ollama names.
          // If the current value doesn't exactly match any model,
          // find a partial match or fall back to the first model.
          const resolve = (current) => {
            if (data.models.includes(current)) return current;
            const match = data.models.find((m) => m.startsWith(current));
            return match || data.models[0];
          };
          setConfig((prev) => ({
            ...prev,
            agentA: { ...prev.agentA, model: resolve(prev.agentA.model) },
            agentB: { ...prev.agentB, model: resolve(prev.agentB.model) },
          }));
        }
      })
      .catch(() => {});
  }, [apiUrl, setConfig]);

  return (
    <div className="config-panel">
      <AgentFields
        label="Agent A"
        agent={config.agentA}
        onChange={(a) => setConfig({ ...config, agentA: a })}
        disabled={disabled}
        models={models}
      />
      <AgentFields
        label="Agent B"
        agent={config.agentB}
        onChange={(a) => setConfig({ ...config, agentB: a })}
        disabled={disabled}
        models={models}
      />
      <label className="starter-label">
        Conversation Starter
        <textarea
          rows={3}
          value={config.starter}
          onChange={(e) => setConfig({ ...config, starter: e.target.value })}
          disabled={disabled}
          placeholder='e.g. "What is the meaning of life?"'
        />
      </label>
    </div>
  );
}

export default ConfigPanel;
