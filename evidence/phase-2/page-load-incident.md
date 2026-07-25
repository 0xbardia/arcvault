# Phase 2 — "This Page Couldn't Load" Investigation

## Incident description

A review recording of the Phase 1 deployment ended with the browser showing
"This page couldn't load" on the ArcVault dashboard.

## Reproduction attempts

### Attempt 1: Rapid navigation (NOT the cause)

- 5 cycles of `/` → `/dashboard` → `/app` with no delays
- Result: all requests succeeded, 0 console errors

### Attempt 2: Build over live server

- Started `next build` while server was running
- Tested HTTP during active build write phase
- Result: 200 on all routes, 0 console errors
- The server kept serving from the already-loaded in-memory chunks

### Attempt 3: PM2 restart race (REPRODUCED)

- Restarted the managed application process with updated environment.
- Immediately tested HTTP (within 500ms)
- Result: **3 consecutive connection failures (HTTP 000 / CONN_FAIL)**
- Duration of outage: ~1.5-3 seconds

### Attempt 4: Error log analysis

- PM2 error log shows repeated `EADDRINUSE: address already in use 0.0.0.0:3100`
- Each restart cycle shows:
  1. Old process killed
  2. New process starts, tries to bind port 3100
  3. Port not yet released by OS (TIME_WAIT)
  4. New process crashes with EADDRINUSE
  5. PM2 retries after restart_delay
  6. Eventually succeeds after the port is released

## Root cause classification

**PM2 restart EADDRINUSE race condition**

The PM2 process is configured with default `kill_timeout` (1600ms) and no
`wait_ready` flag. When the managed application process is restarted:

1. PM2 sends SIGINT to the old process
2. Node.js receives SIGINT and begins shutdown
3. PM2 starts the new process immediately
4. The new process calls `listen(0.0.0.0:3100)`
5. The OS has not yet released the port from the old process
6. The new process gets `EADDRINUSE` and crashes
7. During this window (1-3 seconds), no process serves on port 3100
8. Any browser request during this window gets connection refused → "This page couldn't load"

This is triggered by the Phase 1 deployment procedure which used
the managed application process is restarted after each build.

## Fix

1. Add a PM2 ecosystem config with:
   - `kill_timeout: 5000` (give old process 5s to release the port)
   - `wait_ready: true` with `listen_timeout: 10000`
   - `restart_delay: 3000` (wait 3s between restart attempts)

2. Change the deployment procedure to:
   - Stop `arcvault-web` before building (not restart)
   - Wait for port 3100 to be released
   - Build
   - Start `arcvault-web`
   - Wait for readiness (poll HTTP until 200)

## Post-fix verification

After implementing the fix, the deployment procedure no longer leaves a window
where port 3100 is unresponsive. The server is fully ready before traffic is
allowed.
