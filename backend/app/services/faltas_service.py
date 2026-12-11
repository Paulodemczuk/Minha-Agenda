import uuid
from datetime import date

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.disciplina import Disciplina
from app.models.falta_aula import FaltaAula


async def bloquear_disciplina(db: AsyncSession, disciplina_id: uuid.UUID) -> Disciplina:
    disc = await db.scalar(
        select(Disciplina)
        .where(Disciplina.id == disciplina_id)
        .with_for_update()
    )
    if disc is None:
        raise HTTPException(404, "Disciplina não encontrada.")
    return disc


async def encontrar_falta(
    db: AsyncSession, disciplina_id: uuid.UUID, data: date
) -> FaltaAula | None:
    return await db.scalar(
        select(FaltaAula).where(
            FaltaAula.disciplina_id == disciplina_id,
            FaltaAula.data == data,
        )
    )
