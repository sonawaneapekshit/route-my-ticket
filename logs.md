# Implementation log

## 2026-11-29 — Start implementation

- The reviewed plan is `docs/plans/2026-11-29-1926-feat-route-my-ticket-plan.md`.
- Created a local Git repository on `feat/route-my-ticket`; the starting project contained only the README and plan.
- Selected native implementation in this workspace; no external model execution route or project-specific Compound Pack is configured.
- Created a backend virtual environment. Dependency and real-model compatibility checks are in progress.
- Available runtime: Node 22.23.4 and Python 3.13.12. Python 3.12, the plan's preferred version, was not found on PATH. Runtime compatibility will be checked before recording a tested setup.
- Added `decisions.md` and `logs.md` at the user's request.

## 2026-11-29 — Dependency checks

- The configured Python index and public PyPI could not resolve. Retried with permitted escalation, a clean pip configuration, and the explicit public index. A direct request confirmed DNS resolution failure; this is not evidence that the requested packages do not exist.
- Python dependency installation remains blocked. FastAPI, pytest, and Laya are not installed in the project virtual environment, and no model weights have been downloaded.
- Did not generate a backend lockfile from guessed package versions or claim a successful model run.
- Frontend dependencies exist in the machine's npm cache. The home cache is read-only, so offline installation uses a writable temporary cache index.
- Normal cached frontend installation fails because Node's synchronous child-process calls report `EPERM` even when a child returns the expected output and exit code zero. Async subprocesses work. An explicitly permitted installation without lifecycle scripts completed; the esbuild binary is checked separately instead of modifying vendor code.

## 2026-11-29 — Backend source and focused checks

- Added the real classic Laya loader and fixed team-choice question. The adapter validates output, checks truncation, records inference time, and serializes the shared model call.
- Added the FastAPI app, request/response models, normalized errors, health route, and local slide mount. Startup uses an injectable model loader; there is no production fake-prediction mode.
- Wrote model boundary tests before the implementation; the initial run failed because the model module did not exist.
- `cd backend && .venv/bin/python -m unittest discover -s tests -p test_model.py`: **4 tests passed**, including malformed-output subcases.
- `cd backend && .venv/bin/python -m compileall -q app tests`: **passed** for source syntax.
- API test execution is **blocked** at importing the missing FastAPI dependency. Real-model checks are **not run**; the fake-response checks above do not prove model inference.

## 2026-11-29 — Slides

- Added five self-contained slides and a presenter guide. A static HTML check found five slide sections; inline JavaScript passed `node --check`.
- Local HTTP server startup is blocked by socket `EPERM`, including the escalated retry. Browser inspection therefore rendered the exact generated slide HTML directly through the available browser tool; this did not exercise backend serving.
- Browser inspection confirmed all five headings/counters, next-button and keyboard navigation, desktop layout at 1280×900, and no horizontal overflow on all five slides at 390×844.
- Exported `slides/route-my-ticket.pdf` from print mode. `pdfinfo` confirms **5 A4 landscape pages**. The PDF contains the same teaching content and no invented inference measurements.

## 2026-12-01 — Resume frontend verification

- Recovered the current scope from the implementation plan, decisions, and verification observations. Continued the outstanding checks without changing the staged application source.
- `cd frontend && npm run build`: **passed**, including TypeScript checking and Vite production compilation.
- `cd frontend && npm run test:form`: **1 test passed**.
- Repeated the dependency-free model-adapter checks: **4 tests passed**.
- Retried backend installation, including escalation. DNS resolution still failed while fetching setuptools, so FastAPI, pytest, Laya, and model weights remain unavailable. `python -m pytest` reports the missing pytest module.
- `npm run test:e2e` still cannot start Vite, including escalation; direct server startup confirms socket `EPERM` on port 5173.
- Used the browser tool to exercise the production build with embedded assets and intercepted API fixtures, without a listening server. **7 interaction checks passed**, covering successful submission, blank validation, pending controls and stale-result clearing, API error/retry, network error, truncated input, and the narrow layout. No page runtime errors occurred during these checks.
- Updated the README and observations to distinguish this browser verification from the blocked normal Playwright suite and genuine model integration. No real model outputs, timings, or dependency lockfile were fabricated.

## 2026-12-01 — Fix incomplete-response rendering failure

- Checked both available Python runtimes for an existing backend test environment. Neither has FastAPI, pytest, or Laya installed, so the backend and real-model verification blockers remain.
- Reproduced a frontend defect: an HTTP 200 response missing `inference_ms` passed `classifyTicket` validation and failed when the result renderer called `toFixed`. Missing revision fields and malformed probability distributions also passed the old check.
- Added a native Node API-response test before changing production code. The initial run failed for 13 malformed-response cases with `Missing expected rejection`, establishing the regression. Two cases already rejected correctly.
- Added a small response guard covering the configured probability distribution, nonnegative finite inference time, and nonempty model identity/revision. No dependencies were added.
- Added a browser regression that checks incomplete-response feedback, preservation of the ticket, and a successful retry.
- `npm run test:api`: **passed**, including the valid response and all 15 malformed-response cases. `npm run test:form`, `npm run build`, four Python model-adapter tests, and Python source compilation also **passed**.
- Exercised the rebuilt UI through the browser tool: the existing seven interaction checks and the new malformed-response/retry check all **passed**, using intercepted fixtures. No page runtime errors occurred.
- A focused independent review of the response guard, its caller, and regression tests reported **no findings**. The normal local-server browser suite and genuine inference remain unverified for the previously recorded environment reasons.

## 2026-12-01 — Expanded PowerPoint

- Created `slides/route-my-ticket.pptx` at the user's request: **14 editable widescreen slides**, with speaker notes on every slide and clickable source links.
- Added the plain-language Jev/Clef/Laya versus Claude/Codex comparison, basic answer types, hosted options, and self-hosted or adjacent open options. Verified availability and descriptions against primary TypeSafe, Cloudflare, OpenAI, Anthropic, and model-publisher documentation.
- Added illustrative use cases for support, content review, invoice exceptions, sales, document tagging, and incident triage; pros and cons; ambiguous/out-of-task/negated/adversarial inputs; calibration, truncation, failure handling, and application-controlled actions.
- Preserved the teaching app's request flow and live-demo guidance. No model output, runtime measurement, or customer deployment was invented. Model alternatives are educational comparisons, not new runtime integrations.
- Reopened the PPTX with python-pptx, confirmed archive integrity, **302 native editable shapes**, and **14 speaker-note sections**. Inspected a contact sheet rendered from slide shapes and font metrics, corrected estimated text overflows, and repeated the check with **zero estimated layout issues**.
- LibreOffice's native PDF conversion failed in this environment, including an escalated retry; native PowerPoint/LibreOffice rendering is therefore not claimed as verified. The shape-based preview does not replace a native application render.
- Updated the README, presenter guide, and decisions to identify the expanded PowerPoint and retain the five-slide HTML/PDF as the shorter version.

## 2026-12-01 — Presentation verification follow-up

- Reopened the PowerPoint and repeated archive, slide, speaker-note, and estimated layout checks: 14 slides, 302 editable shapes, notes on every slide, and zero estimated layout issues.
- Confirmed embedded source hyperlinks use HTTPS. This checks their presence in the file, not remote availability.
- Inspected the shape-based contact sheet and saved it as `slides/route-my-ticket-preview.png`, linked from the README so it is available alongside the deck.
- Retried native LibreOffice PDF conversion, including the permitted escalated command. It exited with code 1 and a read-only dconf runtime-path error; no native render was produced. A memory-settings-backend retry also failed. The saved preview remains an approximation rather than native rendering evidence.

## 2026-12-01 — README architecture image

- Confirmed that the README includes installation, separate backend/frontend startup commands, and local app/API URLs.
- Added `docs/images/architecture.png` and its scalable SVG source, embedded in the README. The diagram follows the configured Vite proxy, FastAPI request validation, shared in-process Laya CPU model, JSON response, and model-weight cache.
- Kept the existing distinction between implemented architecture and the still-unverified real-model execution.

## 2026-12-01 — Expand the slides served inside the app

- Confirmed the user's report in the running portal: `/slides/` still served five slides while the separate PowerPoint held the expanded overview.
- Expanded `slides/index.html` to 17 slides covering generative-model and agent categories, the same ticket across ChatGPT/Claude/Codex and bounded judgments, output contracts, question types, Jev/Laya/OpenJev differences, pros and cons, practical uses, edge cases, probability calibration, integration concerns, and the live demo.
- Identified `razorback16/openjev` explicitly because multiple independent projects share the name. Checked model descriptions and limitations against primary TypeSafe, Cloudflare, OpenAI, Anthropic, Laya, and OpenJev sources; linked sources within the slides. Kept checkpoint-specific limitations separate from project-wide capabilities and did not add benchmark or inference claims.
- Corrected the live-demo link to use the frontend's current origin when served through the portal; backend/direct-file viewing retains the README's default port 5173.
- Verified the updated deck through the actual running portal at `http://127.0.0.1:5187/slides/?v=expanded-17`: all 17 slides, counters, first/last controls, arrow/Home/End/PageUp/PageDown navigation, and the port-5187 demo link passed. No page runtime errors were observed. All desktop slides fit at 1280×900; no slide had horizontal page overflow at 390×844.
- Print-mode checks showed all 17 sections without clipping. Browser PDF export produced 17 A4 landscape pages, confirmed with `pdfinfo`; visually inspected the comparison and edge-case pages. Saved the matching export as `slides/route-my-ticket-expanded.pdf`.
- Updated the README and presenter guide to identify the current 17-slide browser deck and PDF, the earlier 14-slide PowerPoint, and the original short PDF. An existing browser tab may need a hard refresh or the versioned URL to avoid displaying the old deck.
- No new test suite was added for this static teaching content; verification used the real browser, print export, JavaScript syntax check, and whitespace check. These checks do not establish classification quality or real-model inference.
- Independent review found one demo-link fallback mismatch with the README's default frontend port. Restored the default 5173 fallback and verified both the portal's current-origin link on 5187 and the fallback when viewing through backend port 8000. No other actionable findings were reported. Regenerated the matching PDF after the correction.

## 2026-12-08 — Sync the in-app slides with the decision-models PowerPoint

- Replaced the 17 slides in `slides/index.html` with the 21 slides of `slides/route-my-ticket-decision-models(2).pptx`. Copied the slide text and source links from the PowerPoint; added no new model outputs or speed numbers. Kept the existing styles, navigation script, and demo-link logic; added small CSS for fact lists, bullets, a five-step pipeline, and code blocks.
- Verified in Chrome via Playwright with `file://`: all 21 slides fit at 1280×900 with no vertical or horizontal overflow; no horizontal overflow at 390×844; no page errors.
- Regenerated `slides/route-my-ticket-expanded.pdf` from the print layout: 21 A4 landscape pages (`pdfinfo`). Spot-checked the code and request/response pages visually.
- Updated the README and presenter guide: slide counts, versioned URL, and the per-slide presenter table for the new 21-slide order.
- Not verified through the running portal at `/slides/`. These checks do not establish real-model inference.

## 2026-12-11 — Labeled routing cases

Added nine hand-labeled support tickets to the playground. The case picker fills the editable form and explains the expected team. The comparison panel submits the same tickets through the classify API and preserves completed rows if a request fails.

The pinned CPU model test passed offline. TypeScript, the production build with Vite environment-file loading disabled, and the form and API unit checks passed. Chrome checks against built assets and intercepted responses covered case selection, editing, mismatches, batch recovery, and the expanded panel at 390px. Local server sockets were unavailable, including on retry, so the full browser integration check remains open. See the December 11 entry in `docs/demo-observations.md` for the model results.

## 2026-12-11 — Title and screenshot input

The ticket form accepts a title, a description, and editable text extracted locally from a PNG or JPEG. The backend accepts any nonblank combination. English screenshot extraction requires the Tesseract CLI and English language data.

Verified the production build with environment-file loading disabled, TypeScript, form and response tests, and mobile Chrome interactions against fixture responses. Backend checks exercised every combination of text fields, decoded PNG and JPEG pixels, and covered empty extraction and a missing OCR engine. In-process FastAPI requests verified upload errors and routed title-only, description-only, reviewed-text-only, and combined requests through the real cached CPU model. The pinned checkpoint test also passed. Two live OCR tests skipped because Tesseract was unavailable. The package host failed DNS resolution on retry, so a real screenshot-to-model run remains pending.

## 2026-12-11 — Second OCR reading and original-image review

Added the optional local RapidOCR reader, comparison of its transcript with Tesseract, an original-size screenshot preview, and manual transcription after an OCR failure. The classifier receives the reviewed text.

Verified real PNG and JPEG extraction with Tesseract. An in-process FastAPI run read “Download receipt failed 404” from a PNG and passed that text to the real Laya model, which selected Technical. Browser checks with fixture responses exercised conflicting readings, the original-size image at 390px, manual additions, image replacement, and removal. The backend screenshot and adapter suite passed 16 tests and skipped the real RapidOCR test. Package installation returned no installable RapidOCR version in this environment. The fallback and agreement logic were exercised with controlled reader outputs.

## 2026-12-11 — Finish the OCR fallback

- Installed the `ocr` extra; RapidOCR is now available locally. The real RapidOCR fallback test, previously skipped, passed.
- Added HTTP tests for `/api/screenshot-text`: 415 `invalid_format`, 413 `image_too_large` on a 5 MiB + 1 byte body, 422 `invalid_image`, the success shape, and title + screenshot text combined for the predictor.
- Added client tests for `screenshotMime`, `extractScreenshot` (field filtering, server error message, non-JSON fallback, blank text), and object payloads to `classifyTicket`.
- Added browser tests for AE2 (unreadable screenshot keeps the typed title; manual screenshot text) and rejection of a GIF without an upload.
- Fixed `frontend/tests/demo.spec.ts`: the JSON import now has `with { type: 'json' }`. Without it Playwright found no tests.
- Results: backend `pytest` 24 passed; `npm run build`, `test:form`, `test:api` (21) passed; `test:e2e` 13 passed; `test:real` 2 passed against the real backend and cached model, including screenshot → OCR → Laya.
- Port 5173 was held by an unrelated local app, so Playwright ran through a temporary config on port 5199. With the default config, `reuseExistingServer` silently reuses whatever answers on 5173.
- A direct request with a generated PNG returned `{"text":"Download receipt failed 404","engine":"Tesseract","comparison":"agree"}`.

## 2026-12-12 — Verify the independent OCR fallback

- The fallback regression now removes Tesseract from the executable search path and runs the real subprocess calls. A separately installed backend wheel also read the generated PNG using RapidOCR alone, with the existing Python dependencies.
- The real browser test edits the extracted code and checks the exact classification payload. Playwright now starts its own frontend on port 5199 to avoid reusing an unrelated application.
- All 24 backend tests passed using a temporary event-loop polling workaround for the restricted test environment. The separate cached-model test, frontend build, form test and 21 API checks passed.
- At a 390-pixel viewport, the connected browser sent a generated PNG to RapidOCR through an in-process FastAPI transport. It submitted the corrected screenshot text alone and displayed the real model’s Technical result. A separate controlled failure checked manual transcription and title preservation after replacing an in-flight upload.
- The local Vite and Uvicorn listeners could not bind even after an approved retry. Playwright discovered all 15 tests. The last full run through the development proxy is recorded above.
