import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_crud_disciplina(client: AsyncClient):
    # 1. Criar semestre pai
    res_sem = await client.post(
        "/api/v1/semestres/",
        json={
            "nome": "2026.1",
            "data_inicio": "2026-03-01",
            "data_fim": "2026-07-15",
        },
    )
    assert res_sem.status_code == 201
    semestre_id = res_sem.json()["id"]

    # 2. Criar disciplina com código de horário UnB (24T23)
    res_disc = await client.post(
        "/api/v1/disciplinas/",
        json={
            "semestre_id": semestre_id,
            "nome": "Estruturas de Dados 2",
            "sigla": "EDA2",
            "codigo": "CIC0004",
            "codigo_horario": "24T23",
            "cor": "#006633",
        },
    )
    assert res_disc.status_code == 201
    disc_data = res_disc.json()
    disciplina_id = disc_data["id"]
    assert disc_data["nome"] == "Estruturas de Dados 2"
    assert disc_data["carga_horaria"] == 60

    # 3. Testar validação de choque de horário (mesmo horário 24T23)
    res_choque = await client.post(
        "/api/v1/disciplinas/",
        json={
            "semestre_id": semestre_id,
            "nome": "Cálculo 1",
            "sigla": "MAT1",
            "codigo_horario": "24T23",
        },
    )
    assert res_choque.status_code == 400
    assert "Choque de horário" in res_choque.json()["detail"]

    # 4. Registrar aula cancelada
    res_canc = await client.post(
        f"/api/v1/disciplinas/{disciplina_id}/cancelamentos",
        json={
            "data": "2026-04-15",
            "motivo": "Seminário Acadêmico",
        },
    )
    assert res_canc.status_code == 201
    canc_id = res_canc.json()["id"]

    # 5. Listar cancelamentos
    res_list_canc = await client.get(
        f"/api/v1/disciplinas/{disciplina_id}/cancelamentos"
    )
    assert res_list_canc.status_code == 200
    assert len(res_list_canc.json()) == 1

    # 6. Obter resumo de aulas efetivas
    res_resumo = await client.get(f"/api/v1/disciplinas/{disciplina_id}/resumo-aulas")
    assert res_resumo.status_code == 200
    resumo_data = res_resumo.json()
    assert resumo_data["total_encontros_previstos"] > 0
    assert resumo_data["aulas_canceladas"] == 1

    # 7. Testar edição parcial de disciplina (troca de nome e alteração de semestre)
    res_sem2 = await client.post(
        "/api/v1/semestres/",
        json={
            "nome": "2026.2",
            "data_inicio": "2026-08-01",
            "data_fim": "2026-12-15",
        },
    )
    assert res_sem2.status_code == 201
    sem2_id = res_sem2.json()["id"]

    res_edit = await client.put(
        f"/api/v1/disciplinas/{disciplina_id}",
        json={
            "nome": "Estruturas de Dados Avançadas",
            "semestre_id": sem2_id,
        },
    )
    assert res_edit.status_code == 200
    assert res_edit.json()["nome"] == "Estruturas de Dados Avançadas"
    assert res_edit.json()["semestre_id"] == sem2_id

    # 8. Remover cancelamento
    res_del_canc = await client.delete(
        f"/api/v1/disciplinas/{disciplina_id}/cancelamentos/{canc_id}"
    )
    assert res_del_canc.status_code == 204

    # 9. Deletar disciplina
    res_del = await client.delete(f"/api/v1/disciplinas/{disciplina_id}")
    assert res_del.status_code == 204
