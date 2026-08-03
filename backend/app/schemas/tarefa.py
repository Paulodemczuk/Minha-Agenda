import uuid
from datetime import date, datetime
from enum import Enum

from pydantic import BaseModel, ConfigDict, Field, field_validator


class ContextoEnum(str, Enum):
    PESSOAL = "PESSOAL"
    ACADEMICO = "ACADEMICO"
    PROFISSIONAL = "PROFISSIONAL"


class StatusTarefaEnum(str, Enum):
    PENDENTE = "PENDENTE"
    CONCLUIDA = "CONCLUIDA"
    TO_DO = "TO_DO"
    IN_PROGRESS = "IN_PROGRESS"
    IN_REVIEW = "IN_REVIEW"
    DONE = "DONE"


class TarefaBase(BaseModel):
    titulo: str = Field(
        ...,
        min_length=1,
        max_length=150,
        description="Título curto da tarefa",
        examples=["Estudar para Prova de Cálculo 1"],
    )
    descricao: str | None = Field(
        None,
        description="Descrição detalhada opcional",
        examples=["Resolver lista de exercícios do capítulo 3"],
    )
    contexto: ContextoEnum = Field(
        ContextoEnum.PESSOAL,
        description="Contexto de negócio da tarefa",
        examples=[ContextoEnum.ACADEMICO],
    )
    esforco: int = Field(
        1,
        ge=1,
        le=5,
        description="Pontuação de esforço de 1 a 5",
        examples=[3],
    )
    data_limite: date | None = Field(
        None,
        description="Data limite de vencimento",
        examples=["2026-08-15"],
    )
    disciplina_id: uuid.UUID | None = Field(
        None, description="ID da disciplina vinculada"
    )
    projeto_id: uuid.UUID | None = Field(None, description="ID do projeto vinculado")
    sprint_id: uuid.UUID | None = Field(None, description="ID da sprint vinculada")

    @field_validator("titulo")
    @classmethod
    def validar_titulo_nao_vazio(cls, value: str) -> str:
        string_limpa = value.strip()
        if not string_limpa:
            raise ValueError(
                "O título da tarefa não pode conter apenas espaços em branco."
            )
        return string_limpa


class TarefaCreate(TarefaBase):
    pass


class TarefaUpdate(BaseModel):
    titulo: str | None = Field(
        None, min_length=1, max_length=150, description="Título curto da tarefa"
    )
    descricao: str | None = Field(None, description="Descrição detalhada opcional")
    contexto: ContextoEnum | None = Field(
        None, description="Contexto de negócio da tarefa"
    )
    esforco: int | None = Field(
        None, ge=1, le=5, description="Pontuação de esforço de 1 a 5"
    )
    data_limite: date | None = Field(None, description="Data limite de vencimento")
    disciplina_id: uuid.UUID | None = Field(
        None, description="ID da disciplina vinculada"
    )
    projeto_id: uuid.UUID | None = Field(None, description="ID do projeto vinculado")
    sprint_id: uuid.UUID | None = Field(None, description="ID da sprint vinculada")
    status: StatusTarefaEnum | None = Field(None, description="Status da tarefa")


class TarefaResponse(TarefaBase):
    id: uuid.UUID
    status: StatusTarefaEnum
    score_urgencia: float | None = Field(
        None, description="Score de Urgência calculado dinamicamente"
    )
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
