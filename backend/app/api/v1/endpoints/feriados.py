from datetime import datetime
from typing import Any

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.models.feriado import Feriado
from app.schemas.feriado import FeriadoResponse, SincronizarFeriadosResponse
from app.services.feriados_service import sincronizar_feriados_brasil_api

router = APIRouter()


@router.post(
    "/sincronizar",
    response_model=SincronizarFeriadosResponse,
    status_code=status.HTTP_200_OK,
)
async def sincronizar_feriados(
    ano: int = Query(
        default_factory=lambda: datetime.now().year,
        ge=2000,
        le=2100,
        description="Ano para sincronizar feriados da BrasilAPI (padrão: ano atual)",
    ),
    db: AsyncSession = Depends(get_db),
) -> Any:
    """Importa e sincroniza feriados nacionais da BrasilAPI para o banco de dados."""
    novos = await sincronizar_feriados_brasil_api(db=db, ano=ano)
    return {
        "ano": ano,
        "feriados_importados": novos,
        "mensagem": (
            f"{novos} novos feriados importados com sucesso para o ano {ano}."
            if novos > 0
            else f"Todos os feriados do ano {ano} já estavam sincronizados."
        ),
    }


@router.get(
    "/",
    response_model=list[FeriadoResponse],
    status_code=status.HTTP_200_OK,
)
async def listar_feriados(
    ano: int | None = Query(default=None, description="Filtrar feriados por ano"),
    db: AsyncSession = Depends(get_db),
) -> Any:
    """Lista todos os feriados cadastrados no banco de dados."""
    query = select(Feriado).order_by(Feriado.data.asc())
    res = await db.execute(query)
    feriados = res.scalars().all()

    if ano is not None:
        return [f for f in feriados if f.data.year == ano]

    return feriados
