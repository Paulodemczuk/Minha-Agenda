from datetime import date, timedelta

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_obter_resumo_agenda(client: AsyncClient):
    data_hoje = date.today()
    data_hoje_str = data_hoje.isoformat()
    data_amanha_str = (data_hoje + timedelta(days=1)).isoformat()

    data_inicio_sem = (data_hoje - timedelta(days=30)).isoformat()
    data_fim_sem = (data_hoje + timedelta(days=90)).isoformat()

    # 1. Criar Semestre
    sem_payload = {
        "nome": "2026.1",
        "data_inicio": data_inicio_sem,
        "data_fim": data_fim_sem,
    }
    sem_res = await client.post("/api/v1/semestres/", json=sem_payload)
    assert sem_res.status_code == 201
    semestre_id = sem_res.json()["id"]


    # 2. Criar Disciplina com Horário
    # Determinar dia_semana UnB de hoje (1=Dom, 2=Seg, 3=Ter, etc.)
    w = data_hoje.weekday()
    dia_unb_str = "1" if w == 6 else str(w + 2)

    disc_payload = {
        "semestre_id": semestre_id,
        "nome": "Cálculo 1",
        "sigla": "C1",
        "codigo": "MAT0025",
        "carga_horaria": 60,
        "horas_por_encontro": 2,
        "dias_horarios": [
            {"dia_semana": dia_unb_str, "hora_inicio": "14:00", "hora_fim": "16:00"}
        ],
    }
    disc_res = await client.post("/api/v1/disciplinas/", json=disc_payload)
    assert disc_res.status_code == 201
    disciplina_id = disc_res.json()["id"]

    # 3. Cadastrar Prova para Hoje (peso 3.0, sem nota lançada)
    prova_payload = {
        "nome": "Prova 1 (P1)",
        "data_avaliacao": data_hoje_str,
        "peso": 3.0,
        "nota_obtida": None,
    }
    prova_res = await client.post(
        f"/api/v1/disciplinas/{disciplina_id}/avaliacoes", json=prova_payload
    )
    assert prova_res.status_code == 201

    # 4. Cadastrar Tarefa para Hoje e Tarefa para Amanhã
    t1_payload = {
        "titulo": "Entregar Lista de Cálculo",
        "contexto": "ACADEMICO",
        "esforco": 3,
        "data_limite": data_hoje_str,
    }
    t1_res = await client.post("/api/v1/tarefas/", json=t1_payload)
    assert t1_res.status_code == 201

    t2_payload = {
        "titulo": "Relatório de Física",
        "contexto": "ACADEMICO",
        "esforco": 2,
        "data_limite": data_amanha_str,
    }
    t2_res = await client.post("/api/v1/tarefas/", json=t2_payload)
    assert t2_res.status_code == 201

    # 5. Obter Resumo da Agenda
    agenda_res = await client.get(
        "/api/v1/agenda/resumo", params={"data_referencia": data_hoje_str}
    )
    assert agenda_res.status_code == 200
    data = agenda_res.json()

    assert data["data_referencia"] == data_hoje_str
    assert len(data["aulas_hoje"]) >= 1

    aula_hoje = data["aulas_hoje"][0]
    assert aula_hoje["disciplina_nome"] == "Cálculo 1"
    assert aula_hoje["tem_prova"] is True
    assert aula_hoje["prova_info"] is not None
    assert aula_hoje["prova_info"]["nome"] == "Prova 1 (P1)"
    # Para MS (7.0), nota necessária deve ser 7.0 (já que não há outras notas)
    assert aula_hoje["prova_info"]["nota_alvo_ms"] == 7.0

    assert len(data["tarefas_vincendas"]) == 2
    titulos = [t["titulo"] for t in data["tarefas_vincendas"]]
    assert "Entregar Lista de Cálculo" in titulos
    assert "Relatório de Física" in titulos
