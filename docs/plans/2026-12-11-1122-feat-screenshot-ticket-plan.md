---
title: Route tickets with screenshot text
date: 2026-12-11
type: feat
execution: code
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-brainstorm
---

# Route tickets with screenshot text

## Goal Capsule

A learner can route a ticket using the evidence they already have, including an error message visible only in a screenshot. The user confirmed the input and review rules below. Product decisions are settled.

## Product Contract

### Summary

A learner can enter ticket details, upload a screenshot, or do both. They can correct the extracted words and then request a team suggestion.

### Problem Frame

A screenshot may contain the only copy of an error code, and an OCR reader can miss or misread it.

### Key decisions

- **Accept independent inputs.** Governs R1 (session-settled: user-directed — chosen over a required typed description: a title or screenshot can carry the entire request).
- **Review before routing.** Governs R2 and R3 (session-settled: user-approved — chosen over automatically routing the uploaded image: the learner can correct extraction errors).

### Requirements

- R1. Accept any nonblank combination of title, description, and reviewed screenshot text.
- R2. Extract text locally from one optional PNG or JPEG and discard the image after extraction.
- R3. Let the learner edit or remove the extracted text before classifying the combined ticket.
- R4. Preserve typed fields after an upload error or empty extraction so the learner can continue with those fields.
- R5. Explain how to supply text when all inputs are blank.

### Acceptance examples

- AE1 (R1, R3). Upload an image saying “Download receipt failed — 404,” correct the error code, and submit with empty title and description. Routing uses the corrected text.
- AE2 (R1, R4). Enter a title and attach an unreadable screenshot. The learner can still classify the title.

## Planning Contract

Product Contract unchanged.

- **KTD1.** Keep Tesseract as the primary local reader and RapidOCR as the optional second reader. A successful transcript from either reader is sufficient. Surface disagreements so the learner can resolve them against the image. This follows the reader policy in `decisions.md`.
- **KTD2.** Exercise the real fallback with Tesseract unavailable. A two-reader success can conceal a broken second reader.

## Implementation Units

### U1. Verify independent local readers

For R2 and R4, exercise `backend/app/screenshots.py` and its subprocess in `backend/app/rapid_reader.py` using the OCR extra from `backend/pyproject.toml`. Start with the existing cases in `backend/tests/test_screenshots.py` and upload checks in `backend/tests/test_api.py`. Correct reproducible failures in the existing path.

1. Submit a generated screenshot with Tesseract unavailable. The real RapidOCR transcript should include the visible error code and identify RapidOCR as the single reader.
2. Exercise matching readings, conflicting amounts, empty output and unavailable engines. Check the returned text, alternate reading, or actionable error in each case.

### U2. Verify review and routing

With U1 in place, exercise the upload and submission flow in `frontend/src/App.tsx` and `frontend/src/api.ts` against R1–R5. Use `frontend/tests/demo.spec.ts` for controlled errors and `frontend/tests/real-demo.spec.ts` for the running application.

1. Covers AE1. Upload a screenshot, correct its error code, and classify using only the reviewed text. Check the submitted payload and the rendered team.
2. Covers AE2. After an unreadable upload, submit the preserved title. Removing the screenshot must also remove its transcript.
3. Submit an empty form and check the guidance. Confirm that replacing the image cannot restore a stale reading.

## Verification Contract

Run the backend tests with the OCR extra and check skip reasons. Build the frontend, run its form, API and browser checks, and exercise screenshot-only routing against the cached model. Record which readers actually ran and any environment limits in `logs.md`. Align setup and verification claims in `README.md` with the observed results.

## Definition of Done

One local reader can fail while the learner still receives editable text from the other. With both unavailable the learner can continue with typed evidence. The real routing request uses the reviewed text, and the verification record distinguishes generated screenshot coverage from real user images.
