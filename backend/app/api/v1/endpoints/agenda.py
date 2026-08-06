from datetime import date
from typing import Any

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.schemas.agenda import AgendaResumoResponse
from app.services.agenda_service import get_agenda_resumo

router = APIRouter()


@router.get(
    "/resumo",
    response_model=AgendaResumoResponse,
    summary="Agenda consolidada com aulas, exames e tarefas",
)

async def obter_resumo_agenda(
    data_referencia: date | None = Query(
        None,
        description="Data de referência para consulta (Padrão: hoje)",
    ),
    db: AsyncSession = Depends(get_db),
) -> Any:
    """Retorna a visão unificada da agenda para a data informada.

    Consolida as aulas do dia/semana com injeção de exames e notas alvo calculadas,
    além das tarefas pendentes com vencimento hoje e amanhã.
    """
    return await get_agenda_resumo(db=db, data_referencia=data_referencia)
