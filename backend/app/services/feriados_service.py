from datetime import date
from typing import Any

import httpx
from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.feriado import Feriado

BRASIL_API_FERIADOS_URL = "https://brasilapi.com.br/api/feriados/v1/{ano}"


async def buscar_feriados_brasil_api(ano: int) -> list[dict[str, Any]]:
    """Consulta a BrasilAPI para obter feriados nacionais do ano informado."""
    url = BRASIL_API_FERIADOS_URL.format(ano=ano)
    async with httpx.AsyncClient(timeout=10.0) as client:
        try:
            res = await client.get(url)
            if res.status_code == 404:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Feriados não encontrados para o ano {ano} na BrasilAPI.",
                )
            if res.status_code != 200:
                raise HTTPException(
                    status_code=status.HTTP_502_BAD_GATEWAY,
                    detail="Erro de comunicação com o serviço externo da BrasilAPI.",
                )
            return res.json()
        except httpx.RequestError:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Serviço da BrasilAPI indisponível ou falha na rede.",
            )


async def sincronizar_feriados_brasil_api(db: AsyncSession, ano: int) -> int:
    """Busca os feriados na BrasilAPI e salva no banco de dados sem duplicar."""
    feriados_api = await buscar_feriados_brasil_api(ano)
    novos_count = 0

    for item in feriados_api:
        data_str = item.get("date")
        nome = item.get("name")
        tipo = item.get("type", "nacional")

        if not data_str or not nome:
            continue

        data_obj = date.fromisoformat(data_str)

        query = select(Feriado).where(Feriado.data == data_obj)
        res = await db.execute(query)
        if res.scalar_one_or_none() is None:
            feriado = Feriado(
                data=data_obj,
                nome=nome,
                tipo=tipo,
            )
            db.add(feriado)
            novos_count += 1

    if novos_count > 0:
        await db.commit()

    return novos_count
