from contextlib import asynccontextmanager
from uuid import UUID

import httpx
from fastapi import Depends, FastAPI, File, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from .auth_service import AuthServiceError, AuthSession, SupabaseAuthService
from .config import Settings
from .outfit_preview_service import OutfitPreviewError, OutfitPreviewService
from .profile_service import ProfileService, ProfileServiceError
from .schemas import (
    AccountUpdateRequest,
    ActiveProfileResponse,
    AuthSessionResponse,
    AuthUserResponse,
    EmailPasswordRequest,
    HairstylePreviewRequest,
    HairstylePreviewResponse,
    MessageResponse,
    OAuthCallbackRequest,
    OutfitPreviewRequest,
    OutfitPreviewResponse,
    OAuthStartResponse,
    PasswordRecoveryRequest,
    PasswordResetRequest,
    ProfileCreateRequest,
    ProfileListResponse,
    ProfilePhotoResponse,
    ProfileResponse,
    ProfileUpdateRequest,
)


def create_app(settings: Settings | None = None) -> FastAPI:
    @asynccontextmanager
    async def lifespan(app: FastAPI):
        resolved_settings = settings or Settings.from_env()
        client = httpx.AsyncClient(
            base_url=resolved_settings.supabase_url,
            timeout=10.0,
        )
        app.state.auth_service = SupabaseAuthService(client, resolved_settings)
        app.state.profile_service = ProfileService(
            client,
            resolved_settings,
            app.state.auth_service,
        )
        app.state.outfit_preview_service = OutfitPreviewService(
            client,
            resolved_settings,
        )
        yield
        await client.aclose()

    app = FastAPI(
        title="MirrorMe Account API",
        version="1.0.0",
        lifespan=lifespan,
    )

    startup_settings = settings or Settings.from_env()
    app.add_middleware(
        CORSMiddleware,
        allow_origins=list(startup_settings.cors_origins),
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    bearer = HTTPBearer(auto_error=True)

    def get_auth_service(request: Request) -> SupabaseAuthService:
        return request.app.state.auth_service

    def get_profile_service(request: Request) -> ProfileService:
        return request.app.state.profile_service

    def get_outfit_preview_service(request: Request) -> OutfitPreviewService:
        return request.app.state.outfit_preview_service

    def auth_error(exc: AuthServiceError) -> HTTPException:
        return HTTPException(status_code=exc.status_code, detail=exc.detail)

    def session_response(session) -> AuthSessionResponse:
        return AuthSessionResponse(
            access_token=session.access_token,
            refresh_token=session.refresh_token,
            expires_in=session.expires_in,
            token_type=session.token_type,
            user=AuthUserResponse(
                id=session.user.id,
                email=session.user.email,
                created_at=session.user.created_at,
            ),
        )

    def user_response(user) -> AuthUserResponse:
        return AuthUserResponse(
            id=user.id,
            email=user.email,
            created_at=user.created_at,
        )

    def profile_response(profile) -> ProfileResponse:
        return ProfileResponse(
            id=profile.id,
            name=profile.name,
            height=profile.height,
            measurements=profile.measurements,
            photo_url=profile.photo_url,
        )

    def profile_list_response(profile_list) -> ProfileListResponse:
        return ProfileListResponse(
            active_profile_id=profile_list.active_profile_id,
            profiles=[profile_response(profile) for profile in profile_list.profiles],
        )

    def profile_error(exc: ProfileServiceError) -> HTTPException:
        return HTTPException(status_code=exc.status_code, detail=exc.detail)

    def outfit_preview_error(exc: OutfitPreviewError) -> HTTPException:
        return HTTPException(status_code=exc.status_code, detail=exc.detail)

    @app.post("/api/outfit-preview", response_model=OutfitPreviewResponse)
    async def generate_outfit_preview(
        body: OutfitPreviewRequest,
        previews: OutfitPreviewService = Depends(get_outfit_preview_service),
    ):
        try:
            preview = await previews.generate(
                profile_photo=body.profile_photo,
                items=[item.model_dump() for item in body.items],
                occasion=body.occasion,
            )
        except OutfitPreviewError as exc:
            raise outfit_preview_error(exc) from exc
        return OutfitPreviewResponse(
            image_url=preview.image_url,
            provider=preview.provider,
        )

    @app.post("/api/hairstyle-preview", response_model=HairstylePreviewResponse)
    async def generate_hairstyle_preview(
        body: HairstylePreviewRequest,
        previews: OutfitPreviewService = Depends(get_outfit_preview_service),
    ):
        try:
            preview = await previews.generate_hairstyle(
                profile_photo=body.profile_photo,
                hairstyle=body.hairstyle,
                occasion=body.occasion,
            )
        except OutfitPreviewError as exc:
            raise outfit_preview_error(exc) from exc
        return HairstylePreviewResponse(
            image_url=preview.image_url,
            provider=preview.provider,
        )

    @app.post(
        "/api/auth/register",
        response_model=AuthSessionResponse | MessageResponse,
    )
    async def register(
        body: EmailPasswordRequest,
        auth: SupabaseAuthService = Depends(get_auth_service),
    ):
        try:
            session = await auth.register(body.email, body.password)
        except AuthServiceError as exc:
            raise auth_error(exc) from exc
        if isinstance(session, AuthSession):
            return session_response(session)
        return MessageResponse(
            message="Account created. Check your email to confirm your account."
        )

    @app.post("/api/auth/login", response_model=AuthSessionResponse)
    async def login(
        body: EmailPasswordRequest,
        auth: SupabaseAuthService = Depends(get_auth_service),
    ):
        try:
            session = await auth.login(body.email, body.password)
        except AuthServiceError as exc:
            raise auth_error(exc) from exc
        return session_response(session)

    @app.post("/api/auth/logout", response_model=MessageResponse)
    async def logout(
        credentials: HTTPAuthorizationCredentials = Depends(bearer),
        auth: SupabaseAuthService = Depends(get_auth_service),
    ):
        try:
            await auth.logout(credentials.credentials)
        except AuthServiceError as exc:
            raise auth_error(exc) from exc
        return MessageResponse(message="Logged out.")

    @app.post("/api/auth/password-recovery", response_model=MessageResponse)
    async def password_recovery(
        body: PasswordRecoveryRequest,
        auth: SupabaseAuthService = Depends(get_auth_service),
    ):
        try:
            await auth.recover_password(body.email)
        except AuthServiceError as exc:
            raise auth_error(exc) from exc
        return MessageResponse(message="If the email exists, recovery instructions were sent.")

    @app.post("/api/auth/password-reset", response_model=AuthUserResponse)
    async def password_reset(
        body: PasswordResetRequest,
        credentials: HTTPAuthorizationCredentials = Depends(bearer),
        auth: SupabaseAuthService = Depends(get_auth_service),
    ):
        try:
            user = await auth.reset_password(
                credentials.credentials,
                body.new_password,
            )
        except AuthServiceError as exc:
            raise auth_error(exc) from exc
        return user_response(user)

    @app.post("/api/auth/google", response_model=OAuthStartResponse)
    async def google_auth(
        request: Request,
        auth: SupabaseAuthService = Depends(get_auth_service),
    ):
        callback_url = str(request.url_for("google_callback"))
        url, _ = auth.google_authorization_url(callback_url)
        return OAuthStartResponse(authorization_url=url)

    @app.get("/api/auth/google/callback", response_model=AuthSessionResponse)
    async def google_callback(
        query: OAuthCallbackRequest = Depends(),
        auth: SupabaseAuthService = Depends(get_auth_service),
    ):
        try:
            session = await auth.google_callback(query.code, query.state)
        except AuthServiceError as exc:
            raise auth_error(exc) from exc
        return session_response(session)

    @app.get("/api/account/me", response_model=AuthUserResponse)
    async def get_account(
        credentials: HTTPAuthorizationCredentials = Depends(bearer),
        auth: SupabaseAuthService = Depends(get_auth_service),
    ):
        try:
            user = await auth.get_user(credentials.credentials)
        except AuthServiceError as exc:
            raise auth_error(exc) from exc
        return user_response(user)

    @app.patch("/api/account/me", response_model=AuthUserResponse)
    async def update_account(
        body: AccountUpdateRequest,
        credentials: HTTPAuthorizationCredentials = Depends(bearer),
        auth: SupabaseAuthService = Depends(get_auth_service),
    ):
        try:
            user = await auth.update_account(
                credentials.credentials,
                email=body.email,
                password=body.password,
            )
        except AuthServiceError as exc:
            raise auth_error(exc) from exc
        return user_response(user)

    @app.delete("/api/account/me", response_model=MessageResponse)
    async def delete_account(
        credentials: HTTPAuthorizationCredentials = Depends(bearer),
        auth: SupabaseAuthService = Depends(get_auth_service),
        profiles: ProfileService = Depends(get_profile_service),
    ):
        try:
            storage_paths = await profiles.prepare_account_storage_cleanup(
                credentials.credentials
            )
            await auth.delete_account(credentials.credentials)
            await profiles.delete_storage_paths(storage_paths)
        except AuthServiceError as exc:
            raise auth_error(exc) from exc
        except ProfileServiceError as exc:
            raise profile_error(exc) from exc
        return MessageResponse(message="Account and associated personal data deleted.")

    @app.post("/api/profiles", response_model=ProfileResponse, status_code=201)
    async def create_profile(
        body: ProfileCreateRequest,
        credentials: HTTPAuthorizationCredentials = Depends(bearer),
        profiles: ProfileService = Depends(get_profile_service),
    ):
        try:
            profile = await profiles.create_profile(
                credentials.credentials,
                name=body.name,
                height=body.height,
                measurements=body.measurements,
            )
        except ProfileServiceError as exc:
            raise profile_error(exc) from exc
        return profile_response(profile)

    @app.get("/api/profiles", response_model=ProfileListResponse)
    async def list_profiles(
        credentials: HTTPAuthorizationCredentials = Depends(bearer),
        profiles: ProfileService = Depends(get_profile_service),
    ):
        try:
            profile_list = await profiles.list_profiles(credentials.credentials)
        except ProfileServiceError as exc:
            raise profile_error(exc) from exc
        return profile_list_response(profile_list)

    @app.patch("/api/profiles/{profile_id}", response_model=ProfileResponse)
    async def update_profile(
        profile_id: UUID,
        body: ProfileUpdateRequest,
        credentials: HTTPAuthorizationCredentials = Depends(bearer),
        profiles: ProfileService = Depends(get_profile_service),
    ):
        try:
            profile = await profiles.update_profile(
                credentials.credentials,
                str(profile_id),
                body.model_dump(exclude_unset=True),
            )
        except ProfileServiceError as exc:
            raise profile_error(exc) from exc
        return profile_response(profile)

    @app.delete("/api/profiles/{profile_id}", response_model=MessageResponse)
    async def delete_profile(
        profile_id: UUID,
        credentials: HTTPAuthorizationCredentials = Depends(bearer),
        profiles: ProfileService = Depends(get_profile_service),
    ):
        try:
            await profiles.delete_profile(credentials.credentials, str(profile_id))
        except ProfileServiceError as exc:
            raise profile_error(exc) from exc
        return MessageResponse(message="Profile and associated personal data deleted.")

    @app.put(
        "/api/account/active-profile/{profile_id}",
        response_model=ActiveProfileResponse,
    )
    async def set_active_profile(
        profile_id: UUID,
        credentials: HTTPAuthorizationCredentials = Depends(bearer),
        profiles: ProfileService = Depends(get_profile_service),
    ):
        try:
            active_profile_id = await profiles.set_active_profile(
                credentials.credentials,
                str(profile_id),
            )
        except ProfileServiceError as exc:
            raise profile_error(exc) from exc
        return ActiveProfileResponse(active_profile_id=active_profile_id)

    @app.post(
        "/api/profiles/{profile_id}/photo",
        response_model=ProfilePhotoResponse,
    )
    async def upload_profile_photo(
        profile_id: UUID,
        photo: UploadFile = File(...),
        credentials: HTTPAuthorizationCredentials = Depends(bearer),
        profiles: ProfileService = Depends(get_profile_service),
    ):
        extensions = {
            "image/jpeg": "jpg",
            "image/png": "png",
            "image/webp": "webp",
        }
        extension = extensions.get(photo.content_type or "")
        if extension is None:
            raise HTTPException(
                status_code=415,
                detail="Upload a JPEG, PNG, or WebP image.",
            )

        content = await photo.read(5 * 1024 * 1024 + 1)
        await photo.close()
        if len(content) > 5 * 1024 * 1024:
            raise HTTPException(
                status_code=413,
                detail="Profile picture must be 5 MB or smaller.",
            )
        if not content:
            raise HTTPException(status_code=400, detail="Profile picture is empty.")

        try:
            uploaded = await profiles.upload_profile_picture(
                credentials.credentials,
                str(profile_id),
                content=content,
                content_type=photo.content_type or "",
                extension=extension,
            )
        except ProfileServiceError as exc:
            raise profile_error(exc) from exc
        return ProfilePhotoResponse(
            id=uploaded.id,
            profile_id=uploaded.profile_id,
            photo_url=uploaded.photo_url,
            type=uploaded.type,
        )

    return app


app = create_app()
