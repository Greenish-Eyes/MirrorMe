import asyncio
import json

import httpx

from app.auth_service import SupabaseAuthService
from app.config import Settings


def settings() -> Settings:
    return Settings(
        supabase_url="https://example.supabase.co",
        supabase_anon_key="anon-key",
        supabase_service_role_key="service-key",
        state_secret="test-secret",
        cors_origins=("http://localhost:5173",),
    )


def test_register_and_login_requests() -> None:
    requests = []

    def handler(request: httpx.Request) -> httpx.Response:
        requests.append(request)
        return httpx.Response(
            200,
            json={
                "access_token": "access",
                "refresh_token": "refresh",
                "expires_in": 3600,
                "token_type": "bearer",
                "user": {
                    "id": "user-id",
                    "email": "user@example.com",
                    "created_at": "2026-01-01",
                },
            },
        )

    async def run() -> None:
        async with httpx.AsyncClient(
            base_url=settings().supabase_url,
            transport=httpx.MockTransport(handler),
        ) as client:
            service = SupabaseAuthService(client, settings())
            await service.register("user@example.com", "password123")
            await service.login("user@example.com", "password123")

    asyncio.run(run())
    assert requests[0].url.path == "/auth/v1/signup"
    assert requests[1].url.path == "/auth/v1/token"
    assert json.loads(requests[0].content)["email"] == "user@example.com"


def test_delete_account_uses_admin_api() -> None:
    requests = []

    def handler(request: httpx.Request) -> httpx.Response:
        requests.append(request)
        if request.method == "GET":
            return httpx.Response(
                200,
                json={"id": "user-id", "email": "user@example.com"},
            )
        return httpx.Response(204, json={})

    async def run() -> None:
        async with httpx.AsyncClient(
            base_url=settings().supabase_url,
            transport=httpx.MockTransport(handler),
        ) as client:
            await SupabaseAuthService(client, settings()).delete_account("access")

    asyncio.run(run())
    assert requests[1].url.path == "/auth/v1/admin/users/user-id"
    assert requests[1].headers["authorization"] == "Bearer service-key"


def test_google_pkce_state_round_trip() -> None:
    async def run() -> tuple[str, str, SupabaseAuthService]:
        async with httpx.AsyncClient(base_url=settings().supabase_url) as client:
            service = SupabaseAuthService(client, settings())
            url, state = service.google_authorization_url(
                "https://example.com/api/auth/google/callback"
            )
            return url, state, service

    url, state, service = asyncio.run(run())
    assert "code_challenge_method=S256" in url
    assert service._decode_state(state)
