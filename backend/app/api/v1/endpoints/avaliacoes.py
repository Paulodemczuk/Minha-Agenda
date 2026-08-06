import uuid
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.models.avaliacao import Avaliacao
from app.models.disciplina import Disciplina
from app.schemas.avaliacao import (
    AvaliacaoCreate,
    AvaliacaoResponse,
    AvaliacaoUpdate,
    ResumoMencaoResponse,
)
from app.services.mencao_service import calcular_resumo_mencao

router = APIRouter()


@router.post(
    "/disciplinas/{disciplina_id}/avaliacoes",
    response_model=AvaliacaoResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cadastrar nova avaliação em uma disciplina",
)
async def criar_avaliacao(
    disciplina_id: uuid.UUID,
    avaliacao_in: AvaliacaoCreate,
    db: AsyncSession = Depends(get_db),
) -> Any:
    """Cadastra uma prova, trabalho ou avaliação vinculada a uma disciplina."""
    result = await db.execute(
        select(Disciplina).where(Disciplina.id == disciplina_id)
    )
    disciplina = result.scalar_one_or_none()
    if not disciplina:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Disciplina não encontrada.",
        )

    dup_result = await db.execute(
        select(Avaliacao).where(
            Avaliacao.disciplina_id == disciplina_id,
            Avaliacao.nome == avaliacao_in.nome,
        )
    )
    if dup_result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Já existe uma avaliação com este nome nesta disciplina.",
        )

    db_obj = Avaliacao(
        disciplina_id=disciplina_id,
        **avaliacao_in.model_dump(),
    )
    db.add(db_obj)
    await db.commit()
    await db.refresh(db_obj)
    return db_obj


@router.get(
    "/disciplinas/{disciplina_id}/avaliacoes",
    response_model=list[AvaliacaoResponse],
    summary="Listar todas as avaliações de uma disciplina",
)
async def listar_avaliacoes_disciplina(
    disciplina_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
) -> Any:
    """Retorna todas as avaliações cadastradas em uma determinada disciplina."""
    result = await db.execute(
        select(Disciplina).where(Disciplina.id == disciplina_id)
    )
    if not result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Disciplina não encontrada.",
        )

    avaliacoes_result = await db.execute(
        select(Avaliacao)
        .where(Avaliacao.disciplina_id == disciplina_id)
        .order_by(
            Avaliacao.data_avaliacao.asc().nulls_last(),
            Avaliacao.created_at.asc(),
        )
    )
    return avaliacoes_result.scalars().all()


@router.get(
    "/disciplinas/{disciplina_id}/resumo-mencao",
    response_model=ResumoMencaoResponse,
    summary="Obter resumo de notas e cálculo de Menção UnB da disciplina",
)
async def obter_resumo_mencao(
    disciplina_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
) -> Any:
    """Calcula a média ponderada atual e a Menção oficial UnB (SS, MS, MM, MI, II, SR)

    para a disciplina com base nas avaliações que possuem nota lançada.
    """
    result = await db.execute(
        select(Disciplina).where(Disciplina.id == disciplina_id)
    )
    if not result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Disciplina não encontrada.",
        )

    avaliacoes_result = await db.execute(
        select(Avaliacao)
        .where(Avaliacao.disciplina_id == disciplina_id)
        .order_by(
            Avaliacao.data_avaliacao.asc().nulls_last(),
            Avaliacao.created_at.asc(),
        )
    )
    avaliacoes = avaliacoes_result.scalars().all()
    return calcular_resumo_mencao(disciplina_id, avaliacoes)


@router.put(
    "/avaliacoes/{avaliacao_id}",
    response_model=AvaliacaoResponse,
    summary="Atualizar dados ou nota obtida em uma avaliação",
)
async def atualizar_avaliacao(
    avaliacao_id: uuid.UUID,
    avaliacao_in: AvaliacaoUpdate,
    db: AsyncSession = Depends(get_db),
) -> Any:
    """Atualiza informações de uma avaliação ou realiza o lançamento de sua nota."""
    result = await db.execute(select(Avaliacao).where(Avaliacao.id == avaliacao_id))
    avaliacao = result.scalar_one_or_none()
    if not avaliacao:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Avaliação não encontrada.",
        )

    if avaliacao_in.nome is not None and avaliacao_in.nome != avaliacao.nome:
        dup_result = await db.execute(
            select(Avaliacao).where(
                Avaliacao.disciplina_id == avaliacao.disciplina_id,
                Avaliacao.nome == avaliacao_in.nome,
                Avaliacao.id != avaliacao_id,
            )
        )
        if dup_result.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Já existe uma avaliação com este nome nesta disciplina.",
            )

    update_data = avaliacao_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(avaliacao, field, value)

    await db.commit()
    await db.refresh(avaliacao)
    return avaliacao


@router.delete(
    "/avaliacoes/{avaliacao_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Excluir uma avaliação",
)
async def excluir_avaliacao(
    avaliacao_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
) -> None:
    """Remove uma avaliação de uma disciplina."""
    result = await db.execute(select(Avaliacao).where(Avaliacao.id == avaliacao_id))
    avaliacao = result.scalar_one_or_none()
    if not avaliacao:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Avaliação não encontrada.",
        )

    await db.delete(avaliacao)
    await db.commit()
