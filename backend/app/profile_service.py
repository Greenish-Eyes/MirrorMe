from dataclasses import dataclass
from typing import Any
from urllib.parse import quote
from uuid import uuid4

import httpx

from .auth_service import AuthServiceError, SupabaseAuthService
from .config import Settings


class ProfileServiceError(Exception):
    def __init__(self, status_code: int, detail: str):
        super().__init__(detail)
        self.status_code = status_code
        self.detail = detail


@dataclass(frozen=True)
class PersonProfile:
    id: str
    name: str
    height: str | None
    measurements: dict[str, Any]
    photo_url: str | None = None


@dataclass(frozen=True)
class ProfilePhoto:
    id: str
    profile_id: str
    photo_url: str
    type: str


@dataclass(frozen=True)
class ProfileList:
    active_profile_id: str | None
    profiles: list[PersonProfile]


class ProfileService:
    PROFILE_PICTURE_BUCKET = "profile-pictures"
    PROFILE_PICTURE_TYPE = "profile_picture"

    def __init__(
        self,
        client: httpx.AsyncClient,
        settings: Settings,
        auth_service: SupabaseAuthService,
    ):
        self._client = client
        self._settings = settings
        self._auth_service = auth_service

    def _auth_headers(self, access_token: str) -> dict[str, str]:
        return {
            "apikey": self._settings.supabase_anon_key,
            "Authorization": f"Bearer {access_token}",
            "Content-Type": "application/json",
        }

    def _admin_headers(self) -> dict[str, str]:
        key = self._settings.supabase_service_role_key
        return {
            "apikey": key,
            "Authorization": f"Bearer {key}",
            "Content-Type": "application/json",
        }

    async def _request(
        self,
        method: str,
        path: str,
        *,
        headers: dict[str, str],
        json_body: Any = None,
        params: dict[str, str] | None = None,
        content: bytes | None = None,
    ) -> Any:
        try:
            response = await self._client.request(
                method,
                path,
                headers=headers,
                json=json_body,
                params=params,
                content=content,
            )
        except httpx.HTTPError as exc:
            raise ProfileServiceError(502, "Data provider is unavailable.") from exc

        if response.status_code == 204:
            return {}

        try:
            payload = response.json()
        except ValueError as exc:
            raise ProfileServiceError(
                502,
                "Data provider returned invalid data.",
            ) from exc

        if response.status_code >= 400:
            detail = (
                payload.get("message")
                or payload.get("error_description")
                or payload.get("error")
                or "Profile request failed."
            )
            status_code = (
                401
                if response.status_code in (401, 403)
                else 404
                if response.status_code == 404
                else 409
                if response.status_code == 409
                else 400
            )
            raise ProfileServiceError(status_code, str(detail))

        return payload

    async def _get_user(self, access_token: str):
        try:
            return await self._auth_service.get_user(access_token)
        except AuthServiceError as exc:
            raise ProfileServiceError(exc.status_code, exc.detail) from exc

    async def _get_profile(
        self,
        access_token: str,
        user_id: str,
        profile_id: str,
    ) -> dict[str, Any]:
        payload = await self._request(
            "GET",
            "/rest/v1/person_profiles",
            headers=self._auth_headers(access_token),
            params={
                "select": "id,name,height,measurements",
                "id": f"eq.{profile_id}",
                "user_id": f"eq.{user_id}",
            },
        )
        if not isinstance(payload, list) or not payload:
            raise ProfileServiceError(404, "Profile not found.")
        return payload[0]

    @staticmethod
    def _parse_profile(payload: dict[str, Any]) -> PersonProfile:
        return PersonProfile(
            id=str(payload["id"]),
            name=str(payload["name"]),
            height=payload.get("height"),
            measurements=payload.get("measurements") or {},
        )

    async def create_profile(
        self,
        access_token: str,
        *,
        name: str,
        height: str | None,
        measurements: dict[str, Any],
    ) -> PersonProfile:
        user = await self._get_user(access_token)
        payload = await self._request(
            "POST",
            "/rest/v1/person_profiles",
            headers={
                **self._auth_headers(access_token),
                "Prefer": "return=representation",
            },
            json_body={
                "user_id": user.id,
                "name": name,
                "height": height,
                "measurements": measurements,
            },
        )
        if not isinstance(payload, list) or not payload:
            raise ProfileServiceError(502, "Profile creation returned no data.")
        return self._parse_profile(payload[0])

    async def list_profiles(self, access_token: str) -> ProfileList:
        user = await self._get_user(access_token)
        headers = self._auth_headers(access_token)

        profiles_payload = await self._request(
            "GET",
            "/rest/v1/person_profiles",
            headers=headers,
            params={
                "select": "id,name,height,measurements",
                "user_id": f"eq.{user.id}",
                "order": "name.asc",
            },
        )
        account_payload = await self._request(
            "GET",
            "/rest/v1/users",
            headers=headers,
            params={
                "select": "active_profile_id",
                "id": f"eq.{user.id}",
            },
        )
        if not isinstance(profiles_payload, list) or not isinstance(account_payload, list):
            raise ProfileServiceError(502, "Profile data returned in an invalid format.")

        active_profile_id = (
            account_payload[0].get("active_profile_id") if account_payload else None
        )
        profiles = [self._parse_profile(item) for item in profiles_payload]
        if not profiles:
            return ProfileList(active_profile_id=active_profile_id, profiles=[])

        photo_payload = await self._request(
            "GET",
            "/rest/v1/profile_photos",
            headers=headers,
            params={
                "select": "id,profile_id,photo_url,type",
                "profile_id": f"in.({','.join(profile.id for profile in profiles)})",
                "type": f"eq.{self.PROFILE_PICTURE_TYPE}",
            },
        )
        if not isinstance(photo_payload, list):
            raise ProfileServiceError(502, "Profile photos returned in an invalid format.")

        photo_urls = {}
        for photo in photo_payload:
            profile_id = str(photo["profile_id"])
            if profile_id not in photo_urls:
                photo_urls[profile_id] = await self._sign_profile_photo(
                    str(photo["photo_url"])
                )

        return ProfileList(
            active_profile_id=active_profile_id,
            profiles=[
                PersonProfile(
                    id=profile.id,
                    name=profile.name,
                    height=profile.height,
                    measurements=profile.measurements,
                    photo_url=photo_urls.get(profile.id),
                )
                for profile in profiles
            ],
        )

    async def update_profile(
        self,
        access_token: str,
        profile_id: str,
        updates: dict[str, Any],
    ) -> PersonProfile:
        user = await self._get_user(access_token)
        await self._get_profile(access_token, user.id, profile_id)
        payload = await self._request(
            "PATCH",
            "/rest/v1/person_profiles",
            headers={
                **self._auth_headers(access_token),
                "Prefer": "return=representation",
            },
            params={
                "id": f"eq.{profile_id}",
                "user_id": f"eq.{user.id}",
            },
            json_body=updates,
        )
        if not isinstance(payload, list) or not payload:
            raise ProfileServiceError(404, "Profile not found.")
        return self._parse_profile(payload[0])

    async def set_active_profile(
        self,
        access_token: str,
        profile_id: str,
    ) -> str:
        user = await self._get_user(access_token)
        await self._get_profile(access_token, user.id, profile_id)
        payload = await self._request(
            "PATCH",
            "/rest/v1/users",
            headers={
                **self._auth_headers(access_token),
                "Prefer": "return=representation",
            },
            params={"id": f"eq.{user.id}"},
            json_body={"active_profile_id": profile_id},
        )
        if not isinstance(payload, list) or not payload:
            raise ProfileServiceError(404, "Account not found.")
        return str(payload[0]["active_profile_id"])

    async def delete_profile(self, access_token: str, profile_id: str) -> None:
        user = await self._get_user(access_token)
        await self._get_profile(access_token, user.id, profile_id)
        photos = await self._request(
            "GET",
            "/rest/v1/profile_photos",
            headers=self._auth_headers(access_token),
            params={
                "select": "photo_url",
                "profile_id": f"eq.{profile_id}",
            },
        )
        if not isinstance(photos, list):
            raise ProfileServiceError(502, "Profile photos returned in an invalid format.")

        paths = [str(photo["photo_url"]) for photo in photos]
        if paths:
            await self._delete_storage_objects(paths)

        await self._request(
            "DELETE",
            "/rest/v1/person_profiles",
            headers=self._auth_headers(access_token),
            params={
                "id": f"eq.{profile_id}",
                "user_id": f"eq.{user.id}",
            },
        )

    async def prepare_account_storage_cleanup(
        self,
        access_token: str,
    ) -> list[str]:
        user = await self._get_user(access_token)
        profiles = await self._request(
            "GET",
            "/rest/v1/person_profiles",
            headers=self._auth_headers(access_token),
            params={
                "select": "id",
                "user_id": f"eq.{user.id}",
            },
        )
        if not isinstance(profiles, list):
            raise ProfileServiceError(502, "Profiles returned in an invalid format.")
        if not profiles:
            return []

        photos = await self._request(
            "GET",
            "/rest/v1/profile_photos",
            headers=self._auth_headers(access_token),
            params={
                "select": "photo_url",
                "profile_id": f"in.({','.join(str(item['id']) for item in profiles)})",
            },
        )
        if not isinstance(photos, list):
            raise ProfileServiceError(502, "Profile photos returned in an invalid format.")
        return [str(photo["photo_url"]) for photo in photos]

    async def delete_storage_paths(self, paths: list[str]) -> None:
        if paths:
            await self._delete_storage_objects(paths)

    async def upload_profile_picture(
        self,
        access_token: str,
        profile_id: str,
        *,
        content: bytes,
        content_type: str,
        extension: str,
    ) -> ProfilePhoto:
        user = await self._get_user(access_token)
        await self._get_profile(access_token, user.id, profile_id)
        object_path = (
            f"{user.id}/{profile_id}/{uuid4().hex}.{extension}"
        )

        await self._request(
            "POST",
            f"/storage/v1/object/{self.PROFILE_PICTURE_BUCKET}/{quote(object_path, safe='/')}",
            headers={
                **self._admin_headers(),
                "Content-Type": content_type,
                "x-upsert": "false",
            },
            content=content,
        )

        existing = await self._request(
            "GET",
            "/rest/v1/profile_photos",
            headers=self._admin_headers(),
            params={
                "select": "id,photo_url",
                "profile_id": f"eq.{profile_id}",
                "type": f"eq.{self.PROFILE_PICTURE_TYPE}",
            },
        )
        if not isinstance(existing, list):
            raise ProfileServiceError(502, "Existing profile photos returned in an invalid format.")

        inserted = await self._request(
            "POST",
            "/rest/v1/profile_photos",
            headers={
                **self._admin_headers(),
                "Prefer": "return=representation",
            },
            json_body={
                "profile_id": profile_id,
                "photo_url": object_path,
                "type": self.PROFILE_PICTURE_TYPE,
            },
        )
        if not isinstance(inserted, list) or not inserted:
            raise ProfileServiceError(502, "Profile photo creation returned no data.")

        new_photo = inserted[0]
        old_ids = [str(item["id"]) for item in existing]
        if old_ids:
            await self._request(
                "DELETE",
                "/rest/v1/profile_photos",
                headers=self._admin_headers(),
                params={"id": f"in.({','.join(old_ids)})"},
            )
            await self._delete_storage_objects(
                [str(item["photo_url"]) for item in existing]
            )

        signed_url = await self._sign_profile_photo(object_path)
        return ProfilePhoto(
            id=str(new_photo["id"]),
            profile_id=profile_id,
            photo_url=signed_url,
            type=self.PROFILE_PICTURE_TYPE,
        )

    async def _sign_profile_photo(self, object_path: str) -> str:
        payload = await self._request(
            "POST",
            f"/storage/v1/object/sign/{self.PROFILE_PICTURE_BUCKET}/{quote(object_path, safe='/')}",
            headers=self._admin_headers(),
            json_body={"expiresIn": 3600},
        )
        signed_url = payload.get("signedURL")
        if not isinstance(signed_url, str):
            raise ProfileServiceError(502, "Profile photo signing returned no URL.")
        if signed_url.startswith("http"):
            return signed_url
        return f"{self._settings.supabase_url}{signed_url}"

    async def _delete_storage_objects(self, paths: list[str]) -> None:
        await self._request(
            "DELETE",
            f"/storage/v1/object/{self.PROFILE_PICTURE_BUCKET}",
            headers=self._admin_headers(),
            json_body={"prefixes": paths},
        )
