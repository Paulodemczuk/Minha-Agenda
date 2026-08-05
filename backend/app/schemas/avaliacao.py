import uuid
from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field


class AvaliacaoBase(BaseModel):
    nome: str = Field(
        ...,
        min_length=1,
        max_length=100,
        description="Nome da avaliação (ex: Prova 1, P1, Trabalho Final)",
    )
    data_avaliacao: date | None = Field(
        None, description="Data prevista ou realizada da avaliação"
    )
    peso: float = Field(
        1.0,
        gt=0.0,
        description="Peso da avaliação para cálculo da média ponderada (ex: 1.0, 2.5)",
    )
    nota_obtida: float | None = Field(
        None,
        ge=0.0,
        le=10.0,
        description="Nota obtida pelo aluno na avaliação (0.0 a 10.0)",
    )


class AvaliacaoCreate(AvaliacaoBase):
    pass


class AvaliacaoUpdate(BaseModel):
    nome: str | None = Field(None, min_length=1, max_length=100)
    data_avaliacao: date | None = None
    peso: float | None = Field(None, gt=0.0)
    nota_obtida: float | None = Field(None, ge=0.0, le=10.0)


class AvaliacaoResponse(AvaliacaoBase):
    id: uuid.UUID
    disciplina_id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ResumoMencaoResponse(BaseModel):
    disciplina_id: uuid.UUID
    media_ponderada: float | None = Field(
        None, description="Média ponderada atual das avaliações com nota lançada"
    )
    mencao_atual: str | None = Field(
        None, description="Menção da UnB calculada (SS, MS, MM, MI, II, SR)"
    )
    total_peso_avaliado: float = Field(
        0.0, description="Soma dos pesos das avaliações que já possuem nota"
    )
    total_peso_cadastrado: float = Field(
        0.0, description="Soma total dos pesos de todas as avaliações cadastradas"
    )
    avaliacoes: list[AvaliacaoResponse] = Field(
        default_factory=list, description="Lista de avaliações da disciplina"
    )
