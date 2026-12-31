from dataclasses import dataclass
from typing import Any

import httpx

from .config import Settings


class OutfitPreviewError(Exception):
    def __init__(self, status_code: int, detail: str):
        super().__init__(detail)
        self.status_code = status_code
        self.detail = detail


@dataclass(frozen=True)
class OutfitPreview:
    image_url: str
    provider: str


class OutfitPreviewService:
    def __init__(self, client: httpx.AsyncClient, settings: Settings):
        self._client = client
        self._settings = settings

    async def generate(
        self,
        *,
        profile_photo: str | None,
        items: list[dict[str, Any]],
        occasion: str,
    ) -> OutfitPreview:
        prompt = (
            "Create a polished fashion editorial preview showing one person wearing "
            f"this complete outfit for a {occasion} occasion. Garments: "
            + ", ".join(
                f"{item.get('brand', '')} {item.get('name', '')} ({item.get('category', '')})"
                for item in items
            )
            + ". Keep the person recognizable, preserve garment details, and show a full-body, realistic composition."
        )
        providers = [
            ("Gemini", self._settings.gemini_api_url, self._settings.gemini_api_key),
            ("Nano Banana", self._settings.nano_banana_api_url, self._settings.nano_banana_api_key),
        ]
        failures = []
        for provider, api_url, api_key in providers:
            if not api_url or not api_key:
                continue
            try:
                payload = self._gemini_payload(prompt, profile_photo, items)
                headers = {"Content-Type": "application/json"}
                if provider == "Gemini":
                    headers["x-goog-api-key"] = api_key
                else:
                    headers["Authorization"] = f"Bearer {api_key}"
                response = await self._client.post(api_url, headers=headers, json=payload)
                if response.status_code >= 400:
                    failures.append(f"{provider}: {response.text[:300]}")
                    continue
                image_url = self._extract_image(response)
                if image_url:
                    return OutfitPreview(image_url=image_url, provider=provider)
                failures.append(f"{provider}: no preview image returned")
            except httpx.HTTPError as exc:
                failures.append(f"{provider}: {exc}")
        if failures:
            raise OutfitPreviewError(502, "Outfit preview generation failed. " + " ".join(failures))
        raise OutfitPreviewError(503, "No outfit preview provider is configured.")

    async def generate_hairstyle(
        self,
        *,
        profile_photo: str | None,
        hairstyle: str,
        occasion: str,
    ) -> OutfitPreview:
        prompt = (
            "Create a realistic portrait preview of the same person wearing a "
            f"{hairstyle} hairstyle for a {occasion} occasion. Preserve the "
            "person's facial features, skin tone, and identity, and show only "
            "a clean, coordinated hairstyle change."
        )
        providers = [
            ("Gemini", self._settings.gemini_api_url, self._settings.gemini_api_key),
            ("Nano Banana", self._settings.nano_banana_api_url, self._settings.nano_banana_api_key),
        ]
        failures = []
        for provider, api_url, api_key in providers:
            if not api_url or not api_key:
                continue
            try:
                payload = self._gemini_payload(prompt, profile_photo, [])
                headers = {"Content-Type": "application/json"}
                headers["x-goog-api-key" if provider == "Gemini" else "Authorization"] = (
                    api_key if provider == "Gemini" else f"Bearer {api_key}"
                )
                response = await self._client.post(api_url, headers=headers, json=payload)
                if response.status_code >= 400:
                    failures.append(f"{provider}: {response.text[:300]}")
                    continue
                image_url = self._extract_image(response)
                if image_url:
                    return OutfitPreview(image_url=image_url, provider=provider)
                failures.append(f"{provider}: no hairstyle preview returned")
            except httpx.HTTPError as exc:
                failures.append(f"{provider}: {exc}")
        if failures:
            raise OutfitPreviewError(502, "Hairstyle preview generation failed. " + " ".join(failures))
        raise OutfitPreviewError(503, "No hairstyle preview provider is configured.")

    @staticmethod
    def _gemini_payload(
        prompt: str,
        profile_photo: str | None,
        items: list[dict[str, Any]],
    ) -> dict[str, Any]:
        parts: list[dict[str, Any]] = [{"text": prompt}]
        for photo in [profile_photo, *(item.get("photo") for item in items)]:
            if isinstance(photo, str) and photo.startswith("data:image/"):
                header, encoded = photo.split(",", 1)
                parts.append({
                    "inlineData": {
                        "mimeType": header.split(";")[0].replace("data:", ""),
                        "data": encoded,
                    }
                })
        return {
            "contents": [{"parts": parts}],
            "generationConfig": {"responseModalities": ["TEXT", "IMAGE"]},
        }

    @staticmethod
    def _extract_image(response: httpx.Response) -> str | None:
        payload = response.json()
        candidates = payload.get("candidates") or []
        for candidate in candidates:
            for part in candidate.get("content", {}).get("parts", []):
                inline = part.get("inlineData") or part.get("inline_data")
                if inline and inline.get("data"):
                    mime = inline.get("mimeType") or inline.get("mime_type") or "image/png"
                    return f"data:{mime};base64,{inline['data']}"
        for key in ("image_url", "imageUrl", "url"):
            if isinstance(payload.get(key), str):
                return payload[key]
        return None
