from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.core import config
from app.core.engine import engine
from app.core.errors import AppError
from app.modules.health.router import router as health_router
from app.modules.images.router import router as images_router
from app.modules.narrations.router import router as narrations_router
from app.modules.projects.router import router as projects_router
from app.modules.skills.router import router as skills_router
from app.modules.transcriptions.router import router as transcriptions_router
from app.modules.tts.router import router as tts_router
from app.modules.voices.router import router as voices_router
from app.modules.voices.service import voices

for directory in (config.VOICES_DIR, config.OUTPUT_DIR, config.NARRATIONS_DIR, config.UPLOADS_DIR, config.PROJECTS_DIR, config.SKILLS_DIR):
    directory.mkdir(parents=True, exist_ok=True)

# Uploads left behind by a crash.
for leftover in config.UPLOADS_DIR.iterdir():
    leftover.unlink(missing_ok=True)

# One line per feature module.
ROUTERS = [health_router, voices_router, tts_router, narrations_router, transcriptions_router, images_router, projects_router, skills_router]


@asynccontextmanager
async def lifespan(_: FastAPI):
    engine.load()
    voices.load()
    yield


class SpaStaticFiles(StaticFiles):
    """Serves the React build; unknown paths get index.html so client-side routes survive a reload."""

    async def get_response(self, path: str, scope):
        try:
            return await super().get_response(path, scope)
        except StarletteHTTPException as exc:
            if exc.status_code != 404 or path.startswith(("api/", "media/")):
                raise
            return await super().get_response("index.html", scope)


app = FastAPI(title="Videos Generate", lifespan=lifespan)


@app.exception_handler(AppError)
async def app_error_handler(_: Request, exc: AppError) -> JSONResponse:
    return JSONResponse({"detail": str(exc)}, status_code=exc.status_code)


@app.exception_handler(RequestValidationError)
async def validation_error_handler(_: Request, exc: RequestValidationError) -> JSONResponse:
    fields = ", ".join(str(e["loc"][-1]) for e in exc.errors())
    return JSONResponse({"detail": f"Dữ liệu không hợp lệ ở: {fields}. Hãy kiểm tra lại."}, status_code=422)


for router in ROUTERS:
    app.include_router(router)

# Mounted last: "/" is a catch-all for the frontend. The build may not exist yet (dev mode uses Vite).
app.mount("/media/output", StaticFiles(directory=config.OUTPUT_DIR), name="output")
app.mount("/media/projects", StaticFiles(directory=config.PROJECTS_DIR), name="projects")
if config.FRONTEND_DIST.is_dir():
    app.mount("/", SpaStaticFiles(directory=config.FRONTEND_DIST, html=True), name="frontend")
