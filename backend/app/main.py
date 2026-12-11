from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from app import config
from app.routers import health, tts, voices
from app.services.tts_engine import VoiceError, VoiceNotFound, engine

for directory in (config.VOICES_DIR, config.OUTPUT_DIR):
    directory.mkdir(parents=True, exist_ok=True)


@asynccontextmanager
async def lifespan(_: FastAPI):
    engine.load()
    yield


app = FastAPI(title="Videos Generate", lifespan=lifespan)


@app.exception_handler(VoiceError)
async def voice_error_handler(_: Request, exc: VoiceError) -> JSONResponse:
    return JSONResponse({"detail": str(exc)}, status_code=422)


@app.exception_handler(VoiceNotFound)
async def voice_not_found_handler(_: Request, exc: VoiceNotFound) -> JSONResponse:
    return JSONResponse({"detail": str(exc)}, status_code=404)


@app.exception_handler(RequestValidationError)
async def validation_error_handler(_: Request, exc: RequestValidationError) -> JSONResponse:
    fields = ", ".join(str(e["loc"][-1]) for e in exc.errors())
    return JSONResponse({"detail": f"Dữ liệu không hợp lệ ở: {fields}. Hãy kiểm tra lại."}, status_code=422)


app.include_router(health.router)
app.include_router(voices.router)
app.include_router(tts.router)

# Mounted last: "/" is a catch-all for the frontend.
app.mount("/media/output", StaticFiles(directory=config.OUTPUT_DIR), name="output")
app.mount("/", StaticFiles(directory=config.FRONTEND_DIR, html=True), name="frontend")
