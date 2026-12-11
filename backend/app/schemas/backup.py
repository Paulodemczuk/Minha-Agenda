import json
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.schemas.aula_cancelada import AulaCanceladaResponse
from app.schemas.avaliacao import AvaliacaoResponse
from app.schemas.disciplina import DisciplinaResponse
from app.schemas.falta_aula import FaltaResponse
from app.schemas.feriado import FeriadoResponse
from app.schemas.semestre import SemestreResponse
from app.schemas.tarefa import TarefaResponse


class DadosBackup(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)
    semestres: list[SemestreResponse] = Field(max_length=10000)
    disciplinas: list[DisciplinaResponse] = Field(max_length=10000)
    feriados: list[FeriadoResponse] = Field(max_length=10000)
    avaliacoes: list[AvaliacaoResponse] = Field(max_length=10000)
    tarefas: list[TarefaResponse] = Field(max_length=10000)
    cancelamentos: list[AulaCanceladaResponse] = Field(max_length=10000)
    faltas: list[FaltaResponse] = Field(max_length=10000)


class Backup(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)
    aplicativo: Literal["minha-agenda"] = "minha-agenda"
    versao: Literal[1] = 1
    exportado_em: datetime
    dados: DadosBackup

    @model_validator(mode="after")
    def validar_numeros_finitos(self):
        json.dumps(self.model_dump(mode="json"), allow_nan=False)
        canceladas = {(a.disciplina_id, a.data) for a in self.dados.cancelamentos}
        horas_por_disciplina = {}
        for falta in self.dados.faltas:
            if (falta.disciplina_id, falta.data) in canceladas:
                raise ValueError("Uma aula cancelada não pode ter falta registrada.")
            horas_por_disciplina[falta.disciplina_id] = (
                horas_por_disciplina.get(falta.disciplina_id, 0) + falta.horas
            )
        for disc in self.dados.disciplinas:
            if horas_por_disciplina.get(disc.id, 0) > disc.faltas_atuais_horas:
                raise ValueError("O total de faltas diverge dos registros por aula.")
        return self
