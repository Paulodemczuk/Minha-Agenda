from datetime import date, timedelta

import pytest
from httpx import AsyncClient

from app.schemas.tarefa import ContextoEnum, StatusTarefaEnum


@pytest.mark.asyncio
async def test_criar_tarefa_sucesso(client: AsyncClient):
    payload = {
        "titulo": "Estudar para Prova 1 de Cálculo",
        "descricao": "Capítulos 1 e 2",
        "contexto": ContextoEnum.ACADEMICO.value,
        "esforco": 4,
        "data_limite": (date.today() + timedelta(days=4)).isoformat(),
    }
    response = await client.post("/api/v1/tarefas/", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["titulo"] == payload["titulo"]
    assert data["contexto"] == ContextoEnum.ACADEMICO.value
    assert data["esforco"] == 4
    assert data["status"] == StatusTarefaEnum.PENDENTE.value
    assert data["score_urgencia"] is not None
    assert data["score_urgencia"] > 0.0


@pytest.mark.asyncio
async def test_criar_tarefa_disciplina_inexistente(client: AsyncClient):
    payload = {
        "titulo": "Tarefa com disciplina fake",
        "disciplina_id": "00000000-0000-0000-0000-000000000000",
    }
    response = await client.post("/api/v1/tarefas/", json=payload)
    assert response.status_code == 404
    assert "Disciplina vinculada não foi encontrada" in response.json()["detail"]


@pytest.mark.asyncio
async def test_listar_tarefas_ordenacao_dinamica_score(client: AsyncClient):
    hoje = date.today()

    # Tarefa 1: Pessoal com esforço baixo vencendo em 4 dias (Score menor)
    await client.post(
        "/api/v1/tarefas/",
        json={
            "titulo": "Tarefa Pessoal Futura",
            "contexto": ContextoEnum.PESSOAL.value,
            "esforco": 1,
            "data_limite": (hoje + timedelta(days=4)).isoformat(),
        },
    )

    # Tarefa 2: Acadêmica Atrasada (Score Máximo)
    await client.post(
        "/api/v1/tarefas/",
        json={
            "titulo": "Trabalho Acadêmico Atrasado",
            "contexto": ContextoEnum.ACADEMICO.value,
            "esforco": 5,
            "data_limite": (hoje - timedelta(days=2)).isoformat(),
        },
    )

    # Tarefa 3: Profissional vencendo hoje (Score Médio-Alto)
    await client.post(
        "/api/v1/tarefas/",
        json={
            "titulo": "Reunião de Equipe Hoje",
            "contexto": ContextoEnum.PROFISSIONAL.value,
            "esforco": 3,
            "data_limite": hoje.isoformat(),
        },
    )

    response = await client.get("/api/v1/tarefas/")
    assert response.status_code == 200
    lista = response.json()
    assert len(lista) == 3

    # Valida se a ordenação foi estritamente decrescente por score_urgencia
    scores = [item["score_urgencia"] for item in lista]
    assert scores == sorted(scores, reverse=True)
    assert lista[0]["titulo"] == "Trabalho Acadêmico Atrasado"


@pytest.mark.asyncio
async def test_buscar_editar_e_deletar_tarefa(client: AsyncClient):
    # 1. Cria tarefa
    create_res = await client.post(
        "/api/v1/tarefas/",
        json={
            "titulo": "Tarefa para ciclo de vida completo",
            "esforco": 2,
        },
    )
    tarefa_id = create_res.json()["id"]

    # 2. Busca por ID
    get_res = await client.get(f"/api/v1/tarefas/{tarefa_id}")
    assert get_res.status_code == 200
    assert get_res.json()["id"] == tarefa_id

    # 3. Editar status para CONCLUIDA (deve zerar o score)
    update_res = await client.put(
        f"/api/v1/tarefas/{tarefa_id}",
        json={"status": StatusTarefaEnum.CONCLUIDA.value, "esforco": 4},
    )
    assert update_res.status_code == 200
    assert update_res.json()["status"] == StatusTarefaEnum.CONCLUIDA.value
    assert update_res.json()["score_urgencia"] == 0.0

    # 4. Deletar tarefa
    del_res = await client.delete(f"/api/v1/tarefas/{tarefa_id}")
    assert del_res.status_code == 204

    # 5. Confirmar que não existe mais (404)
    get_after_del = await client.get(f"/api/v1/tarefas/{tarefa_id}")
    assert get_after_del.status_code == 404


@pytest.mark.asyncio
async def test_desvincular_data_limite_com_null(client: AsyncClient):
    create_res = await client.post(
        "/api/v1/tarefas/",
        json={
            "titulo": "Tarefa com data inicial",
            "data_limite": (date.today() + timedelta(days=2)).isoformat(),
        },
    )
    tarefa_id = create_res.json()["id"]
    assert create_res.json()["data_limite"] is not None

    # Atualiza enviando data_limite como null para limpar o prazo
    update_res = await client.put(
        f"/api/v1/tarefas/{tarefa_id}",
        json={"data_limite": None},
    )
    assert update_res.status_code == 200
    assert update_res.json()["data_limite"] is None


@pytest.mark.asyncio
async def test_filtrar_tarefas_por_contexto_e_status(client: AsyncClient):
    await client.post(
        "/api/v1/tarefas/",
        json={"titulo": "Tarefa Acadêmica", "contexto": ContextoEnum.ACADEMICO.value},
    )
    await client.post(
        "/api/v1/tarefas/",
        json={"titulo": "Tarefa Pessoal", "contexto": ContextoEnum.PESSOAL.value},
    )

    res_acad = await client.get(
        f"/api/v1/tarefas/?contexto={ContextoEnum.ACADEMICO.value}"
    )
    assert res_acad.status_code == 200
    lista_acad = res_acad.json()
    assert len(lista_acad) == 1
    assert lista_acad[0]["contexto"] == ContextoEnum.ACADEMICO.value


@pytest.mark.asyncio
async def test_operacoes_com_id_inexistente(client: AsyncClient):
    fake_id = "00000000-0000-0000-0000-000000000000"

    res_get = await client.get(f"/api/v1/tarefas/{fake_id}")
    assert res_get.status_code == 404

    res_put = await client.put(f"/api/v1/tarefas/{fake_id}", json={"titulo": "Novo"})
    assert res_put.status_code == 404

    res_del = await client.delete(f"/api/v1/tarefas/{fake_id}")
    assert res_del.status_code == 404
