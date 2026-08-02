import pytest
from fastapi import status
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_criar_semestre_sucesso(client: AsyncClient):
    """Testa a criação de um semestre com dados válidos."""
    payload = {
        "nome": "2026.1",
        "data_inicio": "2026-03-01",
        "data_fim": "2026-07-15",
    }
    response = await client.post("/api/v1/semestres/", json=payload)
    assert response.status_code == status.HTTP_201_CREATED
    data = response.json()
    assert data["nome"] == "2026.1"
    assert "id" in data


@pytest.mark.asyncio
async def test_criar_semestre_datas_invalidas(client: AsyncClient):
    """Testa o bloqueio de criação quando data_inicio >= data_fim."""
    payload = {
        "nome": "2026.2",
        "data_inicio": "2026-12-01",
        "data_fim": "2026-01-01",
    }
    response = await client.post("/api/v1/semestres/", json=payload)
    assert response.status_code == 422


@pytest.mark.asyncio
async def test_criar_semestre_nome_duplicado(client: AsyncClient):
    """Testa a trava de cadastro de semestre com nome já existente."""
    payload = {
        "nome": "2026.1",
        "data_inicio": "2026-03-01",
        "data_fim": "2026-07-15",
    }
    response = await client.post("/api/v1/semestres/", json=payload)
    assert response.status_code == status.HTTP_201_CREATED

    payload_duplicado = {
        "nome": "2026.1",
        "data_inicio": "2027-03-01",
        "data_fim": "2027-07-15",
    }
    response = await client.post("/api/v1/semestres/", json=payload_duplicado)
    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "nome" in response.json()["detail"]


@pytest.mark.asyncio
async def test_criar_semestre_sobreposicao_datas(client: AsyncClient):
    """Testa a trava de sobreposição temporal entre semestres."""
    payload1 = {
        "nome": "2026.1",
        "data_inicio": "2026-03-01",
        "data_fim": "2026-07-15",
    }
    response = await client.post("/api/v1/semestres/", json=payload1)
    assert response.status_code == status.HTTP_201_CREATED

    payload2 = {
        "nome": "2026.2",
        "data_inicio": "2026-05-01",
        "data_fim": "2026-09-01",
    }
    response = await client.post("/api/v1/semestres/", json=payload2)
    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "sobrep" in response.json()["detail"]


@pytest.mark.asyncio
async def test_listar_semestres_sucesso(client: AsyncClient):
    """Testa a listagem de todos os semestres cadastrados."""
    response = await client.get("/api/v1/semestres/")
    assert response.status_code == status.HTTP_200_OK
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.asyncio
async def test_obter_semestre_por_id_sucesso(client: AsyncClient):
    """Testa a busca de um semestre específico por seu ID."""
    payload = {
        "nome": "2026.1",
        "data_inicio": "2026-03-01",
        "data_fim": "2026-07-15",
    }
    response = await client.post("/api/v1/semestres/", json=payload)
    assert response.status_code == status.HTTP_201_CREATED
    semestre_id = response.json()["id"]

    response = await client.get(f"/api/v1/semestres/{semestre_id}")
    assert response.status_code == status.HTTP_200_OK
    assert response.json()["id"] == semestre_id


@pytest.mark.asyncio
async def test_obter_semestre_por_id_nao_encontrado(client: AsyncClient):
    """Testa o retorno 404 ao buscar um ID inexistente."""
    uuid_falso = "00000000-0000-0000-0000-000000000000"
    response = await client.get(f"/api/v1/semestres/{uuid_falso}")
    assert response.status_code == status.HTTP_404_NOT_FOUND


@pytest.mark.asyncio
async def test_editar_semestre_sucesso(client: AsyncClient):
    """Testa a edição parcial de um semestre existente via PUT."""
    payload = {
        "nome": "2026.1",
        "data_inicio": "2026-03-01",
        "data_fim": "2026-07-15",
    }
    response = await client.post("/api/v1/semestres/", json=payload)
    assert response.status_code == status.HTTP_201_CREATED
    semestre_id = response.json()["id"]

    payload_update = {"data_fim": "2026-07-30"}
    response = await client.put(f"/api/v1/semestres/{semestre_id}", json=payload_update)
    assert response.status_code == status.HTTP_200_OK
    data = response.json()
    assert data["data_fim"] == "2026-07-30"
    assert data["nome"] == "2026.1"


@pytest.mark.asyncio
async def test_deletar_semestre_sucesso(client: AsyncClient):
    """Testa a exclusão de um semestre e a confirmação de 404 após deletar."""
    payload = {
        "nome": "2026.1",
        "data_inicio": "2026-03-01",
        "data_fim": "2026-07-15",
    }
    response = await client.post("/api/v1/semestres/", json=payload)
    assert response.status_code == status.HTTP_201_CREATED
    semestre_id = response.json()["id"]

    response = await client.delete(f"/api/v1/semestres/{semestre_id}")
    assert response.status_code == status.HTTP_204_NO_CONTENT

    response = await client.get(f"/api/v1/semestres/{semestre_id}")
    assert response.status_code == status.HTTP_404_NOT_FOUND


@pytest.mark.asyncio
async def test_deletar_semestre_nao_encontrado(client: AsyncClient):
    """Testa a tentativa de exclusão de um ID inexistente (404)."""
    uuid_falso = "00000000-0000-0000-0000-000000000000"
    response = await client.delete(f"/api/v1/semestres/{uuid_falso}")
    assert response.status_code == status.HTTP_404_NOT_FOUND
