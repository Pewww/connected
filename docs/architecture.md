# Architecture

## Mobile

The mobile app follows Feature-Sliced Design while keeping Expo Router route files thin.

- `app`: file-system routes only
- `src/app`: app providers and bootstrapping
- `src/screens`: route-level screen composition
- `src/features`: user actions such as sign in and image upload
- `src/entities`: domain models such as user and image
- `src/shared`: API client, config, UI primitives, common utilities

Allowed import direction is top-down:

`app -> screens -> features -> entities -> shared`

## API

The API uses Layered Architecture.

- `domain`: business objects and domain errors
- `application`: use cases and port interfaces
- `infrastructure`: Neon, R2, and Better Auth adapters
- `presentation`: Hono routes and middleware
- `main`: Cloudflare Worker composition root

Better Auth is hosted inside the Hono API at `/api/auth/*`. Protected routes read the Better Auth session cookie, resolve the authenticated user, and pass the authenticated `userId` to use cases.

## Auth Flow

1. Mobile signs up or signs in through the API-mounted Better Auth handler.
2. Better Auth stores session cookies in Expo SecureStore through the Expo plugin.
3. Mobile sends protected API requests with the Better Auth cookie in the `Cookie` header.
4. Protected API middleware resolves the session through Better Auth.
5. Application use cases receive `AuthenticatedUser`.
6. Repositories store and query app data in Neon Postgres.

## Image Flow

The MVP uploads images through the API as multipart form data. The Worker writes the file to R2 and stores metadata in Neon. This keeps R2 credentials out of the mobile app. A direct pre-signed upload flow can be added later if large uploads become a bottleneck.
