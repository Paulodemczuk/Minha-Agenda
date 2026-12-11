import uuid
from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field


class FaltaCreate(BaseModel):
    disciplina_id: uuid.UUID
    data: date


class FaltaResponse(FaltaCreate):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    horas: int = Field(gt=0)
    created_at: datetime


class FaltaResultado(BaseModel):
    falta: FaltaResponse | None
    faltas_atuais_horas: int
    aulas_restantes: int
