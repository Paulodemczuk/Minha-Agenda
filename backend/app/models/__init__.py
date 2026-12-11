from app.db.base import Base
from app.models.aula_cancelada import AulaCancelada
from app.models.avaliacao import Avaliacao
from app.models.disciplina import Disciplina
from app.models.falta_aula import FaltaAula
from app.models.feriado import Feriado
from app.models.semestre import Semestre
from app.models.tarefa import Tarefa

__all__ = [
    "Base",
    "Semestre",
    "Disciplina",
    "Feriado",
    "AulaCancelada",
    "Tarefa",
    "Avaliacao",
    "FaltaAula",
]
