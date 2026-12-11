import uuid
from datetime import date

from pydantic import BaseModel, Field


class ProvaAgendaInfo(BaseModel):
    id: uuid.UUID
    nome: str
    peso: float
    nota_obtida: float | None = None
    data_avaliacao: date | None = None
    nota_alvo_ss: float | None = Field(
        None,
        description="Nota média necessária nas provas pendentes para SS (9.0)",
    )
    nota_alvo_ms: float | None = Field(
        None,
        description="Nota média necessária nas provas pendentes para MS (7.0)",
    )
    nota_alvo_mm: float | None = Field(
        None,
        description="Nota média necessária nas provas pendentes para MM (5.0)",
    )




class AulaAgendaRead(BaseModel):
    disciplina_id: uuid.UUID
    disciplina_nome: str
    sigla: str | None = None
    professor: str | None = None
    cor: str = "#006633"
    sala: str = "UnB Campus"
    horario_inicio: str
    dia_semana: str = Field(
        ...,
        description="Dia da semana (ex: SEG, TER, QUA, QUI, SEX, SAB, DOM)",
    )
    start_slot: int = Field(
        6,
        description="Índice inicial do bloco de horário (0 a 14)",
    )
    span: int = Field(2, description="Quantidade de blocos de aula (ex: 2)")
    horas_por_encontro: int = 2
    limite_faltas_horas: int = 7
    faltas_atuais_horas: int = 0
    falta_registrada: bool = False
    aulas_restantes: int = 3
    status: str = "normal"
    note: str | None = None
    cancellation_id: str | None = None
    tem_prova: bool = False
    prova_info: ProvaAgendaInfo | None = None


class TarefaVincendaRead(BaseModel):
    id: uuid.UUID
    titulo: str
    contexto: str
    data_limite: date
    score_urgencia: float
    esta_atrasada: bool = False
    vence_hoje: bool = False
    vence_amanha: bool = False
    concluida: bool = False


class AgendaResumoResponse(BaseModel):
    data_referencia: date
    aulas_hoje: list[AulaAgendaRead] = Field(default_factory=list)
    aulas_semana: list[AulaAgendaRead] = Field(default_factory=list)
    tarefas_vincendas: list[TarefaVincendaRead] = Field(default_factory=list)
