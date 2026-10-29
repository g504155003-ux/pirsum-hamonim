## Rollout completed after explicit user approval — 2026-10-29

Published checkpoint 6ae29962826f5d9750268367. Authenticated public IVR probe returned plain text; requests without the IVR secret were denied without exposing events. Root, /3 and /7 were configured and verified via provider GetTextFile: type=api, HTTPS app endpoint, POST, matching secret, api_log=no. Original root config is saved beside this file as yemot-root-before-ivr-20261029.ini. Other folders and lists were not modified.

Workflow 6ad556034d53d54253a42b8f is now INACTIVE, verified by a fresh workflow query. No pending/claimed/unknown reminders existed during migration. Simulation remains ON and global stop OFF. No new provider task was created and no call was initiated during rollout. Real inbound phone speech/DTMF has not yet been tested. Explicit approval to disable simulation is still required for a real outbound pilot.

The one-time configureTzintukLine tool was retired to a 410 response after installation. All supplied API credentials stayed out of source and operational outputs.

The earlier planning notes below are historical; use this completed status as current.

# IVR pilot rollout — 2026-10-29

Implementation is on main. Live deployment was rejected by automatic approval review pending explicit user confirmation. No Yemot line settings have been changed. Simulation remains ON. The five-minute dispatcher was paused briefly then restored to ACTIVE because the live published app is still the old version. Do not disable it permanently before publishing the provider-only scheduling changes.

## Prepared behavior
- Root: authenticated caller gets personal waiting-alert notice, then 3 for playback or 7 for registration.
- 3: event title, description, date, time and location; keys 1 replay / 2 next / 3 request minutes / 4 cancel own snoozes.
- Snooze: personal single-subscriber list, direct one-time Yemot task, no polling fallback; unresolved result blocks retry. Per-event claim prevents concurrent duplicates. Stable reminder IDs in read variables prevent switching to the wrong event when ordering changes.
- 7: match owner-created phone invitation (or existing verified primary owner), create native per-phone tzintuk folder with WhiteList.ini restricted to caller. The caller must subscribe themselves. End registration with hangup. On next call or site Verify, membership is checked against provider before activation.
- Site TzintukSettings: add/verify/disable additional recipients for primary calendar. New verified recipients receive new reminders; historical reminders are not retroactively enrolled. Disabled recipients lose playback access and their pending provider tasks are cancelled with verification.
- Provider scheduling and sync preserve recipient list. Successful task execution is inferred from provider logs, not from elapsed time. Missing provider task is accepted only on explicit Task not found, not arbitrary errors.

## Validation completed
- npm run build exit 0 (outdated browser compatibility datasets warnings only).
- node tests/ivr.test.cjs: in-memory tests, no network/database writes. Covers greeting, auth, routing, reading, long text, snooze, concurrency, duplicate, timeout, cancellation uncertainty, simulation, stops, personal-list checks, registration whitelist, family isolation, fanout, recipient ownership and stable event selection.
- Entity schemas synced and confirmed via Base44 tools.
- Preview renders the page; not signed in. Automatic minting of a pilot-user embed token was rejected pending explicit account approval. No alternative authentication attempted.

## After explicit approval
1. Inspect pending changes and create final checkpoint; publish main through the Base44 deploy API.
2. Use configureTzintukLine (Authorization equal to existing Yemot key; never log it) inspect/probe before configuring. Probe must show public plain-text endpoint enforces IVR secret. This function supports configure and verify; returns no secrets. If desired, disable/remove this maintenance function after line setup.
3. Save original root ext.ini first. Observed root still type=menu, old two-list pilot. Existing /1 and /2 remain unchanged, and the new main menu advertises /3 and /7 only. /3 and /7 were absent when inspected.
4. Configure root, /3 and /7 as API using HTTPS endpoint, POST, api_add_0 token from TZINTUK_IVR_SECRET, api_log=no. The maintenance function uses stored secrets internally.
5. Verify settings via GetTextFile (redacted flags only) and public unauthenticated denial before phone testing.
6. Recheck no pending legacy Base44-path reminders, then pause workflow 6ad556034d53d54253a42b8f (file_key: שליחת צינתוקים מתוזמנת), which currently remains active. All new live reminders use direct provider scheduling; UI errors must never promise fallback delivery.
7. Keep simulation ON unless user explicitly authorizes a live pilot test. Then schedule from site and have user call from verified number after receiving ping. Validate greeting, playback, snooze, cancellation and second phone. A real phone call has not yet tested this new IVR.

No Google Tasks integration. Google changes refresh only upon successful site sync. No new paid SMS/call path.
