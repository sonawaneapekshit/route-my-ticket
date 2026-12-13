"""Run explicitly: python -m pytest -m real_model."""
import pytest

from app.model import MODEL_ID, MODEL_REVISION, load_model

pytestmark = pytest.mark.real_model


def test_real_cpu_checkpoint_classifies_two_messages():
    model = load_model()
    for message in [
        "I was charged twice for my subscription. Please refund the duplicate payment.",
        "My teammates cannot open the dashboard since this morning's update.",
    ]:
        result = model.classify(message)
        assert result["team"] in {"billing", "technical", "sales"}
        assert set(result["probabilities"]) == {"billing", "technical", "sales"}
        assert abs(sum(result["probabilities"].values()) - 1) < 0.001
        assert result["model_id"] == MODEL_ID
        assert result["model_revision"] == MODEL_REVISION
        assert result["inference_ms"] >= 0
