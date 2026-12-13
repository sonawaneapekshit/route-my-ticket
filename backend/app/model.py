import math
import os
from numbers import Real
from pathlib import Path
from threading import Lock
from time import perf_counter

MODEL_ID = "convaiinnovations/laya"
MODEL_REVISION = "55cf4c4ebb4ebe31b2550e8bdf3bd21b99753851"
QUESTIONS = {
    "department": {
        "type": "choice",
        "instructions": "Which support team should handle this customer message?",
        "criteria": {
            "billing": "Invoices, payments, duplicate charges, refunds, and subscriptions.",
            "technical": "Bugs, crashes, outages, upload failures, and product errors.",
            "sales": "Pricing, purchases, product demos, quotes, and plan upgrades.",
        },
    }
}


class InputTooLong(Exception):
    """The model did not see the complete input."""


class PredictionFailed(Exception):
    """Inference failed or returned an invalid decision."""


class TicketModel:
    model_id = MODEL_ID

    def __init__(self, agent, revision: str):
        self.agent = agent
        self.revision = revision
        # ponytail: one local model, serialized inference; revisit for a multi-user service.
        self._lock = Lock()

    def classify(self, message: str) -> dict:
        try:
            with self._lock:
                start = perf_counter()
                raw = self.agent.predict(message, QUESTIONS)
                elapsed = (perf_counter() - start) * 1000

            truncated = raw["usage"]["truncated"]
            if not isinstance(truncated, bool):
                raise ValueError("Missing truncation information")
            if truncated:
                raise InputTooLong()

            answer = raw["answers"]["department"]
            probabilities = answer["probabilities"]
            categories = QUESTIONS["department"]["criteria"]
            if answer["choice"] not in categories or set(probabilities) != set(categories):
                raise ValueError("Unexpected categories")
            values = list(probabilities.values())
            if any(isinstance(p, bool) or not isinstance(p, Real) or not math.isfinite(p) or not 0 <= p <= 1 for p in values):
                raise ValueError("Invalid probabilities")
            if not math.isclose(sum(values), 1, abs_tol=0.001):
                raise ValueError("Probabilities must sum to one")

            return {
                "team": answer["choice"],
                "probabilities": {key: float(value) for key, value in probabilities.items()},
                "inference_ms": round(elapsed, 2),
                "model_id": self.model_id,
                "model_revision": self.revision,
            }
        except InputTooLong:
            raise
        except Exception as exc:
            raise PredictionFailed("Laya could not produce a complete decision") from exc


def load_model() -> TicketModel:
    cache = Path(__file__).resolve().parents[2] / ".cache" / "huggingface"
    os.environ.setdefault("HF_HOME", str(cache))
    from laya import Agent

    agent = Agent(MODEL_ID, revision=MODEL_REVISION, device="cpu")
    if agent.revision != MODEL_REVISION:
        raise RuntimeError("The loaded model revision does not match the reviewed checkpoint")
    return TicketModel(agent, agent.revision)
