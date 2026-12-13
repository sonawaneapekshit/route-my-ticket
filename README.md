# Route My Ticket

A small full-stack teaching app for frontend developers: enter a support message, send it to a Python backend, and display a local Laya decision with probabilities for Billing, Technical, and Sales.

Both runtimes are in this project: `frontend/` contains the React app and `backend/` contains the Python API. The backend owns the model and the routing question; the browser submits the text the user has reviewed.

## Start here

You need Node 22.12+ and Python 3.10+; Python 3.12 is the preferred clean setup. The first installation/model load needs internet access. CPU inference is selected explicitly, so a GPU and hosted API key are not required.

From this project folder:

```sh
python3 -m venv backend/.venv
backend/.venv/bin/python -m pip install -e './backend[test,ocr]'
cd frontend
npm ci
```

The `ocr` extra in the setup command installs RapidOCR and ONNX Runtime. RapidOCR can read screenshots on its own. To compare its output with Tesseract, install the Tesseract CLI and its English language data. On Ubuntu or Debian, run `sudo apt install tesseract-ocr tesseract-ocr-eng` and check that `tesseract --list-langs` includes `eng`. A base installation with Tesseract alone also supports screenshot uploads. To add RapidOCR to an existing installation, run `backend/.venv/bin/python -m pip install -e './backend[ocr]'` from the repository root.

Start the backend in one terminal:

```sh
cd backend
.venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Wait for the model to finish loading. It uses `convaiinnovations/laya` at the explicitly selected revision recorded in `backend/app/model.py`. The default model cache is `.cache/huggingface/` inside this project; an existing `HF_HOME` takes precedence.

Start the frontend in another terminal:

```sh
cd frontend
npm run dev
```

Open the URL printed by Vite, usually **http://127.0.0.1:5173/**. If that port is busy, Vite selects the next available port. Use a sample or type an original ticket, then click **Classify ticket**. The frontend proxies `/api` and `/slides` to the backend on port 8000.

The backend's **http://127.0.0.1:8000/api/health** reports the loaded model identity after successful startup. The interactive API documentation is at **http://127.0.0.1:8000/docs**.

## Route a ticket from a screenshot

Enter a title, a description, or choose one PNG or JPEG (up to 5 MiB and 16 megapixels). The browser sends the image to `POST /api/screenshot-text`. The backend reads the pixels locally, discards the image, and returns English text for review. When both readers produce text, the form reports agreement or shows the second reading for comparison. If only one succeeds, it supplies the editable text. Compare the reading with the original image, correct error codes, and add any relevant visual details before choosing **Classify ticket**. Only the reviewed text goes to the routing model. Any one nonblank field is enough. If extraction fails, the typed fields are still available.

`POST /api/classify` accepts JSON string fields `title`, `message` (the description), and `screenshot_text`. Existing message-only requests still work. To explore the effect of screenshot evidence, classify “I need my receipt,” then add a screenshot showing “Download receipt failed — 404” and classify again.

## What the screen demonstrates

- A real form sends a small JSON request to `POST /api/classify`.
- The backend trims and validates the message, then asks a fixed team-routing question.
- Laya returns a selected team and a probability for each allowed answer.
- The UI displays all three probabilities and measured inference time.
- Editing a message clears the previous result; controls are disabled while the request runs.
- Errors preserve the ticket so it can be corrected or retried.

A probability is a model estimate, not measured accuracy or a guarantee. The model must choose from the three configured teams, even for an unrelated message. The app displays a suggestion; it does not send tickets to another system.

## App architecture

![React sends an optional screenshot to FastAPI for local OCR and shows the extracted text for review. When the user submits the ticket, FastAPI sends the combined text to Laya and returns a team suggestion.](docs/images/architecture.png)

[Open the PNG](docs/images/architecture.png) · [Open the scalable SVG](docs/images/architecture.svg)

In local development, Vite serves React on port 5173 or the next available port and forwards both requests to FastAPI on port 8000. A typed ticket goes straight to classification. Attaching a screenshot adds a separate OCR request before submission.

- **Screenshot reading** (`POST /api/screenshot-text`). React uploads the raw PNG or JPEG bytes. FastAPI enforces the 5 MiB limit, and Pillow checks the image format and 16-megapixel limit before decoding grayscale pixels in memory. The backend passes those pixels to Tesseract and, when installed, RapidOCR in local subprocesses. Either reader can supply the text. If both succeed, the API compares their words and includes the alternate reading when they differ. React shows the original image alongside the editable text. The backend discards the image after the request.
- **Classification** (`POST /api/classify`). When the user chooses **Classify ticket**, React sends the populated `title`, `message`, and `screenshot_text` fields as JSON. FastAPI trims and joins the nonblank fields in that order and passes the text to Laya in the same Python process. React validates the returned team, all three probabilities, inference time, and model identity before displaying the suggestion.

FastAPI loads Laya once at startup for CPU inference. The first load downloads the weights to `.cache/huggingface/` by default. Later launches reuse that cache, and `HF_HOME` can override its location.

## Slides and explanation

- [Editable PowerPoint — 14 slides](slides/route-my-ticket.pptx): Jev versus Claude/Codex, question types, Cloudflare Clef and open alternatives, practical use cases, pros and cons, edge cases, and the app walkthrough. Includes speaker notes and clickable primary sources.
- [PowerPoint preview](slides/route-my-ticket-preview.png): an overview generated from the slide shapes and text. Native PowerPoint/LibreOffice rendering remains unverified.
- [Decision-models PowerPoint — 21 slides](slides/route-my-ticket-decision-models(2).pptx): the current source deck for the in-app slides.
- [In-app HTML deck — 21 slides](slides/index.html): matches the decision-models PowerPoint. Covers what Jev and Laya are, decision models vs ChatGPT/Claude, how they work, use cases, the Jev/Clef/Laya choice, the project flow and code, testing, and the live demo. Opens directly or through `/slides/`, with arrow-key navigation and a print layout.
- [Expanded browser-deck PDF — 21 pages](slides/route-my-ticket-expanded.pdf): a print export of the current in-app slides.
- [Original five-page PDF](slides/route-my-ticket.pdf): the earlier short walkthrough; it does not contain the expanded browser deck.
- [Presenter guide](docs/presenter-guide.md): speaking notes and the live-demo walkthrough.
- [Design decisions](decisions.md): what we chose and why.
- [Implementation log](logs.md): actual work, checks, errors, and deviations.
- [Verification observations](docs/demo-observations.md): what has and has not been demonstrated.
- [Original implementation plan](docs/plans/2026-11-29-1926-feat-route-my-ticket-plan.md).

With the backend running, the HTML deck is also available at **http://127.0.0.1:8000/slides/**.

If the frontend is running on port 5187, open **http://127.0.0.1:5187/slides/**. An already-open tab showing five slides may need a hard refresh (`Ctrl+Shift+R`); `/slides/?v=decision-models-21` also loads the updated deck.

## Verification

Fast backend checks, after installing the test dependencies:

```sh
cd backend
.venv/bin/python -m pytest
```

The real model is excluded by default. Select its check explicitly; it may download weights:

```sh
cd backend
.venv/bin/python -m pytest -m real_model
```

A dependency-free check of our model-response translation is also available:

```sh
cd backend
.venv/bin/python -m unittest discover -s tests -p test_model.py
```

Frontend checks:

```sh
cd frontend
npm run build
npm run test:form
npm run test:api
npm run test:e2e
```

Browser tests use installed Google Chrome and start their own frontend on port 5199. The interaction suite intercepts API responses to exercise the UI.

With the actual backend and model running, select the integration check:

```sh
cd frontend
npm run test:real
```

This check submits through the browser with no API interception. Predictions on sample messages are observations, not fixed accuracy assertions.

## OCR verification

With the OCR and test extras installed, run `backend/.venv/bin/python -m pytest backend/tests/test_screenshots.py::test_real_rapidocr_fallback` from the repository root. It hides Tesseract from the test process and checks that RapidOCR reads the error code from a generated PNG. For dated results from both readers, the browser and the real routing model, see [Demo observations](docs/demo-observations.md).

## Sources

The user supplied [DataCamp's Jev alternatives article](https://www.datacamp.com/blog/top-open-source-jev-alternatives). This app selects [Laya](https://github.com/NandhaKishorM/laya), an independent open-source project. It does not run TypeSafe's proprietary Jev model.
