import uuid
from datetime import date, datetime

from pydantic import BaseModel, ConfigDict


class FeriadoBase(BaseModel):
    data: date
    nome: str
    tipo: str = "nacional"


class FeriadoCreate(FeriadoBase):
    pass


class FeriadoResponse(FeriadoBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class SincronizarFeriadosResponse(BaseModel):
    ano: int
    feriados_importados: int
    mensagem: str
