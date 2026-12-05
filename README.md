# TripKaro

Frontend-only travel marketplace prototype for Gilgit and Kashmir (React Native + Expo, TypeScript).
Customer, vendor and administrator experiences run entirely on mock data. No backend, real auth or real payments.

## Run

Expo SDK 58 asks for Node 22.13 or newer.

```bash
npm install
npm run web      # browser, http://localhost:8081
npm run ios      # iOS simulator (needs Xcode)
npm run android  # Android emulator or device
```

## Demo accounts

Main sign-in: `demo@trip.com` / `password` (customer). Switch to vendor or admin from the Profile screen.

Use the one-tap "demo accounts" on the sign-in screen (customer, vendor, administrator, pending vendor, rejected vendor).
Mock credentials live in `src/data/seed.ts`. "Continue with Google / Apple" is simulated.
Payments: any listed test method succeeds except the "declines" card.

Data is saved on the device. Reset it from Admin → More → Settings → Reset demo data.

## Layout

| Path | Contents |
| --- | --- |
| `src/data` | Seed data and image URLs (Pexels placeholders) |
| `src/store` | Zustand store (all workflows), selectors, filters |
| `src/screens` | Auth, customer, vendor and admin screens |
| `src/components` | Shared UI |
| `src/navigation` | Role-based navigation |

## Open decisions (FRD section 23)

D-01 to D-09 are editable in Admin → Settings. D-10: the admin interface is part of the mobile app. D-11: data persists locally.

## Prototype limits

- Photos are stock images loaded from Pexels, not pictures of the named destinations, and need an internet connection.
- Photo and document uploads are simulated with sample files.
