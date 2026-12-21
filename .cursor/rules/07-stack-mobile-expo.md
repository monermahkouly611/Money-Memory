---
description: App development - Expo EAS for Android and iOS, Node/Python server side
globs: ["app.json", "app.config.*", "eas.json", "apps/mobile/**"]
alwaysApply: false
---
# Mobile apps

- Expo (React Native + strict TypeScript) with Expo Router. Build and upload for **Android and iOS** through **EAS Build** + EAS Submit + EAS Update (OTA for JS changes only).
- `eas.json` profiles: `development` (client), `preview`/`staging` (internal, connected to the staging API), `production` (stores, connected to the main API). An EAS Update channel per environment.
- Production builds run only from CI after merging to `main`. App version and build number are automatic (`appVersionSource: remote`).
- User secrets are stored in `expo-secure-store`; no secrets in client code (every key in the client counts as public).
- Server side: **Node.js (TypeScript, Fastify/NestJS) or Python (FastAPI)** - one choice per service, recorded in an ADR. The API is documented in OpenAPI.
- Push notifications through Expo Push/FCM/APNs, with explicit consent and frequency control.
- Store requirements: privacy policy, Data Safety (Google) and App Privacy (Apple), in-app account deletion, minimal permissions.
- Crash/Error reporting (Sentry) + analytics subject to consent. Deep links and Universal Links set up.
- Tests: Jest + React Native Testing Library, Maestro/Detox for e2e on a preview build.
- Accessibility (screen readers, dynamic font sizes), full RTL, offline mode and error states.
