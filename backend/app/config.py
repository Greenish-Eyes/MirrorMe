from dataclasses import dataclass
import os

from dotenv import load_dotenv


load_dotenv()


@dataclass(frozen=True)
class Settings:
    supabase_url: str
    supabase_anon_key: str
    supabase_service_role_key: str
    state_secret: str
    cors_origins: tuple[str, ...]
    gemini_api_url: str | None = None
    gemini_api_key: str | None = None
    nano_banana_api_url: str | None = None
    nano_banana_api_key: str | None = None

    @classmethod
    def from_env(cls) -> "Settings":
        required = (
            "SUPABASE_URL",
            "SUPABASE_ANON_KEY",
            "SUPABASE_SERVICE_ROLE_KEY",
            "MIRROR_ME_STATE_SECRET",
        )
        missing = [name for name in required if not os.getenv(name)]
        if missing:
            raise RuntimeError(
                "Missing required environment variables: " + ", ".join(missing)
            )

        return cls(
            supabase_url=os.environ["SUPABASE_URL"].rstrip("/"),
            supabase_anon_key=os.environ["SUPABASE_ANON_KEY"],
            supabase_service_role_key=os.environ["SUPABASE_SERVICE_ROLE_KEY"],
            state_secret=os.environ["MIRROR_ME_STATE_SECRET"],
            cors_origins=tuple(
                origin.strip()
                for origin in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")
                if origin.strip()
            ),
            gemini_api_url=os.getenv("GEMINI_API_URL")
            or "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent",
            gemini_api_key=os.getenv("GEMINI_API_KEY"),
            nano_banana_api_url=os.getenv("NANO_BANANA_API_URL"),
            nano_banana_api_key=os.getenv("NANO_BANANA_API_KEY"),
        )
