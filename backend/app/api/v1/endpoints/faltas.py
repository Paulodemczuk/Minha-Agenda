import uuid
from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.models.aula_cancelada import AulaCancelada
from app.models.disciplina import Disciplina
from app.models.falta_aula import FaltaAula
from app.models.semestre import Semestre
from app.schemas.falta_aula import FaltaCreate, FaltaResponse, FaltaResultado

router = APIRouter()


async def bloquear_disciplina(db: AsyncSession, disciplina_id: uuid.UUID):
    disc = await db.scalar(
        select(Disciplina)
        .where(
            Disciplina.id == disciplina_id,
        )
        .with_for_update()
    )
    if disc is None:
        raise HTTPException(404, "Disciplina não encontrada.")
    return disc


async def encontrar_falta(db, disciplina_id, data):
    return await db.scalar(
        select(FaltaAula).where(
            FaltaAula.disciplina_id == disciplina_id,
            FaltaAula.data == data,
        )
    )


def resultado(disc, falta):
    horas = max(1, disc.horas_por_encontro)
    return FaltaResultado(
        falta=falta,
        faltas_atuais_horas=disc.faltas_atuais_horas,
        aulas_restantes=max(
            0, disc.limite_faltas_horas // horas - disc.faltas_atuais_horas // horas
        ),
    )


@router.get("/", response_model=list[FaltaResponse])
async def listar(
    semestre_id: uuid.UUID | None = None, db: AsyncSession = Depends(get_db)
):
    """Lista faltas registradas por aula, opcionalmente filtradas por semestre."""
    query = select(FaltaAula)
    if semestre_id:
        query = query.join(Disciplina).where(Disciplina.semestre_id == semestre_id)
    return (await db.scalars(query.order_by(FaltaAula.data))).all()


@router.post("/", response_model=FaltaResultado)
async def registrar(payload: FaltaCreate, db: AsyncSession = Depends(get_db)):
    """Registra falta idempotente para uma disciplina e data específica."""
    disc = await bloquear_disciplina(db, payload.disciplina_id)
    semestre = await db.get(Semestre, disc.semestre_id)
    if (
        semestre is None
        or not semestre.data_inicio <= payload.data <= semestre.data_fim
    ):
        raise HTTPException(422, "A data da falta deve estar dentro do semestre.")
    if await db.scalar(
        select(AulaCancelada.id).where(
            AulaCancelada.disciplina_id == disc.id,
            AulaCancelada.data == payload.data,
        )
    ):
        raise HTTPException(
            409,
            "Esta aula está cancelada. Não é possível registrar falta.",
        )
    falta = await encontrar_falta(db, disc.id, payload.data)
    if falta is None:
        falta = FaltaAula(
            disciplina_id=disc.id,
            data=payload.data,
            horas=max(1, disc.horas_por_encontro),
        )
        disc.faltas_atuais_horas += falta.horas
        db.add(falta)
        await db.flush()
    response = resultado(disc, falta)
    await db.commit()
    return response


@router.delete("/{disciplina_id}/{data}", response_model=FaltaResultado)
async def desfazer(
    disciplina_id: uuid.UUID, data: date, db: AsyncSession = Depends(get_db)
):
    """Desfaz uma falta registrada por data, estornando as horas originais."""
    disc = await bloquear_disciplina(db, disciplina_id)
    falta = await encontrar_falta(db, disc.id, data)
    if falta:
        disc.faltas_atuais_horas = max(0, disc.faltas_atuais_horas - falta.horas)
        await db.delete(falta)
    response = resultado(disc, None)
    await db.commit()
    return response
