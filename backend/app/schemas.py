from typing import Any, Optional

from pydantic import BaseModel, EmailStr, Field, model_validator


class EmailPasswordRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)


class PasswordRecoveryRequest(BaseModel):
    email: EmailStr


class PasswordResetRequest(BaseModel):
    new_password: str = Field(min_length=8, max_length=72)


class AccountUpdateRequest(BaseModel):
    email: Optional[EmailStr] = None
    password: Optional[str] = Field(default=None, min_length=8, max_length=72)

    @model_validator(mode="after")
    def require_update(self) -> "AccountUpdateRequest":
        if self.email is None and self.password is None:
            raise ValueError("Provide an email or password to update.")
        return self


class OAuthCallbackRequest(BaseModel):
    code: str = Field(min_length=1)
    state: str = Field(min_length=1)


class AuthUserResponse(BaseModel):
    id: str
    email: Optional[EmailStr] = None
    created_at: Optional[str] = None


class AuthSessionResponse(BaseModel):
    access_token: str
    refresh_token: str
    expires_in: int
    token_type: str
    user: AuthUserResponse


class OAuthStartResponse(BaseModel):
    authorization_url: str


class MessageResponse(BaseModel):
    message: str


class ProfileCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    height: Optional[str] = Field(default=None, max_length=100)
    measurements: dict[str, Any] = Field(default_factory=dict)


class ProfileUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    height: Optional[str] = Field(default=None, max_length=100)
    measurements: Optional[dict[str, Any]] = None

    @model_validator(mode="after")
    def require_update(self) -> "ProfileUpdateRequest":
        if not self.model_fields_set:
            raise ValueError("Provide a profile field to update.")
        return self


class ProfileResponse(BaseModel):
    id: str
    name: str
    height: Optional[str] = None
    measurements: dict[str, Any] = Field(default_factory=dict)
    photo_url: Optional[str] = None


class ProfileListResponse(BaseModel):
    active_profile_id: Optional[str] = None
    profiles: list[ProfileResponse]


class ProfilePhotoResponse(BaseModel):
    id: str
    profile_id: str
    photo_url: str
    type: str


class ActiveProfileResponse(BaseModel):
    active_profile_id: str


class OutfitPreviewItem(BaseModel):
    name: str = Field(min_length=1)
    brand: str = Field(default="")
    category: str = Field(default="")
    photo: str | None = None


class OutfitPreviewRequest(BaseModel):
    profile_photo: str | None = None
    items: list[OutfitPreviewItem] = Field(min_length=1)
    occasion: str = Field(default="Everyday")


class OutfitPreviewResponse(BaseModel):
    image_url: str
    provider: str


class HairstylePreviewRequest(BaseModel):
    profile_photo: str | None = None
    hairstyle: str = Field(min_length=1)
    occasion: str = Field(default="Everyday")


class HairstylePreviewResponse(BaseModel):
    image_url: str
    provider: str
