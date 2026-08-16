import uuid

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_ciclo_vida_avaliacoes_e_mencao_unb(client: AsyncClient):
    # 1. Criar Semestre
    sem_payload = {
        "nome": "2026.1",
        "data_inicio": "2026-03-09",
        "data_fim": "2026-07-15",
    }
    sem_res = await client.post("/api/v1/semestres/", json=sem_payload)
    assert sem_res.status_code == 201
    semestre_id = sem_res.json()["id"]

    # 2. Criar Disciplina
    disc_payload = {
        "semestre_id": semestre_id,
        "nome": "Cálculo 1",
        "sigla": "C1",
        "codigo": "MAT0025",
        "carga_horaria": 60,
        "horas_por_encontro": 2,
    }
    disc_res = await client.post("/api/v1/disciplinas/", json=disc_payload)
    assert disc_res.status_code == 201
    disciplina_id = disc_res.json()["id"]

    # 3. Cadastrar Prova 1 (peso 1.0, nota 8.5)
    p1_payload = {
        "nome": "Prova 1 (P1)",
        "data_avaliacao": "2026-04-15",
        "peso": 1.0,
        "nota_obtida": 8.5,
    }
    p1_res = await client.post(
        f"/api/v1/disciplinas/{disciplina_id}/avaliacoes", json=p1_payload
    )
    assert p1_res.status_code == 201
    p1_data = p1_res.json()
    assert p1_data["nome"] == "Prova 1 (P1)"
    assert p1_data["nota_obtida"] == 8.5
    p1_id = p1_data["id"]

    # 4. Cadastrar Prova 2 (peso 2.0, nota 10.0)
    p2_payload = {
        "nome": "Prova 2 (P2)",
        "data_avaliacao": "2026-06-20",
        "peso": 2.0,
        "nota_obtida": 10.0,
    }
    p2_res = await client.post(
        f"/api/v1/disciplinas/{disciplina_id}/avaliacoes", json=p2_payload
    )
    assert p2_res.status_code == 201
    p2_id = p2_res.json()["id"]

    # 5. Listar Avaliações
    list_res = await client.get(f"/api/v1/disciplinas/{disciplina_id}/avaliacoes")
    assert list_res.status_code == 200
    avaliacoes = list_res.json()
    assert len(avaliacoes) == 2

    # 6. Consultar Resumo da Menção UnB ((8.5*1 + 10*2)/3 = 28.5/3 = 9.5 -> SS)
    mencao_res = await client.get(
        f"/api/v1/disciplinas/{disciplina_id}/resumo-mencao"
    )
    assert mencao_res.status_code == 200
    mencao_data = mencao_res.json()
    assert mencao_data["media_ponderada"] == 9.5
    assert mencao_data["mencao_atual"] == "SS"
    assert mencao_data["total_peso_avaliado"] == 3.0
    assert mencao_data["total_peso_cadastrado"] == 3.0

    # 7. Atualizar Nota da P1 para 5.0 -> Média vira (5*1 + 10*2)/3 = 25/3 = 8.33 -> MS
    update_res = await client.put(
        f"/api/v1/avaliacoes/{p1_id}", json={"nota_obtida": 5.0}
    )
    assert update_res.status_code == 200
    assert update_res.json()["nota_obtida"] == 5.0

    mencao_updated = await client.get(
        f"/api/v1/disciplinas/{disciplina_id}/resumo-mencao"
    )
    assert mencao_updated.json()["media_ponderada"] == 8.33
    assert mencao_updated.json()["mencao_atual"] == "MS"

    # 8. Excluir Prova 2
    del_res = await client.delete(f"/api/v1/avaliacoes/{p2_id}")
    assert del_res.status_code == 204

    list_after_del = await client.get(
        f"/api/v1/disciplinas/{disciplina_id}/avaliacoes"
    )
    assert len(list_after_del.json()) == 1


@pytest.mark.asyncio
async def test_avaliacao_duplicada_mesmo_nome(client: AsyncClient):
    # Criar Semestre e Disciplina
    sem_res = await client.post(
        "/api/v1/semestres/",
        json={"nome": "2026.2", "data_inicio": "2026-08-01", "data_fim": "2026-12-15"},
    )
    sem_id = sem_res.json()["id"]

    disc_res = await client.post(
        "/api/v1/disciplinas/",
        json={"semestre_id": sem_id, "nome": "Física 1"},
    )
    disc_id = disc_res.json()["id"]

    p_payload = {"nome": "Trabalho 1", "peso": 1.0}
    res1 = await client.post(
        f"/api/v1/disciplinas/{disc_id}/avaliacoes", json=p_payload
    )
    assert res1.status_code == 201

    res2 = await client.post(
        f"/api/v1/disciplinas/{disc_id}/avaliacoes", json=p_payload
    )
    assert res2.status_code == 400
    assert "Já existe uma avaliação" in res2.json()["detail"]


@pytest.mark.asyncio
async def test_avaliacao_disciplina_nao_encontrada(client: AsyncClient):
    fake_id = uuid.uuid4()
    res = await client.get(f"/api/v1/disciplinas/{fake_id}/avaliacoes")
    assert res.status_code == 404


@pytest.mark.asyncio
async def test_obter_resumos_mencao_bulk(client: AsyncClient):
    # Criar Semestre
    sem_res = await client.post(
        "/api/v1/semestres/",
        json={
            "nome": "2026.1-Bulk",
            "data_inicio": "2026-03-01",
            "data_fim": "2026-07-15",
        },
    )
    assert sem_res.status_code == 201
    sem_id = sem_res.json()["id"]

    # Criar 2 Disciplinas
    d1 = await client.post(
        "/api/v1/disciplinas/",
        json={"semestre_id": sem_id, "nome": "Cálculo 1", "sigla": "CALC1"},
    )
    d2 = await client.post(
        "/api/v1/disciplinas/",
        json={"semestre_id": sem_id, "nome": "Álgebra Linear", "sigla": "ALIN"},
    )
    d1_id = d1.json()["id"]
    d2_id = d2.json()["id"]

    # Adicionar Avaliação com nota na D1 (Nota 10, peso 2) -> SS
    await client.post(
        f"/api/v1/disciplinas/{d1_id}/avaliacoes",
        json={"nome": "Prova 1", "peso": 2.0, "nota_obtida": 10.0},
    )

    # Chamar rota em lote por semestre
    bulk_res = await client.get(
        f"/api/v1/disciplinas/resumo-mencao/bulk?semestre_id={sem_id}"
    )
    assert bulk_res.status_code == 200
    resumos = bulk_res.json()
    assert len(resumos) == 2

    resumo_d1 = next(r for r in resumos if r["disciplina_id"] == d1_id)
    assert resumo_d1["mencao_atual"] == "SS"
    assert resumo_d1["media_ponderada"] == 10.0

    resumo_d2 = next(r for r in resumos if r["disciplina_id"] == d2_id)
    assert resumo_d2["mencao_atual"] is None
    assert resumo_d2["total_peso_cadastrado"] == 0.0

