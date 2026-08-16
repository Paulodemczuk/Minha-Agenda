import uuid
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.models.semestre import Semestre
from app.schemas.semestre import (
    SemestreCreate,
    SemestreResponse,
    SemestreUpdate,
)

router = APIRouter()


async def validar_sobreposicao_e_nome(
    db: AsyncSession,
    nome: str,
    data_inicio: date,
    data_fim: date,
    semestre_id: uuid.UUID | None = None,
) -> None:
    query_nome = select(Semestre).where(Semestre.nome == nome)
    if semestre_id is not None:
        query_nome = query_nome.where(Semestre.id != semestre_id)
    res_nome = await db.execute(query_nome)
    if res_nome.first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Já existe um semestre cadastrado com este nome.",
        )

    query_datas = select(Semestre).where(
        and_(
            Semestre.data_inicio < data_fim,
            Semestre.data_fim > data_inicio,
        )
    )
    if semestre_id is not None:
        query_datas = query_datas.where(Semestre.id != semestre_id)
    res_data = await db.execute(query_datas)
    if res_data.first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="O período informado se sobrepõe a um semestre já existente.",
        )


@router.post(
    "",
    response_model=SemestreResponse,
    status_code=status.HTTP_201_CREATED,
    include_in_schema=False,
)
@router.post("/", response_model=SemestreResponse, status_code=status.HTTP_201_CREATED)
async def criar_semestre(
    semestre_in: SemestreCreate,
    db: AsyncSession = Depends(get_db),
) -> Semestre:
    """Cria um novo semestre com validação de nome e sobreposição de datas."""
    await validar_sobreposicao_e_nome(
        db,
        nome=semestre_in.nome,
        data_inicio=semestre_in.data_inicio,
        data_fim=semestre_in.data_fim,
    )

    db_semestre = Semestre(
        nome=semestre_in.nome,
        data_inicio=semestre_in.data_inicio,
        data_fim=semestre_in.data_fim,
    )
    db.add(db_semestre)
    await db.commit()
    await db.refresh(db_semestre)
    return db_semestre


@router.get(
    "",
    response_model=list[SemestreResponse],
    status_code=status.HTTP_200_OK,
    include_in_schema=False,
)
@router.get("/", response_model=list[SemestreResponse], status_code=status.HTTP_200_OK)
async def listar_semestres(
    db: AsyncSession = Depends(get_db),
) -> list[Semestre]:
    """Lista todos os semestres cadastrados ordenados por data de início."""
    query = select(Semestre).order_by(Semestre.data_inicio.desc())
    res = await db.execute(query)

    return list(res.scalars().all())


@router.get(
    "/{semestre_id}", response_model=SemestreResponse, status_code=status.HTTP_200_OK
)
async def encontrar_semestre(
    semestre_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
) -> Semestre:
    """Obtém os detalhes de um semestre específico por seu ID."""
    query = select(Semestre).where(Semestre.id == semestre_id)
    res = await db.execute(query)
    semestre = res.scalar_one_or_none()
    if semestre is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Semestre não encontrado.",
        )
    return semestre


@router.put(
    "/{semestre_id}", response_model=SemestreResponse, status_code=status.HTTP_200_OK
)
async def editar_semestre(
    semestre_id: uuid.UUID,
    semestre_in: SemestreUpdate,
    db: AsyncSession = Depends(get_db),
) -> Semestre:
    """Atualiza parcialmente os dados de um semestre existente."""
    query = select(Semestre).where(Semestre.id == semestre_id)
    res = await db.execute(query)
    semestre = res.scalar_one_or_none()
    if semestre is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Semestre não encontrado.",
        )

    nome_validar = semestre_in.nome if semestre_in.nome is not None else semestre.nome
    inicio_validar = (
        semestre_in.data_inicio
        if semestre_in.data_inicio is not None
        else semestre.data_inicio
    )
    fim_validar = (
        semestre_in.data_fim if semestre_in.data_fim is not None else semestre.data_fim
    )

    if inicio_validar >= fim_validar:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A data de término deve ser posterior à data de início.",
        )

    await validar_sobreposicao_e_nome(
        db,
        nome=nome_validar,
        data_inicio=inicio_validar,
        data_fim=fim_validar,
        semestre_id=semestre_id,
    )

    if semestre_in.nome is not None:
        semestre.nome = semestre_in.nome
    if semestre_in.data_inicio is not None:
        semestre.data_inicio = semestre_in.data_inicio
    if semestre_in.data_fim is not None:
        semestre.data_fim = semestre_in.data_fim

    await db.commit()
    await db.refresh(semestre)
    return semestre


@router.delete("/{semestre_id}", status_code=status.HTTP_204_NO_CONTENT)
async def deletar_semestre(
    semestre_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
) -> None:
    """Remove permanentemente um semestre letivo pelo seu ID."""
    query = select(Semestre).where(Semestre.id == semestre_id)
    res = await db.execute(query)
    semestre = res.scalar_one_or_none()
    if semestre is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Semestre não encontrado.",
        )

    await db.delete(semestre)
    await db.commit()
