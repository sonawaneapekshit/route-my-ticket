# Presenter guide

This presentation is for frontend developers moving into full stack. It follows one support ticket from the browser to a Python backend, through a local Laya model, and back to the UI.

The [in-app HTML deck](../slides/index.html) has 21 slides and matches the [decision-models PowerPoint](../slides/route-my-ticket-decision-models(2).pptx). It covers decision models, Jev and Laya, the comparison with ChatGPT and Claude, the project flow, testing, and the live demo, with a [matching 21-page PDF](../slides/route-my-ticket-expanded.pdf). Open `http://127.0.0.1:5187/slides/` when using the frontend on port 5187. The [editable PowerPoint](../slides/route-my-ticket.pptx) is an earlier 14-slide overview; the original PDF is an earlier five-slide walkthrough.

## In-app presentation

| Slides | Topic | Presenter emphasis |
| --- | --- | --- |
| 1–2 | Title and plan | Introduce decision models and the six-step story. |
| 3–5 | What they are | A decision model picks from your list and returns a % for each answer. Jev is TypeSafe's hosted model; Laya is free, open, and runs locally. A valid answer can still be wrong. |
| 6 | Why not ChatGPT or Claude? | Decision models decide; ChatGPT and Claude reason and write. Sources compare speed and consistency, not accuracy. |
| 7–10 | How it works | Message → pieces → model → scores → percentages. Picking vs writing. Request shape (yes/no, choice, score). Laya's versions; use multilingual for non-English text. |
| 11 | Use cases | Quick choices from a fixed list. Not for exact rules or open-ended writing. |
| 12–14 | Our pick | Why ticket routing fits; Jev vs Clef vs Laya; Laya vs ChatGPT/Claude for tickets. |
| 15–17 | Project flow | Follow one ticket through browser → FastAPI → Laya. Show the code shape. The model suggests; code decides. |
| 18 | Testing | Ambiguous, off-topic, negated, and adversarial tickets. Confident is not the same as correct. |
| 19 | Live demo | Run Billing, Technical, mixed, and one original message. Discuss actual output, even when unexpected. |
| 20–21 | Takeaways and sources | Code for rules, decision models for list choices, ChatGPT/Claude for open-ended work. Team exercise. Source links. |

The browser deck supports arrow buttons, Left/Right, PageUp/PageDown, Home, and End. Print exports all 21 slides. If an already-open tab still shows five slides, reload with `Ctrl+Shift+R` or open `/slides/?v=decision-models-21`.

These are workflow roles and output contracts, not a universal divide between “LLM” and “not LLM.” Neither schema validity nor a high model probability proves a judgment is correct. Thresholds, Other/review routes, and multi-label classification discussed in the slides are design options, not shipped features of this portal.

## Expanded PowerPoint

| Slide | Topic | Presenter emphasis |
| --- | --- | --- |
| 1 | AI can choose an answer | Start with the duplicate-charge ticket and three allowed teams. |
| 2 | Jev-like models versus Claude and Codex | Decision models specialize in predefined judgments. Generative models can write, code, explain, and also classify. Codex is a coding agent. |
| 3 | Choice, yes/no, and score | A yes/no probability is not already a boolean; an ordered score is not accuracy. |
| 4 | Hosted options | Jev via TypeSafe; Clef, Clef-flash, and Clef-omni on Cloudflare Workers AI. Hosted access does not imply released weights. |
| 5 | Open options and related tools | Laya; the Nimble 9B adapter plus its required base weights; GLiClass for classification with a different API. |
| 6 | Practical use cases | Support, content review, invoice exceptions, sales triage, document tagging, and incident triage. These are illustrative workflows, not claims of customer deployments. |
| 7 | Model judgment plus code rules | A refund-intent judgment does not establish payment eligibility or authorize a refund. |
| 8 | Pros and cons | Typed answers simplify integration, but quality, calibration, latency, and cost still need evaluation. |
| 9 | Input edge cases | Ambiguity, unrelated messages, negation, and adversarial text. Also test language and wording variation. |
| 10 | Integration gotchas | Distinguish confidence from accuracy; handle truncation, failures, stale input, and backend permissions. |
| 11 | Browser → backend → model | Trace the same request implemented in the teaching app. |
| 12 | Live demo | Use genuine results; postpone inference if the model is unavailable. |
| 13 | Choose the tool for the job | Code for exact checks; decision models for focused judgments; generative AI for open-ended work. |
| 14 | Primary sources | Clickable documentation and model cards, checked on 1 December 2026. |

Each PowerPoint slide includes speaker notes. Model availability and licensing are specific to the named service or checkpoint; this overview does not claim a benchmark win or that every listed model was run.

## Prepare before the session

1. Follow the installation and startup instructions in the project README, checking its verification limitations first. Install the frontend and Python dependencies before presenting.
2. Download the selected classic English Laya checkpoint before the session. A first launch may need network access and time to load the model; allow it to finish before opening the live demo.
3. Start the backend and confirm that its health response identifies the expected model and revision. Then start the frontend at `http://127.0.0.1:5173/`.
4. Submit one original short ticket and confirm that the UI displays a genuine backend response. Prepare a browser Network tab showing the classify request.
5. Open the frontend's `/slides/` page for the 21-slide presentation, or open `slides/index.html` directly. The separate PowerPoint has 14 slides and the original short PDF has five pages.

The initial implementation environment could not resolve package download hosts, even after a permitted network retry. Real model preparation and inference were blocked at that point. Check the latest `logs.md` and `docs/demo-observations.md` before describing any check as completed. This guide is a presentation script, not evidence that live inference has passed.

If the backend or model is unavailable, say so. Use the slides to explain the intended request path and the app's error state, then postpone the live prediction. Do not present canned values or intercepted test responses as real model output.

## Original short PDF walkthrough

The slide numbers below refer to the original five-slide PDF. Its introduction, request flow, demo, and recap also appear in the expanded browser deck and PowerPoint.

## Slide 1 — AI can choose an answer

Start with: “You already know how to build a form. Now imagine its response is a choice between three support teams.”

Explain that a Jev-style model can score a defined set of answers. Our chosen alternative is Laya, using its classic English text checkpoint. Laya is an independent open-source project; this is not proprietary Jev or a reproduction of its undisclosed model.

The duplicate-charge message on this slide is an input example. The slide deliberately shows no invented probability or selected result.

## Slide 2 — Where the idea can help

Describe three potential uses: routing a support message, choosing which tool an agent should try, and prioritizing a request. Only support-ticket team routing is part of this app.

Keep the distinction clear: suggesting a team is a decision. Sending a ticket to an external help desk would be another application action, which this demo does not perform.

## Slide 3 — Follow one request

Trace the path: browser → backend → model → backend → browser.

- The React UI collects text, sends JSON, and renders loading, error, and result states.
- The FastAPI backend validates the message and owns the fixed question and model access.
- Laya returns a choice and probability distribution over Billing, Technical, and Sales.

Point at `POST /api/classify` in the Network tab. Explain the difference between the JSON boundary and the backend's Python model call. A response with the right structure can still contain an incorrect prediction.

## Slide 4 — Present the live demo

1. Load the Billing sample: “I was charged twice for my subscription. Please refund the duplicate payment.” Click Classify.
2. Describe the actual selected team and compare all three returned probabilities. Do not promise a particular output before the real run.
3. Change the text to “The app crashes whenever I upload a PDF.” Observe that editing clears the earlier result, then classify again.
4. Ask the audience for one original short support message and submit it.
5. Try “I want to upgrade, but checkout keeps failing.” Discuss why more than one team could be plausible.

Optionally demonstrate an unavailable backend, preserving the ticket while the UI shows an error. Restore the backend and retry the same message. Only describe this recovery as verified if it was actually rehearsed.

Input-changing controls are disabled during a request so an answer cannot appear to belong to a newer edit. The UI re-enables them after success or failure.

## Slide 5 — Recap and limitations

Ask the audience to identify where these responsibilities belong: collecting text, validating it, calling a model, and displaying an answer.

Explain that the displayed probabilities are model estimates, not guarantees of correctness or measured accuracy. An unrelated message can still receive a best-match team because the available options are restricted. A highest-probability answer can be wrong.

If discussing timing, distinguish package/model download, model initialization, and warm inference. Use only observations from the actual presentation machine and identify what each measurement includes. Do not copy upstream GPU speed or accuracy claims into this CPU demonstration.

## What the checks prove

- Browser interaction tests may intercept API responses to check the form, loading state, errors, and result rendering. Those tests do not prove that the Python backend or Laya ran.
- API tests with a fake predictor check request validation and response handling. They do not establish model compatibility or quality.
- A separately selected real-model check and a real browser-to-backend run are needed before claiming the complete path works.

No model result or performance number is included in these slides. The presenter should use actual outputs from a prepared live session.

## Sources

- [OpenJev: the specific independent server compared in the browser deck](https://github.com/razorback16/openjev).
- [Laya checkpoint limits and evaluation caveats](https://github.com/NandhaKishorM/laya#honest-limits).
- [ChatGPT overview](https://openai.com/chatgpt/overview/).

- [TypeSafe: introducing Jev](https://typesafe.ai/blog/introducing-system-one-models-and-jev).
- [TypeSafe: judgments and application rules](https://typesafe.ai/blog/dont-call-it-a-decision-model).
- [Cloudflare: decision models and Clef variants](https://developers.cloudflare.com/workers-ai/concepts/decision-models/).
- [Laya repository and current usage](https://github.com/NandhaKishorM/laya).
- [Laya model card](https://huggingface.co/convaiinnovations/laya).
- [Bespoke Nimble 9B adapter and requirements](https://huggingface.co/bespokelabs/Bespoke-Nimble-9B).
- [GLiClass text-classification project](https://github.com/Knowledgator/GLiClass).
- [OpenAI: Codex coding agent](https://help.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan).
- [Anthropic: Claude capabilities](https://platform.claude.com/docs/en/intro).
- [DataCamp's Jev alternatives article](https://www.datacamp.com/blog/top-open-source-jev-alternatives).
