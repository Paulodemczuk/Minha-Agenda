import re
from datetime import date, datetime, timedelta
from typing import Sequence
from zoneinfo import ZoneInfo

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.disciplina import Disciplina
from app.models.falta_aula import FaltaAula
from app.models.semestre import Semestre
from app.models.tarefa import Tarefa
from app.schemas.agenda import (
    AgendaResumoResponse,
    AulaAgendaRead,
    ProvaAgendaInfo,
    TarefaVincendaRead,
)
from app.services.mencao_service import calcular_nota_necessaria
from app.services.priorizacao import calcular_score_urgencia

UNB_DAY_CODE_MAP: dict[str, str] = {
    "1": "DOM",
    "2": "SEG",
    "3": "TER",
    "4": "QUA",
    "5": "QUI",
    "6": "SEX",
    "7": "SAB",
}

PYTHON_WEEKDAY_MAP: dict[int, str] = {
    0: "SEG",
    1: "TER",
    2: "QUA",
    3: "QUI",
    4: "SEX",
    5: "SAB",
    6: "DOM",
}

SLOT_START_TIMES: list[str] = [
    "08:00",  # M1
    "08:50",  # M2
    "10:00",  # M3
    "10:50",  # M4
    "11:50",  # M5
    "13:00",  # T1
    "14:00",  # T2
    "14:50",  # T3
    "16:00",  # T4
    "16:50",  # T5
    "18:00",  # T6
    "19:00",  # N1
    "19:50",  # N2
    "20:50",  # N3
    "21:50",  # N4
]

SLOT_KEY_MAP: dict[str, int] = {
    "M1": 0, "M2": 1, "M3": 2, "M4": 3, "M5": 4,
    "T1": 5, "T2": 6, "T3": 7, "T4": 8, "T5": 9, "T6": 10,
    "N1": 11, "N2": 12, "N3": 13, "N4": 14,
}


def parse_horarios_disciplina(disc: Disciplina) -> list[dict]:
    """Extrai blocos de aula da disciplina de codigo_horario ou dias_horarios."""
    items: list[dict] = []

    # 1. Tentar parsear codigo_horario (ex: 24T23, 35M12)
    if disc.codigo_horario:
        tokens = disc.codigo_horario.strip().upper().split()
        for token in tokens:
            match = re.match(r"^([2-7]+)([MTN])([1-6]+)$", token)
            if match:
                days_part, shift, slots_part = match.groups()
                slot_chars = list(slots_part)
                first_slot_key = f"{shift}{slot_chars[0]}"
                start_slot = SLOT_KEY_MAP.get(first_slot_key, 6)
                span = len(slot_chars)
                if start_slot < len(SLOT_START_TIMES):
                    horario_inicio = SLOT_START_TIMES[start_slot]
                else:
                    horario_inicio = "14:00"

                for d_char in days_part:
                    day_key = UNB_DAY_CODE_MAP.get(d_char, "SEG")
                    items.append({
                        "dia_semana": day_key,
                        "horario_inicio": horario_inicio,
                        "start_slot": start_slot,
                        "span": span,
                    })

    # 2. Tentar fallback via dias_horarios se nada foi extraído do codigo_horario
    if not items and disc.dias_horarios:
        for dh in disc.dias_horarios:
            if isinstance(dh, dict):
                d_raw = str(dh.get("dia_semana", ""))
                h_inicio = str(dh.get("hora_inicio", "14:00"))
                day_key = UNB_DAY_CODE_MAP.get(d_raw) or PYTHON_WEEKDAY_MAP.get(
                    int(d_raw) - 1 if d_raw.isdigit() else 0, "SEG"
                )
                start_slot = 6
                if h_inicio in SLOT_START_TIMES:
                    start_slot = SLOT_START_TIMES.index(h_inicio)

                h_encontro = (
                    disc.horas_por_encontro if disc.horas_por_encontro > 0 else 2
                )
                span = max(1, h_encontro // 2)



                items.append({
                    "dia_semana": day_key,
                    "horario_inicio": h_inicio,
                    "start_slot": start_slot,
                    "span": span,
                })

    if not items:
        return items

    # Mesclar blocos de aula contíguos no mesmo dia
    # para a mesma disciplina (ex: T6 + N1)
    by_day: dict[str, list[dict]] = {}
    for item in items:
        d_key = item["dia_semana"]
        if d_key not in by_day:
            by_day[d_key] = []
        by_day[d_key].append(item)

    merged_items: list[dict] = []
    for d_key, day_items in by_day.items():
        day_items.sort(key=lambda x: x["start_slot"])
        current = dict(day_items[0])
        for next_item in day_items[1:]:
            if current["start_slot"] + current["span"] == next_item["start_slot"]:
                current["span"] += next_item["span"]
            else:
                merged_items.append(current)
                current = dict(next_item)
        merged_items.append(current)

    return merged_items


async def get_agenda_resumo(
    db: AsyncSession, data_referencia: date | None = None
) -> AgendaResumoResponse:
    """Busca os dados consolidados da agenda:
    1. Aulas do dia de referência e da semana do semestre ativo.
    2. Tarefas vincendas (hoje e amanhã) com Score de Urgência computado.
    """
    if data_referencia is None:
        data_referencia = datetime.now(ZoneInfo("America/Sao_Paulo")).date()

    data_amanha = data_referencia + timedelta(days=1)

    # 1. Buscar estritamente o semestre ativo na data de referência
    stmt_semestre_ativo = (
        select(Semestre.id)
        .where(
            Semestre.data_inicio <= data_referencia,
            Semestre.data_fim >= data_referencia,
        )
        .limit(1)
    )
    res_sem = await db.execute(stmt_semestre_ativo)
    semestre_ativo_id = res_sem.scalar_one_or_none()

    aulas_hoje: list[AulaAgendaRead] = []
    aulas_semana: list[AulaAgendaRead] = []

    # Se NAO houver semestre ativo para a data, NAO retorna nenhuma aula
    if semestre_ativo_id:
        stmt_disciplinas = (
            select(Disciplina)
            .where(Disciplina.semestre_id == semestre_ativo_id)
            .options(selectinload(Disciplina.avaliacoes))
        )
        result_disciplinas = await db.execute(stmt_disciplinas)
        disciplinas: Sequence[Disciplina] = result_disciplinas.scalars().all()

        dia_semana_hoje_key = PYTHON_WEEKDAY_MAP.get(data_referencia.weekday(), "SEG")
        # Domingo da semana contendo data_referencia (0 = Dom, 1 = Seg, ..., 6 = Sab)
        data_domingo_semana = data_referencia - timedelta(
            days=(data_referencia.weekday() + 1) % 7
        )
        faltas = (await db.scalars(select(FaltaAula).where(
            FaltaAula.data >= data_domingo_semana,
            FaltaAula.data <= data_domingo_semana + timedelta(days=6),
        ))).all()
        faltas_por_data = {(f.disciplina_id, f.data) for f in faltas}

        DAY_OFFSET_MAP = {
            "DOM": 0,
            "SEG": 1,
            "TER": 2,
            "QUA": 3,
            "QUI": 4,
            "SEX": 5,
            "SAB": 6,
        }

        for disc in disciplinas:
            # Calcular faltas restantes de forma individual para cada disciplina
            h_per_class = disc.horas_por_encontro if disc.horas_por_encontro > 0 else 2
            limite_faltas_aulas = disc.limite_faltas_horas // h_per_class
            faltas_atuais_aulas = disc.faltas_atuais_horas // h_per_class
            aulas_restantes = max(0, limite_faltas_aulas - faltas_atuais_aulas)

            nota_alvo_mm = calcular_nota_necessaria(disc.avaliacoes, media_alvo=5.0)
            nota_alvo_ms = calcular_nota_necessaria(disc.avaliacoes, media_alvo=7.0)
            nota_alvo_ss = calcular_nota_necessaria(disc.avaliacoes, media_alvo=9.0)

            provas_hoje = [
                a for a in disc.avaliacoes if a.data_avaliacao == data_referencia
            ]

            horarios_parsed = parse_horarios_disciplina(disc)

            for item in horarios_parsed:
                day_key = item["dia_semana"]
                horario = item["horario_inicio"]
                start_slot = item["start_slot"]
                span = item["span"]

                # Verificar se e aula de hoje
                if day_key == dia_semana_hoje_key:
                    prova_info = None
                    tem_prova = False
                    if provas_hoje:
                        p = provas_hoje[0]
                        tem_prova = True
                        prova_info = ProvaAgendaInfo(
                            id=p.id,
                            nome=p.nome,
                            peso=p.peso,
                            nota_obtida=p.nota_obtida,
                            data_avaliacao=p.data_avaliacao,
                            nota_alvo_ss=nota_alvo_ss,
                            nota_alvo_ms=nota_alvo_ms,
                            nota_alvo_mm=nota_alvo_mm,
                        )

                    aulas_hoje.append(
                        AulaAgendaRead(
                            disciplina_id=disc.id,
                            disciplina_nome=disc.nome,
                            sigla=disc.sigla,
                            professor=disc.professor,
                            cor=disc.cor or "#006633",
                            sala=disc.sala or "UnB Campus",
                            horario_inicio=horario,
                            dia_semana=day_key,
                            start_slot=start_slot,
                            span=span,
                            horas_por_encontro=disc.horas_por_encontro,
                            limite_faltas_horas=disc.limite_faltas_horas,
                            faltas_atuais_horas=disc.faltas_atuais_horas,
                            falta_registrada=(
                                disc.id, data_referencia
                            ) in faltas_por_data,
                            aulas_restantes=aulas_restantes,
                            tem_prova=tem_prova,
                            prova_info=prova_info,
                        )
                    )

                # Processar aula da semana combinando data exata do dia da aula
                offset_days = DAY_OFFSET_MAP.get(day_key, 1)
                date_aula_semana = data_domingo_semana + timedelta(days=offset_days)

                provas_dia_semana = [
                    a for a in disc.avaliacoes if a.data_avaliacao == date_aula_semana
                ]
                tem_prova_sem = len(provas_dia_semana) > 0
                prova_info_sem = None
                if tem_prova_sem:
                    p_sem = provas_dia_semana[0]
                    prova_info_sem = ProvaAgendaInfo(
                        id=p_sem.id,
                        nome=p_sem.nome,
                        peso=p_sem.peso,
                        nota_obtida=p_sem.nota_obtida,
                        data_avaliacao=p_sem.data_avaliacao,
                        nota_alvo_ss=nota_alvo_ss,
                        nota_alvo_ms=nota_alvo_ms,
                        nota_alvo_mm=nota_alvo_mm,
                    )

                aulas_semana.append(
                    AulaAgendaRead(
                        disciplina_id=disc.id,
                        disciplina_nome=disc.nome,
                        sigla=disc.sigla,
                        professor=disc.professor,
                        cor=disc.cor or "#006633",
                        sala=disc.sala or "UnB Campus",
                        horario_inicio=horario,
                        dia_semana=day_key,
                        start_slot=start_slot,
                        span=span,
                        horas_por_encontro=disc.horas_por_encontro,
                        limite_faltas_horas=disc.limite_faltas_horas,
                        faltas_atuais_horas=disc.faltas_atuais_horas,
                        falta_registrada=(disc.id, date_aula_semana) in faltas_por_data,
                        aulas_restantes=aulas_restantes,
                        tem_prova=tem_prova_sem,
                        prova_info=prova_info_sem,
                    )
                )



    # 2. Buscar tarefas do período (vincendas, atrasadas e concluídas)
    stmt_tarefas = (
        select(Tarefa)
        .where(
            Tarefa.data_limite.is_not(None),
            Tarefa.data_limite <= data_amanha,
        )
        .order_by(Tarefa.data_limite.asc())
    )
    result_tarefas = await db.execute(stmt_tarefas)
    tarefas: Sequence[Tarefa] = result_tarefas.scalars().all()

    tarefas_vincendas: list[TarefaVincendaRead] = []
    for t in tarefas:
        score = calcular_score_urgencia(
            contexto=t.contexto,
            esforco=t.esforco,
            data_limite=t.data_limite,
            data_referencia=data_referencia,
        )
        tarefas_vincendas.append(
            TarefaVincendaRead(
                id=t.id,
                titulo=t.titulo,
                contexto=t.contexto,
                data_limite=t.data_limite,
                score_urgencia=score,
                esta_atrasada=(
                    t.data_limite < data_referencia and t.status != "CONCLUIDA"
                ),
                vence_hoje=(t.data_limite == data_referencia),
                vence_amanha=(t.data_limite == data_amanha),
                concluida=(t.status == "CONCLUIDA"),
            )
        )

    tarefas_vincendas.sort(key=lambda x: x.score_urgencia, reverse=True)
    aulas_hoje.sort(key=lambda x: (x.start_slot, x.horario_inicio.zfill(5)))

    return AgendaResumoResponse(


        data_referencia=data_referencia,
        aulas_hoje=aulas_hoje,
        aulas_semana=aulas_semana,
        tarefas_vincendas=tarefas_vincendas,
    )
