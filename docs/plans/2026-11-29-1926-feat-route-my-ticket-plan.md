---
title: Route My Ticket - Plan
type: feat
date: 2026-11-29
topic: route-my-ticket
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-brainstorm
execution: code
---

# Route My Ticket - Plan

## Goal Capsule

- **Objective:** Help frontend developers understand and demonstrate a complete UI-to-backend-to-AI request.
- **Means:** A ticket-routing UI backed by a local Laya model (KTD1-KTD3), accompanied by five teaching slides (R10).
- **Product authority:** The Product Contract captures the agreed simple demo, its audience, and the requested slides.
- **Execution profile:** One local application delivered in a single development branch; U1-U6 are implementation steps, not separate services or PRs.
- **Completion authority:** The implementer verifies the app and presentation; publishing and remote repository setup are separate user choices.
- **Stop conditions:** If the chosen model cannot load or return the required probabilities, report that evidence before substituting another model.

---

## Product Contract

### Summary

Build Route My Ticket, a small interactive demonstration of a Jev alternative for frontend developers moving into full stack.
A learner enters a support message, sends it through a backend to Laya, and sees a suggested team with probabilities.
Five short slides explain the concept and trace the same request.

### Problem Frame

Frontend developers learning full stack need a concrete example of how a UI communicates with a backend and how that backend integrates an AI model.
The demonstration should make those responsibilities visible without requiring prior machine-learning knowledge.

### Requirements

**Interactive demonstration**

- R1. Provide a single responsive screen where a learner can enter and classify a support message.
- R2. Use Laya, one of the alternatives in the supplied DataCamp article, to choose Billing, Technical, or Sales.
- R3. Display the selected team and the probability assigned to each allowed team.
- R4. Include sample messages that learners can load, edit, and submit.
- R5. Show clear feedback for empty input, a running request, successful results, and failed requests.
- R6. Ensure a displayed result belongs to the submitted message rather than to a later edit.
- R7. Run real model inference for the demonstration and identify the model used.
- R8. Clearly report input that exceeds the supported model context rather than silently ignoring part of it.

**Teaching and presentation**

- R9. Explain the browser, backend, and model responsibilities using plain language and the same example shown in the app.
- R10. Prepare five concise slides covering the concept, practical uses, application flow, demo, and limitations.
- R11. Document local setup and a short presenter walkthrough that another developer can follow.
- R12. Describe probability as a model estimate rather than a guarantee that the prediction is correct.

### Key Decisions

- **Teach one decision first.** Team routing gives learners a complete request-and-response example with three understandable outcomes. Governs R1, R2, R3.
- **Use an alternative from the supplied article.** Laya provides a focused example of typed AI decisions. Governs R2, R7.
- **Keep the language accessible to frontend developers.** The project explains backend responsibilities through a familiar form submission. Governs R9, R10, R11.

### Acceptance Examples

- AE1. **Covers R1, R2, R3, R7.** Given a running model and a ticket, when the learner classifies it, the UI displays the actual selected team and all three model probabilities; the displayed team is not hard-coded from the example.
- AE2. **Covers R4, R5.** Loading a sample fills the editable input; whitespace-only input shows a validation message without invoking the model.
- AE3. **Covers R5.** If the backend cannot complete a request, show a plain error and let the learner make another attempt.
- AE4. **Covers R6.** If the learner edits the ticket after seeing a result, clear the previous result; a result arriving for an older input must not be presented as the current answer.
- AE5. **Covers R8.** If the fully constructed model input exceeds its context window, explain that the message must be shortened and display no partial prediction.
- AE6. **Covers R9, R10, R11, R12.** A presenter can use the five slides and local app to trace one request and explain why its highest probability does not prove correctness.

### Success Criteria

A frontend developer can identify which part captures input, validates a request, runs inference, and renders a response after the walkthrough.
The local demonstration returns genuine predictions for at least one original ticket beyond the included samples.
Setup, errors, and model limitations are described clearly enough to present without inventing behavior or measured performance.

### Scope Boundaries

The first version is a local teaching demonstration using sample or invented text.
Authentication, saved tickets, external help-desk actions, custom model training, and comparisons across running models are outside this version.
Urgency and yes/no questions are examples for the slides rather than additional interactive controls.

### Dependencies and Assumptions

- The presenter can install Python and Node dependencies and download the chosen model weights before the session.
- CPU inference is the baseline; actual readiness, memory use, and latency will be checked during implementation.
- English ticket routing is the initial demonstration; multilingual capability is discussed only as supported by the chosen checkpoint's documentation.
- The category set is intentionally restricted, so an unrelated message can still receive a best-match category.

### Sources

- [DataCamp: alternatives requested by the user](https://www.datacamp.com/blog/top-open-source-jev-alternatives).
- [Laya repository and current usage](https://github.com/NandhaKishorM/laya).

---

## Planning Contract

**Product Contract preservation:** Product Contract unchanged.

### Assumptions

This plan targets a local English-language demonstration for one presenter.
React is assumed familiar to the audience; Python is introduced only where the model integration needs it.
The expected slides are a small browser-viewable deck with speaker notes; an editable PowerPoint export can be added if requested.
Actual latency, model download size, and classification quality are implementation measurements rather than promises.

### Key Technical Decisions

- KTD1. **React, TypeScript, Vite, and plain CSS for the UI.** Use native form controls, component state, and browser fetch; this keeps the frontend recognizable without adding state, form, or chart libraries. Implements R1, R3-R6 and R9. [Vite guide](https://vite.dev/guide/).
- KTD2. **One FastAPI backend runs the Python model locally.** Load one model in application lifespan and use a synchronous prediction route so blocking inference runs outside the async event loop. One server worker and a small lock around shared inference keep model ownership simple; there is no job service. The lock limits concurrent predictions and can be revisited only if the demo becomes a multi-user service. Implements R2, R5 and R7. [Lifespan](https://fastapi.tiangolo.com/advanced/events/), [synchronous routes](https://fastapi.tiangolo.com/async/#path-operation-functions).
- KTD3. **Select Laya's classic text checkpoint explicitly.** Start with package version 0.5.7, model `convaiinnovations/laya`, CPU, and upstream reviewed revision `55cf4c4ebb4ebe31b2550e8bdf3bd21b99753851`. A bare Agent now selects a different engine; do not rely on that default. Use an isolated Python 3.12 environment and lock the complete dependency set after the real-model check. This version and revision are source-verified starting points, not a tested local installation. Implements R2 and R7. [Manifest](https://github.com/NandhaKishorM/laya/blob/main/pyproject.toml), [model loading](https://github.com/NandhaKishorM/laya/blob/main/laya/agent.py), [reviewed revisions](https://github.com/NandhaKishorM/laya/blob/main/laya/revisions.py).
- KTD4. **Keep one fixed question on the server.** The question asks which team owns the ticket; criteria describe Billing as payments/refunds, Technical as bugs/outages, and Sales as pricing/purchases. The browser supplies only the message, making the trusted backend's responsibility easy to explain. Implements R2 and R9.
- KTD5. **Expose option probabilities without renaming other scores.** Use the selected choice and the three values in Laya's `probabilities` mapping. Laya's `confidence` and `answer_confidence` are different measures; do not substitute them for a category probability. Reject malformed model output rather than inventing missing values. Implements R3 and R12. [Runtime output](https://github.com/NandhaKishorM/laya/blob/main/laya/agent.py).
- KTD6. **One input snapshot per request.** Disable input, sample selection, reset, and repeated submission while classification runs; clear results whenever the input changes afterward. This satisfies R6 without a cancellation framework.
- KTD7. **Use a development proxy and explicit JSON boundary.** Browser calls relative `/api` URLs; Vite forwards them to FastAPI with the prefix preserved. Run both servers locally on loopback. The development proxy is not a deployment solution. Implements R5 and R9. [Vite proxy](https://vite.dev/config/server-options.html#server-proxy).
- KTD8. **Separate model checks from ordinary UI/API tests.** Inject the model loader as well as the route dependency so ordinary tests never download weights through lifespan. API tests use a small fake; browser interaction tests intercept API responses; a separately selected real-model check proves the actual integration. Implements R5-R8. [FastAPI dependency overrides](https://fastapi.tiangolo.com/advanced/testing-dependencies/).

### UI Specification

The page title is **Route My Ticket**, followed by “See how an AI model chooses the right support team.”
Use a single page with a ticket form and result panel; show them side by side on a wide screen and stacked on a narrow screen.

| Region | Contents | Behavior |
| --- | --- | --- |
| Introduction | Title, one-sentence purpose, “Powered by Laya” | Establishes the task before the learner enters text |
| Sample messages | Billing, Technical, Sales, and Mixed example buttons | Loads editable text without submitting it |
| Ticket form | Labeled multiline input, Classify button, Clear button | Submit only nonempty trimmed text; preserve text on failure |
| Result | Suggested team and three labeled probability bars | Show numeric percentages as well as bar length |
| Request feedback | Loading label or plain error | Announce updates through an accessible status region |
| Learning note | “Browser sends the message. Backend calls Laya. Browser displays the answer.” | Explain the same request the learner just performed |

The result panel begins with “Your result will appear here.”
While submitting, use “Classifying…” and a visible busy state.
On success, keep probabilities in the fixed Billing, Technical, Sales order so learners can compare runs.
Show model ID and measured inference time as secondary result details, with probability explained as an estimate.
On a failed request, keep the ticket and show an actionable message near the form.

Use semantic labels, keyboard-operable buttons, visible focus, and text rather than color alone.
Use CSS bars instead of a chart dependency.
Do not use a chatbot layout: this interface submits one question and renders one structured answer.

### Sample Messages and Presenter Expectations

These labels are teaching expectations for evaluation, not hard-coded results or guaranteed model behavior.

| Sample | Message | Intended discussion |
| --- | --- | --- |
| Billing | “I was charged twice for my subscription. Please refund the duplicate payment.” | A payment/refund request should favor Billing |
| Technical | “The app crashes whenever I upload a PDF.” | A product failure should favor Technical |
| Sales | “Can you share pricing for a team of 25 people?” | A purchasing question should favor Sales |
| Mixed | “I want to upgrade, but checkout keeps failing.” | Multiple teams may be plausible; compare the full distribution |
| Unfamiliar | “What will the weather be tomorrow?” | A fixed choice set still forces a best match; probability is not proof of relevance |

### High-Level Technical Design

**Components and data flow**

```mermaid
flowchart TB
    B["React form and result panel"]
    P["Vite development proxy"]
    A["FastAPI: validate and shape responses"]
    M["Laya: classic CPU text model"]
    C["Local downloaded model cache"]
    B -->|"POST /api/classify with message"| P
    P --> A
    A -->|"Fixed team question"| M
    C -->|"Load once at backend startup"| M
    M -->|"Choice and probabilities"| A
    A -->|"Validated JSON response"| P
    P -->|"Render team and probability bars"| B
```

Model download happens during preparation, before the live session.
The backend does not accept requests until model initialization succeeds.
If loading fails, startup reports the problem; the UI sees the unavailable backend as a request error.

**Request sequence**

```mermaid
sequenceDiagram
    actor Learner
    participant UI as React UI
    participant API as FastAPI
    participant Model as Laya
    Learner->>UI: Enter or load a ticket
    Learner->>UI: Click Classify
    UI->>UI: Validate and freeze submitted input
    UI->>API: POST /api/classify
    API->>API: Validate message
    API->>Model: Predict fixed team choice
    Model-->>API: Answer, probabilities, usage
    alt Model processed complete input
        API-->>UI: Selected team and probabilities
        UI-->>Learner: Result and measured inference time
    else Input was truncated or inference failed
        API-->>UI: Structured error
        UI-->>Learner: Explanation and editable ticket
    end
```

**UI states**

```mermaid
stateDiagram-v2
    [*] --> Empty
    Empty --> Editing: Type or load sample
    Editing --> Submitting: Submit valid input
    Editing --> Empty: Clear
    Submitting --> Result: Successful response
    Submitting --> Error: Request fails
    Result --> Editing: Edit or load sample
    Result --> Submitting: Classify unchanged input again
    Result --> Empty: Clear
    Error --> Editing: Edit or load sample
    Error --> Submitting: Retry unchanged input
    Error --> Empty: Clear
```

Empty input remains a local validation error and never enters Submitting.
Input controls stay disabled only in Submitting; both success and failure release them.

### API Contract

These fields define the planned app boundary; they are not a promise of Laya's raw wire format.
The backend translates Laya output into this small response.

**POST `/api/classify`**

Request: one required string field, `message`.
Trim surrounding whitespace; reject missing, non-string, or whitespace-only input with HTTP 422.
A successful response uses the fields below.

| Field | Meaning | Constraint |
| --- | --- | --- |
| `team` | Selected category ID | One of `billing`, `technical`, `sales` |
| `probabilities` | Model probability for each category ID | Exactly the three configured categories, with finite values from 0 to 1 |
| `inference_ms` | Time spent in the model prediction | Nonnegative; excludes download, initialization, lock wait, and browser/network time |
| `model_id` | Checkpoint used for this prediction | Explicitly selected classic checkpoint |
| `model_revision` | Resolved weight revision | Actual loaded revision, not an unverified default string |

Check that the selected label belongs to the configured set and the probability distribution sums to approximately one within floating-point tolerance.
Do not silently normalize or manufacture values to make invalid output pass.

Inspect Laya's `usage.truncated` metadata before returning success.
If the state was truncated, discard the prediction and return HTTP 422 with code `input_too_long` and a shortening instruction.
A character counter alone is insufficient because the question and answer options also consume model context.

Use a small error body with `error.code` and `error.message`.
Normalize framework validation responses to this shape rather than exposing raw Pydantic error arrays.
Inference exceptions or invalid model output return HTTP 500 with a generic `prediction_failed` message; technical details go to local server logs.
The frontend handles non-2xx responses and a disconnected backend without losing the ticket.

**GET `/api/health`**

Return HTTP 200 with readiness, model ID, and resolved revision after successful startup.
This supports setup verification; a dynamic status dashboard is unnecessary for the teaching screen.
Before the backend binds successfully, connection failure is expected rather than a separate “loading” response.

### Dependencies and Setup Decisions

Use Node 22.12+ and an isolated Python 3.12 environment.
The current workstation's Node 22.23.4 satisfies Vite's documented threshold; Python 3.12 availability is an implementation prerequisite because the current default Python is 3.13.
Resolve compatible frontend and backend dependencies in U1, record exact versions in lockfiles, and document the tested runtime versions.
Avoid installing into the workstation's global Python environment.

Frontend runtime dependencies are React and React DOM; Vite and TypeScript are development tooling.
Use Playwright for the browser checks, and pytest plus FastAPI's TestClient dependencies for API checks.
Backend runtime dependencies are FastAPI, its server, and Laya's required model runtime.
The selected classic runtime does not imply Laya's package omits dependencies associated with its newer engine.

Weights are downloaded once into a documented local cache.
Network access is needed for the initial package/model downloads; cached operation must be checked before claiming that the presentation can run offline.
Use one server worker to avoid loading multiple copies of the weights.

### Planned File Layout

All paths below are relative to the new project folder.
Except for this plan and the initial README, these are proposed files to create during implementation.

| Area | Planned files | Responsibility |
| --- | --- | --- |
| Project guide | `README.md`, `.gitignore` | Setup, local URLs, verification, and generated-file exclusions |
| Backend package | `backend/pyproject.toml`, `backend/requirements.lock` | Runtime and test dependency declarations with tested pins |
| Model boundary | `backend/app/model.py` | Fixed question, explicit loading, inference, output validation |
| API boundary | `backend/app/main.py`, `backend/app/schemas.py` | Lifespan, dependency injection, validation, HTTP routes |
| Backend checks | `backend/tests/test_model.py`, `backend/tests/test_api.py` | Model output mapping and request/response behavior |
| Real inference proof | `backend/tests/test_real_model.py` | Explicitly selected genuine CPU/model check |
| Frontend setup | `frontend/package.json`, `frontend/package-lock.json`, `frontend/vite.config.ts`, `frontend/tsconfig.json`, `frontend/index.html` | React/Vite setup, local proxy, browser scripts |
| Screen | `frontend/src/main.tsx`, `frontend/src/App.tsx`, `frontend/src/styles.css` | Form, examples, state transitions, result rendering |
| Browser/API boundary | `frontend/src/api.ts` | Typed request/response data and fetch error mapping |
| Browser checks | `frontend/playwright.config.ts`, `frontend/tests/demo.spec.ts`, `frontend/tests/real-demo.spec.ts` | Interaction tests and separately selected real integration |
| Presentation | `slides/index.html`, `docs/presenter-guide.md` | Five slides and a matching live-demo script |
| Measured observations | `docs/demo-observations.md` | Actual model/version/hardware, sample outputs, startup and warm inference notes |

Package marker files and TypeScript tooling support files can follow the standard scaffolds without creating separate implementation units.

### Risks and Decisions

- **Model compatibility:** The reviewed revision is published upstream, but its availability and package compatibility have not been validated locally. Prove that first in U1; do not replace real inference with canned predictions.
- **Startup and hardware:** Model preparation may take longer than the live demo permits. Finish preparation beforehand and record the measured outcome; do not repeat upstream GPU latency claims as CPU results.
- **Forced categories:** Unrelated or ambiguous tickets still receive one of the fixed teams. Teach this with the unfamiliar/mixed examples rather than adding an unvalidated confidence threshold or automatic external action.
- **Local-demo ceiling:** Public hosting, durable storage, authentication, queues, automatic retries, and model switching add work unrelated to the first lesson. Reconsider them if the project is explicitly expanded beyond a local presenter demo.

### Implementation-Time Checks

Confirm Python 3.12 and compatible CPU packages are available; record any environment constraint before changing the runtime target.
Confirm the reviewed model snapshot loads with the locked package and exposes the expected classic output fields.
Confirm truncation metadata is present and test its behavior on the fully constructed question.
Measure model loading and warm inference on the actual presentation machine.
Resolve visual spacing and exact copy during UI implementation; the page regions and behavioral rules above govern the result.

---

## Implementation Units

### U1. Establish genuine local inference

**Goal:** Prove the selected Laya model runs before building a UI around it.

**Requirements:** R2, R7, R8; KTD3 and KTD5.

**Dependencies:** None.

**Files:** `backend/pyproject.toml`, `backend/requirements.lock`, `backend/app/model.py`, `backend/tests/test_model.py`, `backend/tests/test_real_model.py`, `.gitignore`.

**Approach:**
1. Set up the isolated runtime and record exact working package pins.
2. Load the explicit classic checkpoint/revision on CPU; implement the fixed question and small output translation.
3. Make initialization injectable and handle truncation and invalid model output at this boundary.
4. Run the separately selected real inference check and retain actual model identity and outputs.

**Patterns to follow:** Current Laya classic Agent API and reviewed-revision registry from KTD3; keep one direct integration without a provider interface.

**Test scenarios:**
1. A fake classic response maps the selected label and each probability without using another confidence field.
2. A missing category, out-of-range probability, or unexpected label is rejected instead of repaired.
3. Covers AE5. Truncation metadata causes an input-too-long result rather than a successful partial answer.
4. Covers AE1. A real CPU-loaded model returns finite three-option distributions for a sample and an original message; this check invokes the real predictor.

**Test seam:** `test_model.py` proves translation and failure handling with small fakes; `test_real_model.py` proves actual loading and inference but does not establish general model accuracy.

**Verification:** Capture a genuine response and resolved revision; pause downstream integration if the required model cannot run.

### U2. Expose the backend API

**Goal:** Give the browser one validated request/response boundary.

**Requirements:** R2, R3, R5, R7, R8; KTD2, KTD4, KTD7 and KTD8.

**Dependencies:** U1.

**Files:** `backend/app/main.py`, `backend/app/schemas.py`, `backend/tests/test_api.py`.

**Approach:**
1. Create the app factory and lifespan-owned model instance with a replaceable loader for tests.
2. Implement the classify and health routes from the API Contract.
3. Serialize calls to the shared predictor with the small inference lock and map known failures to the documented errors.
4. Keep message contents out of ordinary logs; use server-side exception details for diagnosis.

**Patterns to follow:** FastAPI lifespan, synchronous routes, and documented testing overrides.

**Test scenarios:**
1. Covers AE1. A valid message reaches the fake predictor and returns the configured app response fields.
2. Covers AE2. Missing, numeric, empty, and whitespace-only messages receive normalized HTTP 422 errors without inference.
3. Covers AE3. A predictor exception returns the documented generic error and a subsequent request can succeed.
4. Covers AE5. A truncation result returns the input-too-long code with no partial prediction.
5. Opening and closing a test app uses its fake loader and never downloads real model weights.
6. Successful startup loads the model once; multiple requests reuse it, and health reports its actual identity.

**Test seam:** Request tests prove HTTP behavior and lifecycle wiring; the separately selected real checks remain necessary for model compatibility.

**Verification:** Valid and invalid requests match the contract, and ordinary tests run without model downloads.

### U3. Build the interactive screen

**Goal:** Let a learner enter a ticket and understand its classification.

**Requirements:** R1, R3-R6, R9 and R12; KTD1 and KTD6.

**Dependencies:** U2 defines the contract; browser tests can use intercepted responses.

**Files:** `frontend/package.json`, `frontend/package-lock.json`, `frontend/vite.config.ts`, `frontend/tsconfig.json`, `frontend/index.html`, `frontend/src/main.tsx`, `frontend/src/App.tsx`, `frontend/src/styles.css`, `frontend/src/api.ts`, `frontend/playwright.config.ts`, `frontend/tests/demo.spec.ts`.

**Approach:**
1. Scaffold the React TypeScript screen and the development proxy.
2. Build the specified regions with a controlled input, native form submission, and fixed sample messages.
3. Implement the UI states and input snapshot rule; render numeric probability bars from response values.
4. Make loading, result, and errors accessible, then check the stacked layout on a narrow viewport.

**Patterns to follow:** Native React state and browser fetch; semantic forms and CSS bars.

**Test scenarios:**
1. Covers AE2. Loading a sample fills the textarea; whitespace input does not issue a classify request.
2. Covers AE1. An intercepted response renders the returned team and all three numeric probabilities.
3. Covers AE4. All input-changing controls are disabled while pending; editing after success clears the old result.
4. Covers AE3. Network and API failures preserve the message, release controls, and allow a successful retry.
5. Covers AE5. The too-long error asks the learner to shorten the message and shows no result.
6. Labels, focus, status updates, and result values remain usable by keyboard and at a narrow viewport.

**Test seam:** Browser interception verifies UI behavior; it deliberately does not prove backend or model execution.

**Verification:** The screen is usable at desktop and mobile widths, type-checks successfully, and all result values come from the response.

### U4. Verify the complete request journey

**Goal:** Demonstrate that the actual UI reaches the backend and model.

**Requirements:** R1-R3, R5-R8; AE1, AE3 and AE4.

**Dependencies:** U1-U3.

**Files:** `frontend/tests/real-demo.spec.ts`, `frontend/playwright.config.ts`, `frontend/package.json`, `docs/demo-observations.md`.

**Approach:**
1. Add an explicitly selected browser check that uses the real running backend and cached model, with no request interception.
2. Submit a sample and an original edited message, then compare the response fields with the displayed result.
3. Record actual machine/runtime/model identity and observed startup and warm inference times.
4. Exercise an unavailable backend and recover after restarting it using the same ticket.

**Test scenarios:**
1. Covers AE1. A browser submission reaches the real classify route and displays the team/probabilities returned by actual inference.
2. Covers AE4. Editing and resubmitting a previous ticket replaces its result with the new response.
3. Covers AE3. An unavailable backend produces an understandable error; restoring it permits a new request.
4. Repeated successful submissions reuse the already loaded model rather than downloading or initializing per request.

**Test seam:** This proves the integrated path on the tested machine; sample outputs remain observations rather than a universal accuracy claim.

**Verification:** Preserve the real-run record and clearly distinguish these checks from the fast intercepted browser suite.

### U5. Prepare the five teaching slides

**Goal:** Give the presenter a short explanation that matches the working app.

**Requirements:** R9, R10 and R12; AE6.

**Dependencies:** U3 for screenshots and U4 for any measured result shown.

**Files:** `slides/index.html`, `docs/presenter-guide.md`.

**Approach:** Build five static browser-viewable slides with simple previous/next controls, keyboard navigation, and a print layout. Use a real screenshot or result only after the app exists. Keep speaking notes in the presenter guide. The slide content is specified in Presentation Content below.

**Patterns to follow:** Short plain-language explanations, one main idea per slide, and the same category labels used by the app.

**Test expectation:** No unit tests for slide copy or static styling; manually verify all five slides, keyboard controls, print layout, and source links.

**Verification:** A presenter can explain the request path without introducing an endpoint, feature, or performance result the app does not have.

### U6. Document and rehearse the local demo

**Goal:** Let another frontend developer set up and present the project.

**Requirements:** R9-R12; AE6.

**Dependencies:** U1-U5.

**Files:** `README.md`, `docs/presenter-guide.md`, `docs/demo-observations.md`.

**Approach:**
1. Replace the planning-only README with tested setup instructions, frontend/backend start instructions, URLs, and verification commands.
2. Document first-run download preparation, subsequent cached startup, tested package/runtime versions, and common setup errors.
3. Rehearse the sample, edited message, mixed message, and backend-failure demonstrations alongside the slides.
4. Explain where validation happens and how native fetch connects to the Python backend.

**Patterns to follow:** Commands tested from the project root and examples matching the actual UI.

**Test expectation:** No automated tests for prose; follow the setup steps in a fresh environment and manually rehearse AE6.

**Verification:** The README's commands match the created scripts, the walkthrough uses genuine outputs, and the five slides open locally.

---

## Verification Contract

These are proposed verification entry points to create during implementation, not commands that already exist or were run while planning.

| Check | Planned entry point | What it proves | Required point |
| --- | --- | --- | --- |
| Backend behavior | `python -m pytest` from `backend/`, excluding explicitly marked real-model checks by default | Output mapping, input validation, lifecycle and error handling | U1-U2 |
| Genuine model | `python -m pytest -m real_model` from `backend/`, with selection configured explicitly | Real checkpoint loads and answers on CPU | U1 before UI investment |
| Frontend type/build | `npm run build` from `frontend/` | TypeScript checking and Vite compilation | U3 |
| Browser interactions | `npm run test:e2e` from `frontend/` | Form, loading, errors, result rendering and stale-result behavior with intercepted responses | U3 |
| Integrated browser | `npm run test:real` from `frontend/`, with both local servers prepared | Browser-to-backend-to-model path without interception | U4 |
| Presentation | Open `slides/index.html` and follow `docs/presenter-guide.md` | Five usable slides and an accurate demonstration | U5-U6 |

Keep fast tests independent of internet access and model caches.
Configure the default and real-model selections so real checks are not accidentally skipped by combining contradictory marker filters.
The browser suite must similarly keep intercepted tests separate from the explicitly selected real suite.
The final verification record identifies what ran, where it ran, and which checks required the real model.
No latency or accuracy target is imposed before the actual hardware is measured.

---

## Definition of Done

- Every R1-R12 requirement is covered by the implementation and the relevant acceptance examples.
- U1 proves the pinned model loads and predicts; unresolved model compatibility is not hidden behind fake outputs.
- U2's API and fast test suite satisfy the request, response, lifecycle, and error contracts.
- U3's UI has the specified regions, responsive layout, accessible controls, and complete state behavior.
- U4 proves the real browser/backend/model path and records actual observations.
- U5 supplies five readable slides that match the app and distinguish capabilities from measured results.
- U6 supplies tested local setup instructions and a rehearsed presenter guide.
- Abandoned experiments, unused dependencies, fake production predictors, and generated caches are absent from the final source.
- The project can be demonstrated from its own directory without editing unrelated workspace projects.

---

## Appendix

### Presentation Content

**Slide 1: AI can choose an answer**

Explain: “Some applications need a decision: which team should handle this ticket?”
Jev-style decision models return one of a defined set of answers with probabilities.
Introduce Laya as the open-source alternative used in this demonstration, not as the proprietary Jev model.
Speaker cue: connect the choice to the familiar result of a form submission.

**Slide 2: Where this can help**

Show three possible applications: routing support messages, deciding which agent tool to try, and prioritizing requests.
Identify ticket routing as the implemented example; the others are possible applications rather than shipped features.
Speaker cue: distinguish suggested decisions from executing external actions.

**Slide 3: Follow one request**

Show browser → backend → model → backend → browser.
Browser collects input and renders results; backend validates input and owns model access; Laya scores the allowed teams.
Speaker cue: open the Network tab and connect the visible request to the UI action.

**Slide 4: Try the live demo**

Load the duplicate-charge message and click Classify.
Edit it into a technical problem and run it again.
Show the selected team and the three actual probabilities; invite one original message from the audience.
Speaker cue: describe the real output, even when the model makes an unexpected choice.

**Slide 5: What frontend developers learned**

Recap JSON requests/responses, backend validation, dependency integration, and loading/error/result states.
Explain that probability is not a guarantee, a restricted category set can still produce a wrong answer, and warm inference time differs from first startup.
Speaker cue: ask a learner to point out which responsibilities belong in the UI and which belong in the backend.

### Research Notes

The supplied article establishes the allowed candidate set, but the current upstream Laya API has evolved.
KTD3 deliberately selects the classic encoder rather than silently inheriting the newer default.
Current source behavior and documentation support the design; package installation, model artifact availability, and predictions have not been executed during planning.
External research shaped KTD2, KTD3, KTD5, KTD7 and KTD8.
