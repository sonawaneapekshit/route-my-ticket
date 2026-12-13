from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, StrictStr, model_validator


class ClassifyRequest(BaseModel):
    title: StrictStr = ""
    message: StrictStr = ""  # Description, including existing message-only callers.
    screenshot_text: StrictStr = ""

    @property
    def combined_text(self) -> str:
        parts = [self.title.strip(), self.message.strip(), self.screenshot_text.strip()]
        return "\n\n".join(part for part in parts if part)

    @model_validator(mode="after")
    def require_text(self):
        if not self.combined_text:
            raise ValueError("Add ticket text")
        return self


class Probabilities(BaseModel):
    model_config = ConfigDict(allow_inf_nan=False, extra="forbid")
    billing: float = Field(ge=0, le=1)
    technical: float = Field(ge=0, le=1)
    sales: float = Field(ge=0, le=1)


class ClassifyResponse(BaseModel):
    team: Literal["billing", "technical", "sales"]
    probabilities: Probabilities
    inference_ms: float = Field(ge=0, allow_inf_nan=False)
    model_id: str
    model_revision: str
