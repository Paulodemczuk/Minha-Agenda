from fastapi import APIRouter

from app.api.v1.endpoints import disciplinas, semestres

api_router = APIRouter()
api_router.include_router(semestres.router, prefix="/semestres", tags=["Semestres"])
api_router.include_router(
    disciplinas.router, prefix="/disciplinas", tags=["Disciplinas"]
)
