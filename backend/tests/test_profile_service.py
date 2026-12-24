import asyncio
import json

import httpx

from app.auth_service import SupabaseAuthService
from app.config import Settings
from app.profile_service import ProfileService


def settings() -> Settings:
    return Settings(
        supabase_url="https://example.supabase.co",
        supabase_anon_key="anon-key",
        supabase_service_role_key="service-key",
        state_secret="test-secret",
        cors_origins=("http://localhost:5173",),
    )


def auth_service(client: httpx.AsyncClient) -> SupabaseAuthService:
    return SupabaseAuthService(client, settings())


def test_create_profile_is_scoped_to_authenticated_user() -> None:
    requests = []

    def handler(request: httpx.Request) -> httpx.Response:
        requests.append(request)
        if request.url.path == "/auth/v1/user":
            return httpx.Response(
                200,
                json={"id": "user-id", "email": "user@example.com"},
            )
        return httpx.Response(
            201,
            json=[
                {
                    "id": "profile-id",
                    "name": "Jordan",
                    "height": "170 cm",
                    "measurements": {"waist": "32"},
                }
            ],
        )

    async def run() -> None:
        async with httpx.AsyncClient(
            base_url=settings().supabase_url,
            transport=httpx.MockTransport(handler),
        ) as client:
            service = ProfileService(client, settings(), auth_service(client))
            await service.create_profile(
                "access",
                name="Jordan",
                height="170 cm",
                measurements={"waist": "32"},
            )

    asyncio.run(run())
    create_request = requests[1]
    assert create_request.url.path == "/rest/v1/person_profiles"
    assert json.loads(create_request.content)["user_id"] == "user-id"


def test_list_profiles_includes_active_profile_and_signed_photo() -> None:
    requests = []

    def handler(request: httpx.Request) -> httpx.Response:
        requests.append(request)
        if request.url.path == "/auth/v1/user":
            return httpx.Response(
                200,
                json={"id": "user-id", "email": "user@example.com"},
            )
        if request.url.path == "/rest/v1/person_profiles":
            return httpx.Response(
                200,
                json=[
                    {
                        "id": "profile-id",
                        "name": "Jordan",
                        "height": "170 cm",
                        "measurements": {},
                    }
                ],
            )
        if request.url.path == "/rest/v1/users":
            return httpx.Response(
                200,
                json=[{"active_profile_id": "profile-id"}],
            )
        if request.url.path == "/rest/v1/profile_photos":
            return httpx.Response(
                200,
                json=[
                    {
                        "id": "photo-id",
                        "profile_id": "profile-id",
                        "photo_url": "user-id/profile-id/photo.jpg",
                        "type": "profile_picture",
                    }
                ],
            )
        return httpx.Response(
            200,
            json={"signedURL": "/object/sign/profile-pictures/photo.jpg?token=abc"},
        )

    async def run():
        async with httpx.AsyncClient(
            base_url=settings().supabase_url,
            transport=httpx.MockTransport(handler),
        ) as client:
            service = ProfileService(client, settings(), auth_service(client))
            return await service.list_profiles("access")

    result = asyncio.run(run())
    assert result.active_profile_id == "profile-id"
    assert result.profiles[0].photo_url.endswith("?token=abc")
    assert "user_id=eq.user-id" in str(requests[1].url)


def test_upload_profile_picture_creates_private_storage_row() -> None:
    requests = []

    def handler(request: httpx.Request) -> httpx.Response:
        requests.append(request)
        if request.url.path == "/auth/v1/user":
            return httpx.Response(
                200,
                json={"id": "user-id", "email": "user@example.com"},
            )
        if request.url.path == "/rest/v1/person_profiles":
            return httpx.Response(
                200,
                json=[
                    {
                        "id": "profile-id",
                        "name": "Jordan",
                        "height": None,
                        "measurements": {},
                    }
                ],
            )
        if request.url.path.startswith("/storage/v1/object/profile-pictures/"):
            return httpx.Response(200, json={"Key": "profile-pictures/photo.jpg"})
        if request.url.path == "/rest/v1/profile_photos" and request.method == "GET":
            return httpx.Response(200, json=[])
        if request.url.path == "/rest/v1/profile_photos" and request.method == "POST":
            return httpx.Response(
                201,
                json=[
                    {
                        "id": "photo-id",
                        "profile_id": "profile-id",
                        "photo_url": "user-id/profile-id/photo.jpg",
                        "type": "profile_picture",
                    }
                ],
            )
        return httpx.Response(
            200,
            json={"signedURL": "/object/sign/profile-pictures/photo.jpg?token=abc"},
        )

    async def run():
        async with httpx.AsyncClient(
            base_url=settings().supabase_url,
            transport=httpx.MockTransport(handler),
        ) as client:
            service = ProfileService(client, settings(), auth_service(client))
            return await service.upload_profile_picture(
                "access",
                "profile-id",
                content=b"image",
                content_type="image/jpeg",
                extension="jpg",
            )

    result = asyncio.run(run())
    assert result.profile_id == "profile-id"
    assert result.photo_url.endswith("?token=abc")
    upload_request = next(
        request
        for request in requests
        if request.url.path.startswith("/storage/v1/object/profile-pictures/")
    )
    assert upload_request.headers["authorization"] == "Bearer service-key"
