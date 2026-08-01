from fastapi import APIRouter

from app.api.v1.endpoints import semestres

api_router = APIRouter()
api_router.include_router(semestres.router, prefix="/semestres", tags=["Semestres"])
