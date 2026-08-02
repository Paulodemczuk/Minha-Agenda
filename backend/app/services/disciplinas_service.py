import uuid
from datetime import timedelta
from typing import Any

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.aula_cancelada import AulaCancelada
from app.models.disciplina import Disciplina
from app.models.feriado import Feriado
from app.models.semestre import Semestre

MAPA_DIAS_PYTHON = {
    0: "segunda",
    1: "terca",
    2: "quarta",
    3: "quinta",
    4: "sexta",
    5: "sabado",
    6: "domingo",
}


async def calcular_resumo_aulas(
    db: AsyncSession, disciplina_id: uuid.UUID
) -> dict[str, Any]:
    """Calcula o resumo de encontros reais descontando feriados e aulas canceladas."""
    query_disc = select(Disciplina).where(Disciplina.id == disciplina_id)
    res_disc = await db.execute(query_disc)
    disciplina = res_disc.scalar_one_or_none()
    if disciplina is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Disciplina não encontrada.",
        )

    query_sem = select(Semestre).where(Semestre.id == disciplina.semestre_id)
    res_sem = await db.execute(query_sem)
    semestre = res_sem.scalar_one_or_none()
    if semestre is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Semestre não encontrado.",
        )

    dias_semana_aula: set[str] = set()
    if disciplina.dias_horarios:
        for item in disciplina.dias_horarios:
            if isinstance(item, dict) and "dia_semana" in item:
                dias_semana_aula.add(item["dia_semana"])

    datas_encontro_bruto: list[Any] = []
    if dias_semana_aula:
        curr = semestre.data_inicio
        while curr <= semestre.data_fim:
            nome_dia = MAPA_DIAS_PYTHON.get(curr.weekday())
            if nome_dia in dias_semana_aula:
                datas_encontro_bruto.append(curr)
            curr += timedelta(days=1)

    query_feriados = select(Feriado.data).where(
        Feriado.data >= semestre.data_inicio,
        Feriado.data <= semestre.data_fim,
    )
    res_feriados = await db.execute(query_feriados)
    feriados_set = set(res_feriados.scalars().all())

    query_canc = select(AulaCancelada.data).where(
        AulaCancelada.disciplina_id == disciplina_id
    )
    res_canc = await db.execute(query_canc)
    canceladas_set = set(res_canc.scalars().all())

    feriados_em_dias_aula = sum(1 for d in datas_encontro_bruto if d in feriados_set)
    aulas_canceladas_count = sum(1 for d in datas_encontro_bruto if d in canceladas_set)

    encontros_efetivos = (
        len(datas_encontro_bruto) - feriados_em_dias_aula - aulas_canceladas_count
    )
    encontros_efetivos = max(0, encontros_efetivos)

    h_per_class = (
        disciplina.horas_por_encontro if disciplina.horas_por_encontro > 0 else 2
    )
    limite_faltas_aulas = disciplina.limite_faltas_horas // h_per_class
    faltas_atuais_aulas = disciplina.faltas_atuais_horas // h_per_class
    aulas_restantes = max(0, limite_faltas_aulas - faltas_atuais_aulas)

    return {
        "disciplina_id": disciplina.id,
        "disciplina_nome": disciplina.nome,
        "total_encontros_previstos": len(datas_encontro_bruto),
        "feriados_em_dias_de_aula": feriados_em_dias_aula,
        "aulas_canceladas": aulas_canceladas_count,
        "encontros_efetivos_reais": encontros_efetivos,
        "limite_faltas_aulas": limite_faltas_aulas,
        "faltas_atuais_aulas": faltas_atuais_aulas,
        "aulas_restantes_para_reprovar": aulas_restantes,
    }
