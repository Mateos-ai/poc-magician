# Instructions for coding agents

## Git workflow - read this first

- **Never commit or push to `main`.** `main` is protected by convention; it is
  updated only by humans merging reviewed changes.
- **Push all work to the `staging` branch** (create it from `main` if it
  doesn't exist). If your change is experimental or likely to conflict with
  in-flight work, use a feature branch and open a PR targeting `staging`.
- Never force-push any shared branch.

## Repo notes

- Demo app: Vite + React + TypeScript ("Mateos" sales co-pilot). Everything is
  session state - no backend, no persistence beyond a localStorage profile.
- The only server-side piece is the `/api/chat` proxy in `vite.config.ts`,
  which holds the Anthropic key from `.env` (never expose it to the bundle).
- Verify with `npx tsc --noEmit` before committing; there is no test suite.
- UI copy convention: plain hyphens, no em-dashes (en-dashes in numeric ranges
  like "50–200 employees" are fine).
