import uuid
from enum import Enum

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.models.disciplina import Disciplina
from app.models.tarefa import Tarefa
from app.schemas.tarefa import (
    ContextoEnum,
    StatusTarefaEnum,
    TarefaCreate,
    TarefaResponse,
    TarefaUpdate,
)
from app.services.priorizacao import calcular_score_urgencia

router = APIRouter()

STATUS_CONCLUIDOS = {StatusTarefaEnum.CONCLUIDA.value, StatusTarefaEnum.DONE.value}


async def validar_disciplina_existe(db: AsyncSession, disciplina_id: uuid.UUID) -> None:
    query = select(Disciplina).where(Disciplina.id == disciplina_id)
    res = await db.execute(query)
    if res.scalar_one_or_none() is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Disciplina vinculada não foi encontrada.",
        )


def _montar_resposta_tarefa(tarefa: Tarefa) -> TarefaResponse:
    if tarefa.status in STATUS_CONCLUIDOS:
        score = 0.0
    else:
        score = calcular_score_urgencia(
            contexto=tarefa.contexto,
            esforco=tarefa.esforco,
            data_limite=tarefa.data_limite,
        )
    res = TarefaResponse.model_validate(tarefa)
    res.score_urgencia = score
    return res


@router.post(
    "",
    response_model=TarefaResponse,
    status_code=status.HTTP_201_CREATED,
    include_in_schema=False,
)
@router.post("/", response_model=TarefaResponse, status_code=status.HTTP_201_CREATED)
async def criar_tarefa(
    tarefa_in: TarefaCreate,
    db: AsyncSession = Depends(get_db),
) -> TarefaResponse:
    """Cria uma nova tarefa com cálculo automático do Score de Urgência."""
    if tarefa_in.disciplina_id is not None:
        await validar_disciplina_existe(db, tarefa_in.disciplina_id)

    db_tarefa = Tarefa(
        titulo=tarefa_in.titulo,
        descricao=tarefa_in.descricao,
        contexto=tarefa_in.contexto.value,
        esforco=tarefa_in.esforco,
        data_limite=tarefa_in.data_limite,
        disciplina_id=tarefa_in.disciplina_id,
        projeto_id=tarefa_in.projeto_id,
        sprint_id=tarefa_in.sprint_id,
        status=StatusTarefaEnum.PENDENTE.value,
    )
    db.add(db_tarefa)
    await db.commit()
    await db.refresh(db_tarefa)

    return _montar_resposta_tarefa(db_tarefa)


@router.get(
    "",
    response_model=list[TarefaResponse],
    status_code=status.HTTP_200_OK,
    include_in_schema=False,
)
@router.get("/", response_model=list[TarefaResponse], status_code=status.HTTP_200_OK)
async def listar_tarefas(
    contexto: ContextoEnum | None = None,
    status_val: StatusTarefaEnum | None = Query(None, alias="status"),
    disciplina_id: uuid.UUID | None = None,
    limit: int = Query(
        100, ge=1, le=500, description="Quantidade máxima de registros a retornar"
    ),
    offset: int = Query(0, ge=0, description="Quantidade de registros a pular"),
    db: AsyncSession = Depends(get_db),
) -> list[TarefaResponse]:
    """Lista tarefas com filtros opcionais.

    Ordenadas dinamicamente pelo Score de Urgência (descendente).
    """
    query = select(Tarefa)

    if contexto is not None:
        query = query.where(Tarefa.contexto == contexto.value)
    if status_val is not None:
        query = query.where(Tarefa.status == status_val.value)
    if disciplina_id is not None:
        query = query.where(Tarefa.disciplina_id == disciplina_id)

    res = await db.execute(query)
    tarefas = res.scalars().all()

    respostas = [_montar_resposta_tarefa(t) for t in tarefas]
    respostas.sort(key=lambda item: item.score_urgencia or 0.0, reverse=True)

    paginado = respostas[offset : offset + limit]

    return paginado


@router.get(
    "/{tarefa_id}", response_model=TarefaResponse, status_code=status.HTTP_200_OK
)
async def encontrar_tarefa(
    tarefa_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
) -> TarefaResponse:
    """Obtém os detalhes de uma tarefa específica por seu ID."""
    query = select(Tarefa).where(Tarefa.id == tarefa_id)
    res = await db.execute(query)
    tarefa = res.scalar_one_or_none()
    if tarefa is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Tarefa não encontrada.",
        )
    return _montar_resposta_tarefa(tarefa)


@router.put(
    "/{tarefa_id}", response_model=TarefaResponse, status_code=status.HTTP_200_OK
)
async def editar_tarefa(
    tarefa_id: uuid.UUID,
    tarefa_in: TarefaUpdate,
    db: AsyncSession = Depends(get_db),
) -> TarefaResponse:
    """Atualiza parcialmente os dados de uma tarefa existente e recalcula o Score."""
    query = select(Tarefa).where(Tarefa.id == tarefa_id)
    res = await db.execute(query)
    tarefa = res.scalar_one_or_none()
    if tarefa is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Tarefa não encontrada.",
        )

    dados_atualizacao = tarefa_in.model_dump(exclude_unset=True)

    if (
        "disciplina_id" in dados_atualizacao
        and dados_atualizacao["disciplina_id"] is not None
    ):
        await validar_disciplina_existe(db, dados_atualizacao["disciplina_id"])

    for campo, valor in dados_atualizacao.items():
        if hasattr(tarefa, campo):
            if isinstance(valor, Enum):
                setattr(tarefa, campo, valor.value)
            else:
                setattr(tarefa, campo, valor)

    await db.commit()
    await db.refresh(tarefa)

    return _montar_resposta_tarefa(tarefa)


@router.delete("/{tarefa_id}", status_code=status.HTTP_204_NO_CONTENT)
async def deletar_tarefa(
    tarefa_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
) -> None:
    """Remove permanentemente uma tarefa pelo seu ID."""
    query = select(Tarefa).where(Tarefa.id == tarefa_id)
    res = await db.execute(query)
    tarefa = res.scalar_one_or_none()
    if tarefa is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Tarefa não encontrada.",
        )

    await db.delete(tarefa)
    await db.commit()
