from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime configuration.

    The defaults deliberately keep the engine private to the current Mac. Set
    LANTERN_HOST=0.0.0.0 only when an iPhone needs to reach the Mac over a
    trusted local network.
    """

    model_config = SettingsConfigDict(env_file=".env", env_prefix="LANTERN_", extra="ignore")

    host: str = "127.0.0.1"
    port: int = 8765
    ollama_url: str = "http://127.0.0.1:11434"
    request_timeout_seconds: float = 300.0
    allowed_origins: str = "http://localhost,http://127.0.0.1"

    @property
    def cors_origins(self) -> list[str]:
        return [origin.strip() for origin in self.allowed_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
