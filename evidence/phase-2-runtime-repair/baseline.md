# Phase 2 Runtime Repair — Baseline

**Recorded:** 2026-07-22
**Branch:** main
**HEAD:** 3939db6b5fe77a68824d43b7fc2bdc09fc4a73e4

## Working-tree status

Clean (3 untracked external inputs: apple-design.md, 2 phase-7 evidence PNGs).

## PM2 state

- Process: arcvault-web (id 15)
- PID: 1020950 (wrapper), 1020962 (next-server)
- Restarts: 14
- Unstable restarts: 0
- Status: online
- kill_timeout: 5000ms
- listen_timeout: 10000ms
- restart_delay: 3000ms

## Runtime

- Listener: 0.0.0.0:3100 (next-server v16.2.10, pid 1020962)
- Memory: 3.8GB total, 1.5GB used, 135MB free, 860MB swap used
- Other next-server processes: genlayer-ai-resolution (v15.5.20), reyaradar (v15.5.18) — unrelated

## .next directory

- BUILD_ID: vriRc7arVWzdXt7s7ZVir (current)
- Static chunks present: ~20+ hashed JS files

## Error log evidence (key finding)

PM2 error log shows repeated crashes:

```
Error: Could not find a production build in the '.next' directory.
Try building your app with 'next build' before starting the production server.
```

This occurs when `next build` wipes `.next` while the server is running or when
the server restarts during a build (`.next/BUILD_ID` is temporarily missing).

## Reproduction result

**REPRODUCED**: Running `pnpm --filter @arcvault/web build` while the server
is live causes a **15-second window** where HTTP requests to `/` return empty
or non-200 responses. During this window, the browser shows
"This page couldn't load".

The failure chain:

1. `next build` deletes `.next` directory (removes BUILD_ID, static chunks)
2. Running next-server tries to serve from deleted/incomplete `.next`
3. HTTP responses are empty or return errors
4. If server restarts during the wipe window, it crashes with
   "Could not find production build"

This is the **build/runtime `.next` directory conflict** — the production
server and the build process share the same `.next` directory.
