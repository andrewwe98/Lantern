import json
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse

from .config import get_settings
from .ollama import OllamaUnavailable, list_models, stream_chat
from .schemas import ChatRequest, HealthResponse

settings = get_settings()


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    yield


app = FastAPI(
    title="Lantern Local Engine",
    version="0.1.0",
    docs_url=None,
    redoc_url=None,
    lifespan=lifespan,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


@app.get("/v1/health", response_model=HealthResponse)
async def health() -> HealthResponse:
    try:
        models = await list_models(settings)
        return HealthResponse(status="ok", ollama=True, models=models)
    except OllamaUnavailable:
        return HealthResponse(status="degraded", ollama=False, models=[])


@app.post("/v1/chat/stream")
async def chat_stream(request: ChatRequest) -> StreamingResponse:
    async def events() -> AsyncIterator[bytes]:
        async for event in stream_chat(request, settings):
            yield f"{json.dumps(event)}\n".encode("utf-8")

    return StreamingResponse(
        events(),
        media_type="application/x-ndjson",
        headers={"Cache-Control": "no-store", "X-Accel-Buffering": "no"},
    )


@app.get("/")
async def root() -> JSONResponse:
    return JSONResponse({"name": "Lantern Local Engine", "privacy": "local only"})
