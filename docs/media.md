# SceneOn video desk

Use a fresh SceneOn recording for every export. The walkthrough is `sceneon-demo.mp4`. Daily clips are `daily-<slot>-<PKT-date>.mp4`. Earlier project recordings remain private in their original folders. The capture and verification commands keep those older takes separate.

The capture script opens a clean Playwright context, rehearses the same actions, then records a second run. Each run uses its own temporary group. It checks the visible amount against a fresh read from the server, verifies the dinner bill, card cap, player count and gaming cost, and removes its own test group. A second browser handles the guest in the sync shot. No human footage is implied by a browser recording.

## Recording a milestone

Use Node 24, the package lock and Chrome. After `npm ci`, run `npx playwright install ffmpeg`. On systems without Chrome, install Chromium with `npx playwright install chromium`. The script uses the bundled browser when present, otherwise Chrome. Set `MEDIA_BROWSER` to override this choice. The export encoder and probe are separate npm dependencies.

1. Run the relevant checks, fix failures, commit the milestone and push it. Preserve the original commits. Keep a clean checkout for the take.
2. Build and start that revision, or set `BASE_URL` to its public HTTPS origin. The local default is `http://localhost:4173`. Never supply an invitation URL.
3. Run `npm run test:e2e`. Its redacted report belongs in `.tmp/e2e.json` or `MEDIA_TEST_REPORT`. Required fields are the full `sha`, boolean `passed` and ISO `completedAt`.
4. Run `npm run capture -- opening --release`. The release gate checks the clean checkout, GitHub branch tip, public commit URL, test report and running revision. Specify `MEDIA_BRANCH` for a detached checkout. It checks the revision again after capture. If the public revision cannot be verified, omit `--release` for a labeled browser backup and queue the verified take for later.
5. Run `npm run video:verify -- opening`. Use the take ID instead of the scenario to inspect a particular export. With no arguments, capture and verify both default to the opening and walkthrough. The verifier decodes the entire edit, validates source and export hashes, looks for fast start, checks the video stream and sidecars, and makes a contact sheet for visual review.
6. Run `node scripts/media-playback.mjs <take>` for a full phone-size playback check in Chromium with both volume-control states. Inspect `media/review/<take>/proof.png`, the one-second contact sheets, thumbnail, captions and the complete video. Check every amount, the timing of gestures and the first and last frames. Verify no invite, QR, address bar, credentials, notifications or real personal data were captured. Exports are silent. Technical verification leaves human review pending.

| Scenario | Format | Purpose |
| --- | --- | --- |
| `opening` | 25 s portrait | Slot 1. Create an actual invitation. |
| `sync` | 25 s portrait | Alternative for slot 1. A friend replies in an isolated second browser and the host sees the count. |
| `costs` | 25 s portrait | Slot 2. Compare the simulation with and without the offer, then skip gaming. |
| `decision` | 25 s portrait | Slot 3. Show a private response, review the estimate and approve. Adapt this after a verified finding. |
| `demo` | 57 s landscape | Separate walkthrough. Re-record the released build after the last meaningful deployment. |

Each MP4 has burned captions, an SRT, a transcript and a thumbnail under `media/exports/<take>/`. Portrait edits use 1080 × 1920. The walkthrough uses 1920 × 1080. Both use 30 fps and H.264 with the source aspect ratio preserved. The app screen and captions occupy separate regions. The script injects a tap indicator and masks sensitive fields before navigation. It does not replace the app or intercept requests.

Playwright can append trailing still frames. A brief green slate before the first shot provides a measurable trim point. The export starts after this slate. If review shows an older unpublished take needs a different starting frame, measure it in the original and run `npm run capture -- --recut <take> <seconds>`. This creates a separate edit referencing the same raw source. Recheck that edit before use.

## Phone inbox

Use a consenting device on the same verified build. Silence notifications, close personal tabs, hide the browser bar and start a new test group. Avoid showing invite strings or QR codes, and never show another person's answers. Record a few spare seconds on each end. For the opening, hold the home screen for 3 seconds, open **Plan with friends**, pause on the date and group size, scroll to **Create invite** around second 8, create around second 12 and copy around second 18. Hold the result until at least second 26. Use the same timings as the relevant shot list in `scripts/media-shots.mjs` for later slots.

Place the authorized recording in the ignored `media/phone` directory as a unique simple name ending in `.mp4`. Review it for privacy and alignment first. Add the matching JSON only when the file has finished copying. Include `scenario`, full `sha`, actual `startedAt` and `endedAt` with the +05:00 offset, `device` model, numeric trim `offset` in seconds, and true booleans `reviewed` and `consent`. Do not include people's names, device IDs or tokens. Run `npm run capture -- --inbox` once or `npm run capture -- --watch` during an active session. The watcher only runs while that command is running. Ingest verifies the current revision again and refuses previously seen IDs. Review timing again after encoding.

## Evidence and release

Private originals stay in `media/raw/<PKT-date>/<SHA>/`. Each `media/manifest/<take>.json` records source, device, times, hashes, scenario, rehearsal, build details, event timing and every caption's source segment. A local backup may have a dirty checkout or a different build ID. Never use such a take as verified GitHub evidence. If rendering stops after capture, use `npm run capture -- --resume <take>`. Failed takes require a fresh recording. Every new recording gets a new ID.

The three daily slots close at 10 PM Pakistan time on December 18, 19 and 20. Check the live slot before posting. A browser backup requires organizer acceptance for the phone challenge. After authorization and review, check the private manifest, YouTube Studio and the dashboard for an existing upload. Upload only once as **Unlisted**. Verify processing, privacy and signed-out playback, post the link in the correct **Pics or it didn't happen** slot, then reload it. Record the actual upload time, URL and dashboard receipt in the private manifest. No publishing credentials belong in this app. These scripts never publish anything.

Suggested opening title **SceneOn · Building the first dinner invite**. Description “A group of five needs dinner plans. Start with a date, choose the activities and copy one invitation.” Identify the device and environment honestly.

Suggested walkthrough title **SceneOn · Dinner for five, gaming for three**. Description “Compare a capped card discount, see your share, skip gaming and approve your evening. This walkthrough uses a simulated group and example offer.” Append the verified app link only after testing it.
