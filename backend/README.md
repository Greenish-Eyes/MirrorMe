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

It also exposes person-profile management:

- `POST /api/profiles` creates a profile.
- `GET /api/profiles` lists the account's profiles and active profile.
- `PATCH /api/profiles/{profile_id}` updates name, height, or measurements.
- `DELETE /api/profiles/{profile_id}` removes the profile and its personal data.
- `PUT /api/account/active-profile/{profile_id}` switches the active profile.
- `POST /api/profiles/{profile_id}/photo` uploads a JPEG, PNG, or WebP profile picture.

Apply the Supabase migrations before using profile management. The profile migration adds
the active profile relationship, validates that it belongs to the same account, and creates
a private `profile-pictures` storage bucket.

## Required environment

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `MIRROR_ME_STATE_SECRET` - long random value used to sign OAuth state
- `CORS_ORIGINS` - comma-separated frontend origins

## Outfit preview providers

Configure provider secrets in `backend/.env`; never expose them through the frontend:

- `GEMINI_API_KEY`
- `GEMINI_API_URL` - optional; defaults to Gemini 2.5 Flash Image
- `NANO_BANANA_API_KEY` - optional fallback
- `NANO_BANANA_API_URL` - optional fallback

Set `VITE_API_URL` in `frontend/.env` to the FastAPI origin. The backend tries Gemini
first and Nano Banana second when both providers are configured.

### GitHub Actions provider validation

The Gemini and Nano Banana workflows run on `workflow_dispatch` and do not read
`backend/.env`. Configure the provider values in the repository's **Settings >
Secrets and variables > Actions** page:

- Gemini: add `GEMINI_API_KEY` as a repository secret. `GEMINI_API_URL` is optional
  because the workflow supplies the default Gemini image endpoint.
- Nano Banana: add `NANO_BANANA_API_KEY` as a repository secret and
  `NANO_BANANA_API_URL` as a repository variable.

After saving those values, rerun the corresponding workflow. Secrets and variables
added locally to `.env` are not available to GitHub-hosted workflow runs.
