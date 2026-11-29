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
