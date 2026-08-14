import math
from datetime import date, datetime
from zoneinfo import ZoneInfo

PESOS_CONTEXTO = {
    "PROFISSIONAL": 3,
    "ACADEMICO": 2,
    "PESSOAL": 1,
}

DIAS_PADRAO_SEM_PRAZO = 14.0


def get_today_brasilia() -> date:
    return datetime.now(ZoneInfo("America/Sao_Paulo")).date()


def calcular_score_urgencia(
    contexto: str,
    esforco: int,
    data_limite: date | None,
    data_referencia: date | None = None,
) -> float:
    """Calcula o Score de Urgência de uma tarefa com base no contexto,
    esforco e prazo limite.

    Fórmula:
    - Sem prazo (None): S = (C * E) / 14
    - Atrasada (D < 0): S = (C * E) * (10 + |D|)
    - Vence Hoje (D = 0): S = (C * E) * 5
    - Futura (D > 0): S = (C * E) / sqrt(D)
    """
    if data_referencia is None:
        data_referencia = get_today_brasilia()

    contexto_str = str(contexto).upper()
    peso_c = PESOS_CONTEXTO.get(contexto_str, 1)

    esforco_e = max(1, min(5, esforco))

    if data_limite is None:
        score = (peso_c * esforco_e) / DIAS_PADRAO_SEM_PRAZO
        return round(score, 4)

    dias_d = (data_limite - data_referencia).days

    if dias_d < 0:
        score = (peso_c * esforco_e) * (10 + abs(dias_d))
    elif dias_d == 0:
        score = (peso_c * esforco_e) * 5
    else:
        score = (peso_c * esforco_e) / math.sqrt(dias_d)

    return round(float(score), 4)
