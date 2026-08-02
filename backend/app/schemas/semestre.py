import uuid
from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class SemestreBase(BaseModel):
    nome: str = Field(
        ..., min_length=1, max_length=50, description="Nome do semestre (ex: 2026.2)"
    )
    data_inicio: date = Field(..., description="Data de inicio do Semestre")
    data_fim: date = Field(..., description="Data de fim do Semestre")

    @field_validator("nome", mode="before")
    @classmethod
    def sanitizar_nome(cls, v: str | None) -> str | None:
        if isinstance(v, str):
            v = v.strip()
            if len(v) == 0:
                raise ValueError(
                    "O nome do semestre não pode ser vazio ou conter apenas espaços."
                )
        return v

    @model_validator(mode="after")
    def validar_intervalo_datas(self) -> "SemestreBase":
        if self.data_inicio >= self.data_fim:
            raise ValueError("A data de término deve ser posterior à data de início.")

        return self


class SemestreCreate(SemestreBase):
    pass


class SemestreUpdate(BaseModel):
    nome: str | None = Field(
        None, min_length=1, max_length=50, description="Nome do semestre (ex: 2026.2)"
    )
    data_inicio: date | None = Field(None, description="Data de inicio do Semestre")
    data_fim: date | None = Field(None, description="Data de fim do Semestre")

    @field_validator("nome", mode="before")
    @classmethod
    def sanitizar_nome(cls, v: str | None) -> str | None:
        if isinstance(v, str):
            v = v.strip()
            if len(v) == 0:
                raise ValueError(
                    "O nome do semestre não pode ser vazio ou conter apenas espaços."
                )
        return v

    @model_validator(mode="after")
    def validar_intervalo_datas(self) -> "SemestreUpdate":
        if self.data_inicio is not None and self.data_fim is not None:
            if self.data_inicio >= self.data_fim:
                raise ValueError(
                    "A data de término deve ser posterior à data de início."
                )

        return self


class SemestreResponse(SemestreBase):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    created_at: datetime
    updated_at: datetime
