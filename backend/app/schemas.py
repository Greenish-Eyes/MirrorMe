from typing import Optional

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
