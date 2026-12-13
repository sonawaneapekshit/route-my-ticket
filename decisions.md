# Design decisions

This file records the choices made for Route My Ticket, their alternatives, and why they fit a simple teaching app for frontend developers moving into full stack.

## One ticket, one decision

The first workflow chooses Billing, Technical, or Sales from a support message. A single decision makes the full request easy to follow. Urgency scoring, chat, and automatic external actions would introduce more concepts before the learner understands the first request.

## Laya as the Jev alternative

Laya is one of the projects in the supplied DataCamp article. Its explicit choices and probability distribution fit ticket routing. We will select the classic text checkpoint explicitly because the current package default selects a different engine. Local compatibility and predictions are checked before treating this integration as complete.

## React and TypeScript in the browser

React keeps the UI familiar to the audience. TypeScript describes the JSON boundary. Native forms, fetch, component state, and CSS are sufficient; extra form, chart, and global-state libraries would add concepts without helping this workflow.

## Python and FastAPI in the backend

The model's supported integration is in Python. A small FastAPI app keeps request validation and model ownership visible. A separate Node backend would add another process and hop without improving this lesson.

## Separate design rationale from work history

`decisions.md` explains what we chose and why. `logs.md` records what was actually done and verified, including failures and departures from the original plan. This keeps a decision's rationale readable after the implementation history grows.

## One project folder

The frontend and backend live in `route-my-ticket/frontend/` and `route-my-ticket/backend/`. Slides and documentation share that same root. Keeping the two runtimes in child folders avoids mixing Python dependencies with browser tooling while preserving one project to open, version, and share.

## CPU and an explicit model revision

The loader requests `convaiinnovations/laya` on CPU at the reviewed revision `55cf4c4ebb4ebe31b2550e8bdf3bd21b99753851`. CPU avoids requiring a GPU for the lesson. The explicit checkpoint avoids silently selecting Laya's newer default engine; the revision makes the intended weights reproducible. This does not establish that the snapshot is available or compatible: that still needs the real-model check.

## Load once in the backend

FastAPI lifespan owns one model instance for the process. Loading it on each request would confuse model startup with inference and make the demo unnecessarily slow. A synchronous route keeps the blocking model call out of the async event loop. A small lock serializes access to this shared instance without adding a queue or another service.

## A fixed question on the server

The browser sends only a message. The backend owns the category descriptions and the question. This keeps the JSON request easy to inspect and prevents a UI edit from accidentally changing the model's allowed answers.

## Report actual option probabilities

The adapter returns Laya's `choice` and each entry in `probabilities`. It does not substitute `confidence` or `answer_confidence`, which are different measures. Missing categories, nonfinite or out-of-range values, and an invalid total are failures rather than opportunities to invent a plausible response.

## Reject partial input

The adapter checks the model's explicit truncation metadata. If the model did not see the whole message, the API asks the learner to shorten it instead of presenting a partial prediction. Character length alone cannot establish the actual token budget because the question and options also consume context.

## Clear responsibility for errors

Both browser and backend validate a nonempty message. The backend remains authoritative because callers can bypass the UI. API errors use one small JSON shape, and inference errors return a plain message while technical details remain in local server logs. The user's text stays available for correction or retry.

## Tests at different boundaries

Small model-adapter tests use an injected response and the Python standard library so translation can be checked without downloading weights. API tests inject the model loader as well as the predictor, avoiding a hidden download in startup. Browser tests intercept the HTTP boundary to verify interaction. Separately selected real-model and real-browser checks are required to prove actual inference; the other tests cannot stand in for them.

## Validate responses before rendering

TypeScript types do not validate received JSON. The browser checks all three probabilities, their total, inference time, and model identity before accepting a classification. An incomplete successful response otherwise reaches result rendering and can crash on a missing numeric or revision field. Rejecting it at the fetch boundary uses the existing error and retry flow while preserving the learner's ticket.

## A self-contained five-slide deck

The deck uses static HTML, CSS, and a small navigation script. It opens without a presentation framework or a font download and prints to five landscape pages. One idea per slide follows the audience's existing knowledge of forms and JSON. Speaker notes live in `docs/presenter-guide.md` so the slide text stays short.

## No invented demonstration results

Slides include inputs and steps, not manufactured model outputs or copied speed claims. The PDF is an export of those same five slides. A live result must come from the model; missing dependencies are reported as a setup limitation rather than hidden behind a production mock.

## An expanded editable PowerPoint

At the user's request, `slides/route-my-ticket.pptx` expands the lesson to 14 slides. It adds a simple comparison with Claude and Codex, hosted and open model options, practical use cases, tradeoffs, input edge cases, and integration pitfalls. Native PowerPoint text and shapes keep it editable; source links and presenter notes travel with the file. The original five-slide HTML/PDF remains the shorter version.

## Local OCR with a second reader as fallback

Screenshot text is extracted on the backend with the Tesseract CLI. The optional `ocr` extra adds RapidOCR as a second, independent reader. Each reader runs in a subprocess with a timeout, so a hung or crashing engine cannot block the API. When both return text, the form reports agreement or shows the RapidOCR reading next to the editable Tesseract text. When one fails, the other supplies the text. The learner reviews the text before routing, because OCR errors in codes and amounts change the meaning. The image is decoded to grayscale pixels in memory and never stored. Tesseract stays the primary reader because it is a system package with no model download; RapidOCR is optional so the base install stays small.
