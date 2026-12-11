from fastapi import APIRouter

from app.api.v1.endpoints import (
    agenda,
    avaliacoes,
    backup,
    disciplinas,
    faltas,
    feriados,
    semestres,
    tarefas,
)

api_router = APIRouter()
api_router.include_router(avaliacoes.router, tags=["Avaliações"])
api_router.include_router(semestres.router, prefix="/semestres", tags=["Semestres"])
api_router.include_router(
    disciplinas.router, prefix="/disciplinas", tags=["Disciplinas"]
)
api_router.include_router(feriados.router, prefix="/feriados", tags=["Feriados"])
api_router.include_router(tarefas.router, prefix="/tarefas", tags=["Tarefas"])
api_router.include_router(agenda.router, prefix="/agenda", tags=["Agenda"])
api_router.include_router(faltas.router, prefix="/faltas", tags=["Faltas"])
api_router.include_router(backup.router, prefix="/backup", tags=["Backup"])

