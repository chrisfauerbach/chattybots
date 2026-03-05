#!/bin/bash
# Wait for Ollama to be ready, then pull the default models
echo "Waiting for Ollama to be ready..."
until curl -s http://localhost:11434/api/tags > /dev/null 2>&1; do
  sleep 2
done
echo "Ollama is ready. Pulling models..."

docker exec chattybots-ollama ollama pull deepseek-r1:8b
docker exec chattybots-ollama ollama pull mistral

echo "Done! Models are ready."
