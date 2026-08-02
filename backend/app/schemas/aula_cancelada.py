import uuid
from datetime import date, datetime

from pydantic import BaseModel, ConfigDict


class AulaCanceladaBase(BaseModel):
    data: date
    motivo: str | None = None


class AulaCanceladaCreate(AulaCanceladaBase):
    pass


class AulaCanceladaResponse(AulaCanceladaBase):
    id: uuid.UUID
    disciplina_id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
