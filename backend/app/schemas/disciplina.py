import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator


class HorarioItem(BaseModel):
    dia_semana: str = Field(..., description="Dia da semana")
    hora_inicio: str = Field(..., description="Horário de início (HH:MM)")
    hora_fim: str = Field(..., description="Horário de término (HH:MM)")


class DisciplinaBase(BaseModel):
    semestre_id: uuid.UUID = Field(..., description="Id do semestre vinculado")
    nome: str = Field(
        ...,
        min_length=1,
        max_length=50,
        description="Nome da disciplina (ex: Cálculo 1)",
    )
    sigla: str | None = Field(
        None, max_length=10, description="Sigla da disciplina (ex: C1)"
    )
    codigo: str | None = Field(
        None, max_length=20, description="Código da disciplina (ex: MAT0025)"
    )
    professor: str | None = Field(None, max_length=50, description="Nome do professor")
    sala: str | None = Field(None, max_length=50, description="Sala/Local da aula")


    cor: str = Field("#006633", max_length=20, description="Cor da disciplina")

    codigo_horario: str | None = Field(
        None, max_length=30, description="Código de horário da disciplina (ex: 24T23)"
    )
    carga_horaria: int = Field(30, ge=1)
    horas_por_encontro: int = Field(2, ge=1)
    limite_faltas_horas: int = Field(
        7, ge=0, description="Limite máximo de faltas em horas"
    )
    faltas_atuais_horas: int = Field(0, ge=0, description="Faltas acumuladas em horas")

    dias_horarios: list[HorarioItem] | None = Field(
        default_factory=list, description="Lista de horários das aulas"
    )

    @field_validator(
        "nome", "sigla", "codigo", "professor", "sala", "codigo_horario", mode="before"
    )
    @classmethod
    def sanitizar_textos(cls, v: str | None) -> str | None:
        if isinstance(v, str):
            v = v.strip()
            if len(v) == 0:
                return None
        return v

    @field_validator("sigla", "codigo", "codigo_horario", mode="after")
    @classmethod
    def converter_maiusculas(cls, v: str | None) -> str | None:
        if isinstance(v, str):
            return v.upper()
        return v

    @field_validator("nome", mode="after")
    @classmethod
    def validar_nome_obrigatorio(cls, v: str) -> str:
        if not v:
            raise ValueError(
                "O nome da disciplina não pode ser vazio ou conter apenas espaços."
            )
        return v


class DisciplinaCreate(DisciplinaBase):
    pass


class DisciplinaUpdate(BaseModel):
    semestre_id: uuid.UUID | None = Field(None, description="Id do semestre vinculado")
    nome: str | None = Field(None, min_length=1, max_length=50)
    sigla: str | None = Field(None, max_length=10)
    codigo: str | None = Field(None, max_length=20)
    professor: str | None = Field(None, max_length=50)
    sala: str | None = Field(None, max_length=50)
    cor: str | None = Field(None, max_length=20)
    codigo_horario: str | None = Field(None, max_length=30)
    carga_horaria: int | None = Field(None, ge=1)
    horas_por_encontro: int | None = Field(None, ge=1)
    limite_faltas_horas: int | None = Field(None, ge=0)
    faltas_atuais_horas: int | None = Field(None, ge=0)
    dias_horarios: list[HorarioItem] | None = Field(None)

    @field_validator(
        "nome", "sigla", "codigo", "professor", "sala", "codigo_horario", mode="before"
    )

    @classmethod
    def sanitizar_textos(cls, v: str | None) -> str | None:
        if isinstance(v, str):
            v = v.strip()
            if len(v) == 0:
                return None
        return v

    @field_validator("sigla", "codigo", "codigo_horario", mode="after")
    @classmethod
    def converter_maiusculas(cls, v: str | None) -> str | None:
        if isinstance(v, str):
            return v.upper()
        return v

    @field_validator("nome", mode="after")
    @classmethod
    def validar_nome_obrigatorio(cls, v: str | None) -> str | None:
        if v is not None and not v:
            raise ValueError(
                "O nome da disciplina não pode ser vazio ou conter apenas espaços."
            )
        return v


class DisciplinaResponse(DisciplinaBase):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    created_at: datetime
    updated_at: datetime


class ResumoAulasResponse(BaseModel):
    disciplina_id: uuid.UUID
    disciplina_nome: str
    total_encontros_previstos: int
    feriados_em_dias_de_aula: int
    aulas_canceladas: int
    encontros_efetivos_reais: int
    limite_faltas_aulas: int
    faltas_atuais_aulas: int
    aulas_restantes_para_reprovar: int
