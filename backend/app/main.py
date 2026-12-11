from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

import app.models.aula_cancelada  # noqa: F401
import app.models.avaliacao  # noqa: F401
import app.models.disciplina  # noqa: F401
import app.models.feriado  # noqa: F401
import app.models.semestre  # noqa: F401
import app.models.tarefa  # noqa: F401
from app.api.v1.router import api_router
from app.core.config import Settings, settings
from app.db.base import Base
from app.db.session import engine


@asynccontextmanager
async def lifespan(app_instance: FastAPI):
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        await conn.execute(
            text("ALTER TABLE disciplinas ADD COLUMN IF NOT EXISTS sala VARCHAR(50);")
        )
    yield


def create_app(app_settings: Settings = settings) -> FastAPI:
    docs_url = None if app_settings.is_production else "/docs"
    redoc_url = None if app_settings.is_production else "/redoc"
    openapi_url = (
        None
        if app_settings.is_production
        else f"{app_settings.API_V1_STR}/openapi.json"
    )

    application = FastAPI(
        title=app_settings.PROJECT_NAME,
        version=app_settings.VERSION,
        docs_url=docs_url,
        redoc_url=redoc_url,
        openapi_url=openapi_url,
        lifespan=lifespan,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=app_settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    application.include_router(api_router, prefix=app_settings.API_V1_STR)

    @application.get("/health", tags=["Health"])
    async def health_check():
        """Verifica a integridade operacional da API."""
        return {
            "status": "ok",
            "app": app_settings.PROJECT_NAME,
            "version": app_settings.VERSION,
            "environment": app_settings.ENVIRONMENT,
        }

    return application


app = create_app()
