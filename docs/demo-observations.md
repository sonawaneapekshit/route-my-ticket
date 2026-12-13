# Demo observations

Recorded 2026-11-29. These observations separate checks of our code from evidence of actual model inference.

## Environment

- Project: one `route-my-ticket/` folder with `frontend/` and `backend/` children.
- Node: 22.23.4; npm: 10.9.9.
- Python available for source checks: 3.13.12. The plan's preferred Python 3.12 was not available on PATH.
- Selected model: classic `convaiinnovations/laya`, CPU, revision `55cf4c4ebb4ebe31b2550e8bdf3bd21b99753851`.
- The model ID and revision above describe the loader configuration. They are not a claim that weights were loaded.

## Completed checks

- Four standard-library model-adapter tests passed, including validation of malformed probabilities and explicit rejection of truncation. They use a fake model response.
- Python source compiled successfully. Compilation does not verify FastAPI runtime behavior.
- All five HTML slides were rendered in the browser. Next/previous and keyboard navigation, counters, desktop layout, and no horizontal overflow at 390px were checked.
- The print export contains five A4 landscape pages, confirmed by `pdfinfo`.

## Checks still requiring a normal local environment

- Installation of FastAPI, pytest, Laya, and their compatible dependency set.
- Loading the pinned model weights and confirming the resolved revision.
- The HTTP API tests and the real-model pytest check.
- A browser submission through the real running backend to Laya.
- Startup time, warm inference latency, memory use, and sample model outputs.
- A complete fresh-install rehearsal from the README.

The package hosts failed DNS resolution, and local server socket creation failed with `EPERM`, including permitted escalated retries. No live model output or latency number is recorded because no real model was run.

## 2026-12-01 — Resumed verification

- `cd frontend && npm run build`: passed TypeScript checking and the Vite production build.
- `cd frontend && npm run test:form`: one test passed; the rendered screen contains a labeled native form and submit control.
- `cd backend && .venv/bin/python -m unittest discover -s tests -p test_model.py`: all four model-adapter tests passed again.
- Seven browser interaction checks passed against the generated production JavaScript and CSS through the browser tool, with no page runtime errors. They covered sample submission and response rendering, blank validation without a request, disabled controls during inference, clearing a result after an edit, API failure and successful retry, network failure without losing input, truncated-input feedback, and the 390px layout with a focusable textbox.

For those browser checks, the build's JavaScript and CSS were embedded in its generated HTML and supplied through request interception at a synthetic test URL. API responses were intercepted fixtures. This exercised the built UI without a local listening server; it did not verify Vite's proxy, backend serving, or model inference. The same interaction scenarios are in `frontend/tests/demo.spec.ts` for normal local execution.

### Remaining blockers

- Backend installation was retried with `.venv/bin/python -m pip install --disable-pip-version-check --no-cache-dir -e '.[test]'` from `backend/`, including an escalated retry. DNS resolution still failed while fetching the setuptools build dependency, before the backend dependencies could be installed.
- The virtual environment still contains only pip, so pytest/API tests and the real-model check remain blocked. No weights were loaded and no genuine prediction was measured.
- `npm run test:e2e` could not start its configured Vite server, including an escalated retry. Running `npm run dev` directly confirmed `listen EPERM` on `127.0.0.1:5173`. The normal Playwright command therefore remains unverified despite the separate browser checks above.
- The real browser/backend/model integration and fresh-install rehearsal still require an environment that permits package downloads and local server sockets.

## 2026-12-01 — Response validation regression

An incomplete HTTP 200 response could crash the UI because the browser accepted it before rendering its missing inference time or revision. The browser now validates the full classification before displaying it; invalid responses use the existing error and retry flow.

- `cd frontend && npm run test:api`: passed the valid-response check and 15 malformed-response cases. Before the fix, 13 of those malformed responses were incorrectly accepted.
- Repeated the production build, form-rendering test, four model-adapter tests, and Python compilation: passed.
- Repeated the seven browser interaction checks against the rebuilt production assets, then checked the new incomplete-response scenario: all eight passed. The new check confirmed error feedback, retained message text, no partial prediction, successful retry, and no page runtime error.
- Focused independent code review: no findings.

These checks still use response fixtures and do not establish real model inference or remove the remaining environment blockers above.

## 2026-12-11 — Labeled case comparison

The cached CPU checkpoint passed `pytest -m real_model` offline. A separate run passed each message from `frontend/src/routing-cases.json` directly to `TicketModel.classify` using revision `55cf4c4ebb4ebe31b2550e8bdf3bd21b99753851`. The model matched all six single-request labels, two per team. For mixed cases the label follows the customer’s outstanding request.

| Mixed case | Expected team | Observed model choice |
| --- | --- | --- |
| Upgrade crash and duplicate charge | Billing | Technical |
| Broken receipt download | Technical | Billing |
| Upload limit and plan quote | Sales | Technical |

These nine invented tickets illustrate how wording affects routing. Measuring pilot accuracy requires a representative sample from the intended queue. The browser-to-model integration still awaits a passing `npm run test:real` in an environment that permits localhost servers.

## 2026-12-11 — Screenshot to model, end to end

`npm run test:real` passed both checks against the real backend (revision `55cf4c4ebb4ebe31b2550e8bdf3bd21b99753851`), with Tesseract and RapidOCR installed. A browser-drawn PNG reading “Download receipt failed 404” was extracted locally and routed by the real model. A direct request with a generated PNG returned the same words from both readers (`comparison: "agree"`). Only generated images were tested; real user screenshots may read worse.

## 2026-12-12 — RapidOCR alone

With Tesseract off the backend executable search path, a generated PNG produced “Download receipt failed 404” from RapidOCR. In Chrome the learner corrected the code to `403` and submitted the screenshot text alone. The pinned CPU model selected Technical and the browser displayed it. Localhost listeners were blocked during this run, so the browser requests and responses went through an in-process FastAPI transport. The December 11 run above exercised the live development proxy.
