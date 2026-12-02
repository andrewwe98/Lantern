"""PyInstaller entry point for the bundled macOS local engine."""

import os

import uvicorn
from app.main import app


if __name__ == "__main__":
    uvicorn.run(
        app,
        host=os.getenv("LANTERN_HOST", "127.0.0.1"),
        port=int(os.getenv("LANTERN_PORT", "8765")),
        log_level="warning",
    )
