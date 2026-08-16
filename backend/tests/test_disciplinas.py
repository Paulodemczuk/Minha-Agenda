import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_crud_disciplina(client: AsyncClient):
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

    res_disc = await client.post(
        "/api/v1/disciplinas/",
        json={
            "semestre_id": semestre_id,
            "nome": "Estruturas de Dados 2",
            "sigla": "EDA2",
            "codigo": "CIC0004",
            "professor": "Prof. Eduardo",
            "sala": "PAT AT 04/12",
            "codigo_horario": "24T23",
            "cor": "#006633",
        },
    )
    assert res_disc.status_code == 201
    disc_data = res_disc.json()
    disciplina_id = disc_data["id"]
    assert disc_data["nome"] == "Estruturas de Dados 2"
    assert disc_data["sala"] == "PAT AT 04/12"
    assert disc_data["carga_horaria"] == 60

    res_get = await client.get(f"/api/v1/disciplinas/{disciplina_id}")
    assert res_get.status_code == 200
    assert res_get.json()["nome"] == "Estruturas de Dados 2"
    assert res_get.json()["sala"] == "PAT AT 04/12"

    res_del = await client.delete(f"/api/v1/disciplinas/{disciplina_id}")
    assert res_del.status_code == 204



@pytest.mark.asyncio
async def test_validar_choque_horario(client: AsyncClient):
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

    await client.post(
        "/api/v1/disciplinas/",
        json={
            "semestre_id": semestre_id,
            "nome": "Estruturas de Dados 2",
            "codigo_horario": "24T23",
        },
    )

    res_choque = await client.post(
        "/api/v1/disciplinas/",
        json={
            "semestre_id": semestre_id,
            "nome": "Cálculo 1",
            "codigo_horario": "24T23",
        },
    )
    assert res_choque.status_code == 400
    assert "Choque de horário" in res_choque.json()["detail"]


@pytest.mark.asyncio
async def test_editar_disciplina_e_trocar_semestre(client: AsyncClient):
    res_sem1 = await client.post(
        "/api/v1/semestres/",
        json={
            "nome": "2026.1",
            "data_inicio": "2026-03-01",
            "data_fim": "2026-07-15",
        },
    )
    sem1_id = res_sem1.json()["id"]

    res_sem2 = await client.post(
        "/api/v1/semestres/",
        json={
            "nome": "2026.2",
            "data_inicio": "2026-08-01",
            "data_fim": "2026-12-15",
        },
    )
    sem2_id = res_sem2.json()["id"]

    res_disc = await client.post(
        "/api/v1/disciplinas/",
        json={
            "semestre_id": sem1_id,
            "nome": "Algoritmos",
            "codigo_horario": "24M12",
        },
    )
    disc_id = res_disc.json()["id"]

    res_edit = await client.put(
        f"/api/v1/disciplinas/{disc_id}",
        json={
            "nome": "Algoritmos Avancados",
            "sala": "PNS BS 12",
            "semestre_id": sem2_id,
        },
    )
    assert res_edit.status_code == 200
    assert res_edit.json()["nome"] == "Algoritmos Avancados"
    assert res_edit.json()["sala"] == "PNS BS 12"
    assert res_edit.json()["semestre_id"] == sem2_id



@pytest.mark.asyncio
async def test_aulas_canceladas_e_resumo(client: AsyncClient):
    res_sem = await client.post(
        "/api/v1/semestres/",
        json={
            "nome": "2026.1",
            "data_inicio": "2026-03-01",
            "data_fim": "2026-07-15",
        },
    )
    semestre_id = res_sem.json()["id"]

    res_disc = await client.post(
        "/api/v1/disciplinas/",
        json={
            "semestre_id": semestre_id,
            "nome": "Física 1",
            "codigo_horario": "35T23",
        },
    )
    disc_id = res_disc.json()["id"]

    res_canc = await client.post(
        f"/api/v1/disciplinas/{disc_id}/cancelamentos",
        json={"data": "2026-04-14", "motivo": "Feriado Local"},
    )
    assert res_canc.status_code == 201
    canc_id = res_canc.json()["id"]

    res_resumo = await client.get(f"/api/v1/disciplinas/{disc_id}/resumo-aulas")
    assert res_resumo.status_code == 200
    assert res_resumo.json()["aulas_canceladas"] == 1

    res_del_canc = await client.delete(
        f"/api/v1/disciplinas/{disc_id}/cancelamentos/{canc_id}"
    )
    assert res_del_canc.status_code == 204


@pytest.mark.asyncio
async def test_cancelamentos_bulk(client: AsyncClient):
    # Criar Semestre
    sem_res = await client.post(
        "/api/v1/semestres/",
        json={
            "nome": "2026.2-CancBulk",
            "data_inicio": "2026-08-01",
            "data_fim": "2026-12-15",
        },
    )
    assert sem_res.status_code == 201
    sem_id = sem_res.json()["id"]

    # Criar Disciplina
    disc_res = await client.post(
        "/api/v1/disciplinas/",
        json={"semestre_id": sem_id, "nome": "Física Experimental"},
    )
    assert disc_res.status_code == 201
    disc_id = disc_res.json()["id"]

    # Criar 2 cancelamentos
    await client.post(
        f"/api/v1/disciplinas/{disc_id}/cancelamentos",
        json={"data": "2026-09-10", "motivo": "Semana Universitária"},
    )
    await client.post(
        f"/api/v1/disciplinas/{disc_id}/cancelamentos",
        json={"data": "2026-09-17", "motivo": "Congresso"},
    )

    # Buscar em lote por semestre_id
    res_bulk = await client.get(
        f"/api/v1/disciplinas/cancelamentos/bulk?semestre_id={sem_id}"
    )
    assert res_bulk.status_code == 200
    canc_list = res_bulk.json()
    assert len(canc_list) == 2
    assert canc_list[0]["motivo"] == "Semana Universitária"
    assert canc_list[1]["motivo"] == "Congresso"

