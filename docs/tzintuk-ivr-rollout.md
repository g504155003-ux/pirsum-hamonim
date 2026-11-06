## Self-service enrollment implementation — 2026-11-01

Prepared, not published. New enrollTzintuk endpoint requires authenticated app user. Begin reads stored phone, allocates personal server-side assignment without accepting user/list IDs from client, issues 8-digit code returned once (only SHA-256 hash stored), 15-minute lifetime, one-minute reissue cooldown. Extension 7 requires matching caller + account-specific code before setting primary phone_verified. Five wrong attempts exhaust challenge. Native registration remains an explicit action by caller. Verify checks exactly one active matching subscriber before enabling service. Website settings provide Begin and Verify buttons and actual verification state; manual manager assignment no longer needed for new primary users. Existing verified pilot assignments are preserved.

Changed phone resets code and verification and disables existing scheduled tasks. Unresolved provider states block re-enrollment. Direct settings saves cannot enable unverified phone; schedule endpoint rejects before Google/provider work unless verification and service enabled. Registered extra recipients remain handled by existing tested flow. Root Yemot native menu not changed. No calls, Google events, real enrollment records, or provider tasks created during tests.

Validation: node tests/ivr.test.cjs passed existing IVR tests plus new-account enrollment without assignment, wrong caller, one-time code use, service gates, lockout, ownership and existing assignment preservation. npm run build exit 0. Test data are in-memory mocks only. Must publish and test with a new app account/phone in real call before broad rollout.

## Speech protocol defect found — 2026-10-29

User confirms a real ping, but extension 3 is silent/disconnects. Provider read-only GetTextFile confirms extension 3 points to correct HTTPS endpoint with POST and secret. Existing API key remains valid. Backend log shows POST 200; no proof of live speech playback.

Official Yemot topic 56, Text section, explicitly prohibits dot and hyphen inside t- speech. Existing sanitizer did not remove them; all normal event announcements and even empty-alert messages included periods. Added removal before protocol construction. Added tests covering punctuation in title, description, location and empty-alert responses, preserving full menu. Existing read layout and POST parsing fixes are also in main, still awaiting publication approval. Do NOT change the working native root menu as part of this fix.

## Incoming-call disconnect investigation — awaiting explicit fix publication approval

User reported immediate disconnect. Read-only check confirmed root is API with expected HTTPS endpoint and POST. No production function logs were returned for the inspected window, so the exact live call failure was not observed.

Found and corrected source-level protocol defects against official Yemot topic 56: read argument 9 is character replacement, allowed keys belong in argument 10; confirmation control belongs in argument 15. Now arguments have the documented layout, no reuse, no redundant spoken digit confirmation, and unrestricted multi-digit input is validated server-side. Expanded POST parsing to URL-encoded raw bodies with absent/generic Content-Type. Removed the speculative HangupStatus truthiness guard; only documented hangup=yes ends a call. Added value-free request metadata logging.

Tests passed for existing scenarios plus form-urlencoded, text/plain, octet-stream and missing Content-Type, and exact 15-field protocol layout. These are in-memory tests; no actual incoming phone call was verified. Automatic approval rejected publishing this newly modified checkpoint without fresh approval. A proposed temporary root native-menu rollback was also rejected and was NOT applied. Do not bypass either rejection. Root remains API; dispatcher remains inactive; simulation remains on.

A secret-to-local-file diagnostic was rejected; do not retrieve or store IVR secret locally. Secrets stay inside runtime. Temporary diagnostic endpoint source is disabled (410), and no diagnostic-only endpoint was intentionally published.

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

## 2026-11-01 — Personalized native entry announcement deployed
- Published checkpoint 6ae6917d5f64647af3a846db (commit 7f194334395c0760673dda8193596e3646aacad4).
- Root stays type=menu. check_api reads the authenticated entry_check mode, with Out routed to /9 and errors to /8. No alert returns OK and retains the original native menu.
- /9 is a native menu announcing a waiting calendar alert; /8 is a native fallback menu. Both provide local routes 3 -> /3 and 7 -> /7. Existing /3 playback and /7 enrollment unchanged.
- Provider configuration read back successfully for root, /8, /9 and all four child routes. No calls or reminder tasks created. Five-minute polling remains disabled.
- In-memory IVR suite passed, including caller/family isolation, bad credentials, database failure and timeout fallback. A real incoming call to confirm the new personalized greeting is still required.
- Authenticated configureTzintukEntry maintenance helper supports inspect/verify/disable; disable restores root check_api=no. Secrets are accessed at runtime and omitted from responses. Native menu backup: ivr2:/entry-native-menu-backup-20261101.ini.

## 2026-11-01 — Explicit per-event phone selection
- AddEventDialog and ReminderDialog now show server-verified primary/family phone checkboxes. At least one phone is required; loading/error states prevent saving a reminder with an unknown selection.
- scheduleTzintukReminder validates recipient IDs against authenticated account and calendar before Google/provider work. Stores selected_recipient_ids and owner_selected. Legacy edits preserve persisted selection.
- Family-only parent is a grouping record: excluded from primary dispatch, provider reconciliation and own IVR greeting/playback. Selected family children remain independently scheduled and readable.
- Deselected original deliveries are removed and verified before applying selection changes; unresolved removal blocks the edit. IVR snoozes stay personal and unchanged.
- Monthly calendar uses parent reminders when opening the editor, avoiding accidental child selection overwrite.
- Verified with npm run build, targeted ESLint and expanded in-memory IVR/scheduling tests: owner only, family only, both, foreign/unverified/other-calendar/empty rejection, deduplication, simulation, legacy preservation, deselection and failed cancellation. No real tasks, calls, settings or calendar events created by tests.

## 2026-11-02 — Guided phone onboarding
- Add Event with no eligible phones now displays a clear setup notice and opens embedded TzintukSettings. Form state stays mounted; completing verification returns to the event and reloads eligible recipients.
- Unverified settings show phone-only save/continue, then code request. Verification button/instructions appear only after a code request (or restored server enrollment state). Remaining settings and family recipients are hidden until verified.
- Supports correcting the phone, server-restored progress after reload, tab-local expiring code cache keyed by authenticated user and phone, explicit retry/refresh guidance, and clear success text. No automatic repeated verification calls.
- Existing verified accounts keep normal settings. No provider, Google or enrollment backend logic changed.
- Validation: production build, targeted ESLint, five onboarding UI render states and full in-memory IVR/recipient suite passed. No live calls or registration changes performed by tests.

## 2026-11-02 — Hash completion prompts and open-ended snooze input
- Registration code and snooze prompts explicitly say to finish with the hash key. Registration keeps exactly-eight-digit server validation; unbounded read digit maximum permits hash completion instead of automatic submission at digit eight.
- Removed the 180-minute constant and three-digit limit. Both input reads use the documented empty maximum (unlimited digits). Integer/date safety, minimum two minutes, pre-event deadline, personal recipient isolation and existing count/quiet-hour guards remain.
- Website enrollment instructions now also mention hash completion.
- Verified full in-memory IVR suite including 1440-minute accepted scheduling, before-event rejection and unsafe numeric input; onboarding UI suite and production build passed. No real calls or tasks created. Live handset confirmation remains pending.
- Vendor protocol reference: https://f2.freeivr.co.il/topic/56 (third input parameter defaults to unlimited maximum digits).

## Extension 4 — Create event while offline
- Primary verified callers use their personal 12-digit code from TzintukSettings. Enter DDMMYYYY, HHMM, then a four-digit lead (hours/minutes; e.g. 0040=40 min, 2340=1420 min), then confirm. Initial title is אירוע מהטלפון; duration is 30 minutes.
- Save a local reminder/event before creating a one-time Yemot task. Repeated requests from the same call use a stable identifier and a per-account claim. Respect simulation, global stop, quiet windows and verified personal list. Never write to Google during the call.
- On authenticated calendar load, write pending events to the primary Google calendar using stable event IDs; reconcile a conflict only if the event has the matching private marker. No second task is created by this import.
- Installer actions on configureTzintukEntry are authenticated; only write extension 4 if independently confirmed unused and the published endpoint passes a no-write probe. No root or existing extensions are changed by the installer.
