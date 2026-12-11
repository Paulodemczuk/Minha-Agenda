import asyncio

import pytest


async def disciplina(client):
    semestre = await client.post(
        "/api/v1/semestres/",
        json={
            "nome": "Semestre de teste",
            "data_inicio": "2026-01-01",
            "data_fim": "2026-12-31",
        },
    )
    response = await client.post(
        "/api/v1/disciplinas/",
        json={
            "semestre_id": semestre.json()["id"],
            "nome": "Cálculo",
            "codigo_horario": "4M12",
        },
    )
    assert response.status_code == 201
    return response.json()


@pytest.mark.asyncio
async def test_falta_repetida_e_concorrente_conta_uma_vez(client):
    disc = await disciplina(client)
    payload = {"disciplina_id": disc["id"], "data": "2026-10-28"}
    responses = await asyncio.gather(
        *[client.post("/api/v1/faltas/", json=payload) for _ in range(2)]
    )
    assert all(r.status_code == 200 for r in responses)
    assert responses[0].json()["falta"]["id"] == responses[1].json()["falta"]["id"]
    total = (await client.get(f"/api/v1/disciplinas/{disc['id']}")).json()
    assert total["faltas_atuais_horas"] == disc["horas_por_encontro"]
    resumo = (
        await client.get("/api/v1/agenda/resumo?data_referencia=2026-10-28")
    ).json()
    assert resumo["aulas_hoje"][0]["falta_registrada"] is True


@pytest.mark.asyncio
async def test_desfazer_usa_horas_originais_e_preserva_faltas_anteriores(client):
    disc = await disciplina(client)
    await client.put(
        f"/api/v1/disciplinas/{disc['id']}",
        json={
            "faltas_atuais_horas": 6,
        },
    )
    await client.post(
        "/api/v1/faltas/",
        json={
            "disciplina_id": disc["id"],
            "data": "2026-10-28",
        },
    )
    await client.put(
        f"/api/v1/disciplinas/{disc['id']}",
        json={
            "horas_por_encontro": 4,
        },
    )
    url = f"/api/v1/faltas/{disc['id']}/2026-10-28"
    for _ in range(2):
        response = await client.delete(url)
        assert response.status_code == 200
        assert response.json()["faltas_atuais_horas"] == 6


@pytest.mark.asyncio
async def test_cancelar_aula_devolve_falta_na_mesma_transacao(client):
    disc = await disciplina(client)
    await client.post(
        "/api/v1/faltas/",
        json={
            "disciplina_id": disc["id"],
            "data": "2026-10-28",
        },
    )
    result = await client.post(
        f"/api/v1/disciplinas/{disc['id']}/cancelamentos",
        json={"data": "2026-10-28"},
    )
    assert result.status_code == 201
    assert result.json()["faltas_devolvidas_horas"] == disc["horas_por_encontro"]
    assert (await client.get("/api/v1/faltas/")).json() == []
    again = await client.post(
        "/api/v1/faltas/",
        json={
            "disciplina_id": disc["id"],
            "data": "2026-10-28",
        },
    )
    assert again.status_code == 409


@pytest.mark.asyncio
async def test_edicao_manual_nao_apaga_faltas_por_aula(client):
    disc = await disciplina(client)
    await client.post(
        "/api/v1/faltas/",
        json={
            "disciplina_id": disc["id"],
            "data": "2026-10-28",
        },
    )
    result = await client.put(
        f"/api/v1/disciplinas/{disc['id']}",
        json={
            "faltas_atuais_horas": 0,
        },
    )
    assert result.status_code == 409
    assert (await client.get(f"/api/v1/disciplinas/{disc['id']}")).json()[
        "faltas_atuais_horas"
    ] == disc["horas_por_encontro"]
