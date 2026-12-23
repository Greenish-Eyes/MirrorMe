# MirrorMe Python backend

FastAPI backend for MirrorMe account management using Supabase Auth.

## Setup

1. Copy `.env.example` to `.env` and set the Supabase keys.
2. Install dependencies: `pip install -r requirements.txt`.
3. Run: `uvicorn app.main:app --reload`.

The backend exposes email/password registration and login, logout, password recovery/reset,
Google OAuth PKCE, account profile updates, and account deletion. Deleting an account removes
the Supabase Auth user; the existing database cascade removes the related `public.users`,
profiles, wardrobe, outfits, and other personal rows.

## Required environment

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `MIRROR_ME_STATE_SECRET` - long random value used to sign OAuth state
- `CORS_ORIGINS` - comma-separated frontend origins
