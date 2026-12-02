import json
from collections.abc import AsyncIterator

import httpx

from .config import Settings
from .schemas import ChatRequest


class OllamaUnavailable(Exception):
    pass


async def list_models(settings: Settings) -> list[str]:
    """Return installed model names without calling any cloud service."""
    try:
        async with httpx.AsyncClient(timeout=4.0) as client:
            response = await client.get(f"{settings.ollama_url}/api/tags")
            response.raise_for_status()
    except httpx.HTTPError as error:
        raise OllamaUnavailable("Ollama is not reachable on this Mac.") from error

    payload = response.json()
    return [item["name"] for item in payload.get("models", []) if item.get("name")]


async def stream_chat(request: ChatRequest, settings: Settings) -> AsyncIterator[dict[str, str]]:
    """Translate Ollama's JSONL stream into Lantern's small event protocol."""
    payload: dict[str, object] = {
        "model": request.model,
        "messages": [message.model_dump() for message in request.messages],
        "stream": True,
    }
    if request.temperature is not None:
        payload["options"] = {"temperature": request.temperature}

    timeout = httpx.Timeout(connect=6.0, read=settings.request_timeout_seconds, write=20.0, pool=20.0)
    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            async with client.stream("POST", f"{settings.ollama_url}/api/chat", json=payload) as response:
                response.raise_for_status()
                async for line in response.aiter_lines():
                    if not line:
                        continue
                    event = json.loads(line)
                    if event.get("error"):
                        yield {"type": "error", "message": str(event["error"])}
                        return
                    text = event.get("message", {}).get("content", "")
                    if text:
                        yield {"type": "token", "text": text}
                    if event.get("done"):
                        yield {"type": "done"}
                        return
    except (httpx.HTTPError, json.JSONDecodeError) as error:
        yield {"type": "error", "message": f"Local model error: {error}"}
