import base64
import hashlib
import hmac
import json
import secrets
import time
from dataclasses import dataclass
from urllib.parse import quote

import httpx

from .config import Settings


class AuthServiceError(Exception):
    def __init__(self, status_code: int, detail: str):
        super().__init__(detail)
        self.status_code = status_code
        self.detail = detail


@dataclass(frozen=True)
class AuthUser:
    id: str
    email: str | None
    created_at: str | None


@dataclass(frozen=True)
class AuthSession:
    access_token: str
    refresh_token: str
    expires_in: int
    token_type: str
    user: AuthUser


class SupabaseAuthService:
    def __init__(self, client: httpx.AsyncClient, settings: Settings):
        self._client = client
        self._settings = settings

    def _headers(self, access_token: str | None = None) -> dict[str, str]:
        token = access_token or self._settings.supabase_anon_key
        return {
            "apikey": self._settings.supabase_anon_key,
            "Authorization": f"Bearer {token}",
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
        json_body: dict | None = None,
    ) -> dict:
        try:
            response = await self._client.request(
                method,
                path,
                headers=headers,
                json=json_body,
            )
        except httpx.HTTPError as exc:
            raise AuthServiceError(502, "Authentication provider is unavailable.") from exc

        if response.status_code == 204:
            return {}

        try:
            payload = response.json()
        except ValueError as exc:
            raise AuthServiceError(502, "Authentication provider returned invalid data.") from exc

        if response.status_code >= 400:
            detail = (
                payload.get("error_description")
                or payload.get("msg")
                or payload.get("error")
                or "Authentication request failed."
            )
            status_code = (
                401
                if response.status_code in (401, 403)
                else 409
                if response.status_code == 409
                else 400
            )
            raise AuthServiceError(status_code, str(detail))

        if not isinstance(payload, dict):
            raise AuthServiceError(502, "Authentication provider returned invalid data.")
        return payload

    @staticmethod
    def _parse_user(payload: dict) -> AuthUser:
        user = payload.get("user") or payload
        return AuthUser(
            id=str(user["id"]),
            email=user.get("email"),
            created_at=user.get("created_at"),
        )

    def _parse_session(self, payload: dict) -> AuthSession:
        access_token = payload.get("access_token")
        refresh_token = payload.get("refresh_token")
        if not access_token or not refresh_token:
            raise AuthServiceError(
                400,
                "Email confirmation is required before a session can be created.",
            )
        return AuthSession(
            access_token=str(access_token),
            refresh_token=str(refresh_token),
            expires_in=int(payload.get("expires_in", 3600)),
            token_type=str(payload.get("token_type", "bearer")),
            user=self._parse_user(payload),
        )

    async def register(self, email: str, password: str) -> AuthSession | AuthUser:
        payload = await self._request(
            "POST",
            "/auth/v1/signup",
            headers=self._headers(),
            json_body={"email": email, "password": password},
        )
        if payload.get("access_token") and payload.get("refresh_token"):
            return self._parse_session(payload)
        return self._parse_user(payload)

    async def login(self, email: str, password: str) -> AuthSession:
        payload = await self._request(
            "POST",
            "/auth/v1/token?grant_type=password",
            headers=self._headers(),
            json_body={"email": email, "password": password},
        )
        return self._parse_session(payload)

    async def logout(self, access_token: str) -> None:
        await self._request(
            "POST",
            "/auth/v1/logout",
            headers=self._headers(access_token),
        )

    async def recover_password(self, email: str) -> None:
        await self._request(
            "POST",
            "/auth/v1/recover",
            headers=self._headers(),
            json_body={"email": email},
        )

    async def reset_password(self, access_token: str, new_password: str) -> AuthUser:
        payload = await self._request(
            "PUT",
            "/auth/v1/user",
            headers=self._headers(access_token),
            json_body={"password": new_password},
        )
        return self._parse_user(payload)

    async def get_user(self, access_token: str) -> AuthUser:
        payload = await self._request(
            "GET",
            "/auth/v1/user",
            headers=self._headers(access_token),
        )
        return self._parse_user(payload)

    async def update_account(
        self,
        access_token: str,
        *,
        email: str | None = None,
        password: str | None = None,
    ) -> AuthUser:
        updates = {}
        if email is not None:
            updates["email"] = email
        if password is not None:
            updates["password"] = password
        payload = await self._request(
            "PUT",
            "/auth/v1/user",
            headers=self._headers(access_token),
            json_body=updates,
        )
        return self._parse_user(payload)

    async def delete_account(self, access_token: str) -> None:
        user = await self.get_user(access_token)
        await self._request(
            "DELETE",
            f"/auth/v1/admin/users/{quote(user.id, safe='')}",
            headers=self._admin_headers(),
        )

    @staticmethod
    def _base64url(data: bytes) -> str:
        return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")

    def _encode_state(self, verifier: str) -> str:
        payload = json.dumps(
            {"verifier": verifier, "expires": int(time.time()) + 600},
            separators=(",", ":"),
        ).encode("utf-8")
        encoded = self._base64url(payload)
        signature = hmac.new(
            self._settings.state_secret.encode("utf-8"),
            encoded.encode("ascii"),
            hashlib.sha256,
        ).digest()
        return f"{encoded}.{self._base64url(signature)}"

    def _decode_state(self, state: str) -> str:
        try:
            encoded, signature = state.split(".", 1)
            expected = hmac.new(
                self._settings.state_secret.encode("utf-8"),
                encoded.encode("ascii"),
                hashlib.sha256,
            ).digest()
            supplied = base64.urlsafe_b64decode(signature + "=" * (-len(signature) % 4))
            payload = json.loads(
                base64.urlsafe_b64decode(encoded + "=" * (-len(encoded) % 4))
            )
        except (ValueError, json.JSONDecodeError, TypeError) as exc:
            raise AuthServiceError(400, "Invalid OAuth state.") from exc

        if not hmac.compare_digest(expected, supplied):
            raise AuthServiceError(400, "Invalid OAuth state.")
        if payload.get("expires", 0) < time.time():
            raise AuthServiceError(400, "OAuth state has expired.")
        verifier = payload.get("verifier")
        if not isinstance(verifier, str):
            raise AuthServiceError(400, "Invalid OAuth state.")
        return verifier

    def google_authorization_url(self, callback_url: str) -> tuple[str, str]:
        verifier = secrets.token_urlsafe(64)
        challenge = self._base64url(hashlib.sha256(verifier.encode("ascii")).digest())
        state = self._encode_state(verifier)
        url = (
            f"{self._settings.supabase_url}/auth/v1/authorize"
            f"?provider=google"
            f"&redirect_to={quote(callback_url, safe='')}"
            f"&code_challenge={challenge}"
            f"&code_challenge_method=S256"
            f"&state={quote(state, safe='')}"
        )
        return url, state

    async def google_callback(self, code: str, state: str) -> AuthSession:
        verifier = self._decode_state(state)
        payload = await self._request(
            "POST",
            "/auth/v1/token?grant_type=pkce",
            headers=self._headers(),
            json_body={"auth_code": code, "code_verifier": verifier},
        )
        return self._parse_session(payload)
