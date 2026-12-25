# MirrorMe

MirrorMe is a personal virtual styling platform that helps people see how clothes could look on them before they buy or wear them.

The project uses Clothsy AI's virtual try-on API: a photo of a person and a photo of a garment are combined to create a realistic image of that person wearing the garment. MirrorMe turns that capability into a complete shopping, wardrobe, styling, and sustainability experience.

## Product vision

MirrorMe is designed to be a registered, private style studio for an individual or a household. A user can create one or more person profiles, then use each profile's measurements, wardrobe, outfits, and visual results independently.

The intended experience is:

- Create an account with email/password or Google.
- Add several people to one account.
- Create a digital human for each person from photos, face angles, hairstyles, height, and custom measurements.
- Generate a 3D model that can be reused for virtual try-on and outfit previews.
- Add owned clothes to a personal wardrobe, including brand and size.
- Paste a product link from a shop and let AI show the garment on the selected person's model.
- Use the selected brand's size table and the person's measurements to make the preview more useful.
- Build outfits from wardrobe pieces and products being considered.
- Save outfits and browse previously created looks.
- Receive hairstyle recommendations for saved outfits and generate visual previews.
- Keep each person's wardrobe, measurements, outfits, and generated images separate.

## Current implementation

This repository currently contains a React frontend demo, a Python/FastAPI backend, and Supabase database migrations.

### Frontend

The React/Vite frontend provides the main product experience:

- Dashboard
- My Profile
- My Wardrobe
- Shopping and Wishlist
- Outfit Studio
- Saved Outfits
- AI Stylist
- Settings

The Shopping page can attempt browser-side product metadata extraction from public product
pages, then fall back to manual entry with a garment photo and optional size chart. Imported
products are kept in the local Wishlist, where users can select sizes, compare measurements,
open the original shopping page, or remove the item.

The current frontend uses demo data and local component state. It is a working interface prototype, not yet a complete connection to the Python API or Clothsy AI.

### Python backend

The FastAPI backend provides account and person-profile APIs:

- Email/password registration and login
- Google OAuth with PKCE
- Logout
- Password recovery and reset
- Account information updates
- Account deletion
- Person profile creation, editing, listing, switching, and deletion
- Private profile-picture upload and signed viewing URLs
- Account/profile ownership checks

See [backend/README.md](backend/README.md) for backend environment variables and API details.

### Supabase

Supabase migrations define the database and row-level security model for:

- Accounts and person profiles
- Profile photos
- Wardrobes and products
- Brands and size charts
- Wishlists
- Outfits and outfit items
- Try-on results
- Hairstyle results
- Active-profile selection
- Private profile-picture storage

Profile-related records use `profile_id` so wardrobes, measurements, outfits, and generated results remain separated between people on the same account.

## Planned Clothsy AI workflow

The intended production flow is:

1. A user registers and creates a person profile.
2. The user uploads a main photo, face photos at different angles, and hairstyle references.
3. The user enters height and custom measurements.
4. MirrorMe creates or updates the person's digital 3D model.
5. The user adds owned clothes or a product URL.
6. MirrorMe obtains or creates a garment image and sends the person and garment images to Clothsy AI.
7. Clothsy AI generates a realistic try-on image.
8. MirrorMe stores the result against the selected person profile.

The integration should preserve the source photos and generated images according to the account's privacy settings and should not mix data between profiles.

## Repository structure

```text
MirrorMe/
├── frontend/                 React/Vite interface
│   └── src/
├── backend/                  Python/FastAPI account and profile API
│   ├── app/
│   └── tests/
└── supabase/
    └── migrations/           Database, RLS, and storage migrations
```

## Local setup

### Frontend

```powershell
cd frontend
npm install
npm run dev
```

The frontend development server normally runs at `http://localhost:5173`.

### Backend

```powershell
cd backend
python -m pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload
```

Set the Supabase values in `backend/.env` before starting the API. The backend normally runs at `http://localhost:8000`.

### Supabase

Apply the SQL migrations in `supabase/migrations` to the Supabase project. The migrations create the application tables, ownership policies, active-profile relationship, and private profile-picture bucket.

## Privacy and account isolation

MirrorMe is designed around account and profile ownership:

- Every person profile belongs to one account.
- An active profile must belong to the signed-in account.
- Wardrobes, outfits, measurements, and generated results reference a specific person profile.
- Profile pictures are stored in a private bucket and organized by account/profile.
- Deleting a profile removes its associated personal data.
- Deleting an account removes its authentication record and associated personal data.

## Current limitations

- Clothsy AI is described in the product vision but is not yet connected to the application.
- The frontend is currently a demo with local state.
- 3D model generation is not yet implemented.
- Browser product extraction depends on store CORS permissions; manual entry is available
  when a store blocks metadata access.
- Brand size-chart matching currently uses demo or manually entered chart data.
- The frontend and Python backend are not yet fully connected.

## Contributing

Keep changes focused and verify both the frontend and backend when modifying shared behavior:

```powershell
cd frontend
npm run build

cd ../backend
python -m pytest tests
```
