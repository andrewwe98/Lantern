from typing import Literal

from pydantic import BaseModel, Field


class Message(BaseModel):
    role: Literal["system", "user", "assistant"]
    content: str = Field(min_length=1, max_length=24_000)


class ChatRequest(BaseModel):
    model: str = Field(min_length=1, max_length=200)
    messages: list[Message] = Field(min_length=1, max_length=80)
    temperature: float | None = Field(default=None, ge=0, le=2)


class HealthResponse(BaseModel):
    status: Literal["ok", "degraded"]
    ollama: bool
    models: list[str]
