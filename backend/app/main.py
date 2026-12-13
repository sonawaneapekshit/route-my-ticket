import logging
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import Depends, FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from app.model import InputTooLong, PredictionFailed, load_model
from app.screenshots import router as screenshot_router
from app.schemas import ClassifyRequest, ClassifyResponse

logger = logging.getLogger(__name__)


def get_model(request: Request):
    return request.app.state.model


def create_app(model_loader=load_model) -> FastAPI:
    @asynccontextmanager
    async def lifespan(application):
        logger.info("Loading the Laya CPU model. First startup may download weights.")
        application.state.model = model_loader()
        logger.info("Laya is ready.")
        try:
            yield
        finally:
            del application.state.model

    application = FastAPI(title="Route My Ticket", lifespan=lifespan)

    application.include_router(screenshot_router)

    @application.exception_handler(RequestValidationError)
    async def invalid_request(request, error):
        return JSONResponse(
            status_code=422,
            content={"error": {"code": "invalid_message", "message": "Add a title, description, or reviewed screenshot text."}},
        )

    @application.get("/api/health")
    def health(model=Depends(get_model)):
        return {"ready": True, "model_id": model.model_id, "model_revision": model.revision}

    @application.post("/api/classify", response_model=ClassifyResponse)
    def classify(ticket: ClassifyRequest, model=Depends(get_model)):
        try:
            return model.classify(ticket.combined_text)
        except InputTooLong:
            return JSONResponse(
                status_code=422,
                content={"error": {"code": "input_too_long", "message": "This message is too long for the model. Shorten it and try again."}},
            )
        except PredictionFailed:
            logger.exception("Laya prediction failed")
            return JSONResponse(
                status_code=500,
                content={"error": {"code": "prediction_failed", "message": "The model could not classify this ticket. Please try again."}},
            )

    slides = Path(__file__).resolve().parents[2] / "slides"
    application.mount("/slides", StaticFiles(directory=slides, html=True, check_dir=False), name="slides")
    return application


app = create_app()
