import asyncio
import httpx
from dataclasses import dataclass, field


@dataclass
class AgentConfig:
    name: str
    model: str
    persona: str


@dataclass
class Conversation:
    agent_a: AgentConfig
    agent_b: AgentConfig
    ollama_base_url: str
    messages: list = field(default_factory=list)
    running: bool = False

    async def generate(self, agent: AgentConfig, conversation_history: list[dict]) -> dict:
        turn_count = len(conversation_history)
        system_prompt = (
            f"Your name is {agent.name}. {agent.persona}\n"
            "You are having a conversation with another person. "
            "Respond naturally and concisely. Do not narrate actions or use asterisks for actions.\n"
            "IMPORTANT: Pay close attention to the full conversation history above. "
            "Do NOT repeat points that have already been made. "
            "Build on what has been said, introduce new angles, ask follow-up questions, "
            "or respectfully challenge previous points. "
            "Keep the conversation progressing forward.\n"
            f"This is turn {turn_count} of the conversation."
        )

        messages = [{"role": "system", "content": system_prompt}] + conversation_history

        async with httpx.AsyncClient(timeout=120.0) as client:
            response = await client.post(
                f"{self.ollama_base_url}/api/chat",
                json={
                    "model": agent.model,
                    "messages": messages,
                    "stream": False,
                },
            )
            response.raise_for_status()
            data = response.json()

            # Ollama returns durations in nanoseconds
            total_ns = data.get("total_duration", 0)
            eval_count = data.get("eval_count", 0)
            eval_ns = data.get("eval_duration", 0)
            prompt_eval_ns = data.get("prompt_eval_duration", 0)

            tokens_per_sec = (eval_count / (eval_ns / 1e9)) if eval_ns > 0 else 0

            stats = {
                "model": agent.model,
                "total_duration": round(total_ns / 1e9, 2),
                "tokens_generated": eval_count,
                "tokens_per_second": round(tokens_per_sec, 1),
                "prompt_eval_duration": round(prompt_eval_ns / 1e9, 2),
            }

            return {"content": data["message"]["content"], "stats": stats}

    def get_history_for_agent(self, agent: AgentConfig, other: AgentConfig) -> list[dict]:
        """Build conversation history from this agent's perspective."""
        history = []
        for msg in self.messages:
            if msg["agent"] == agent.name:
                history.append({"role": "assistant", "content": msg["content"]})
            else:
                history.append({"role": "user", "content": msg["content"]})
        return history

    async def run(self, starter: str, on_message, on_thinking=None):
        """Run the conversation loop. Calls on_message(msg_dict) after each turn."""
        self.running = True
        self.messages = []

        # The starter becomes the first "user" message that agent A sees
        seed_msg = {"agent": self.agent_b.name, "content": starter}
        self.messages.append(seed_msg)
        await on_message(seed_msg)

        current_agent, other_agent = self.agent_a, self.agent_b

        while self.running:
            if on_thinking:
                await on_thinking(current_agent.name)

            history = self.get_history_for_agent(current_agent, other_agent)

            try:
                result = await self.generate(current_agent, history)
            except Exception as e:
                error_msg = {"agent": "system", "content": f"Error: {e}"}
                await on_message(error_msg)
                self.running = False
                break

            msg = {"agent": current_agent.name, "content": result["content"], "stats": result["stats"]}
            self.messages.append(msg)
            await on_message(msg)

            # Small delay to avoid hammering Ollama
            await asyncio.sleep(0.5)

            # Swap turns
            current_agent, other_agent = other_agent, current_agent

    def stop(self):
        self.running = False
