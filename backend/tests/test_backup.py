import copy
import uuid
from datetime import date

import pytest

from tests.test_faltas import disciplina


@pytest.mark.asyncio
async def test_recuperacao_completa_mantem_ids_notas_faltas_e_vinculos(client):
    from sqlalchemy import delete

    from app.api.v1.endpoints.backup import COLECOES
    from app.models import Feriado
    from tests.conftest import TestAsyncSessionLocal

    disc = await disciplina(client)
    await client.post(
        f"/api/v1/disciplinas/{disc['id']}/avaliacoes",
        json={
            "nome": "P1",
            "peso": 2,
            "nota_obtida": 8.5,
            "data_avaliacao": "2026-10-28",
        },
    )
    await client.post(
        "/api/v1/tarefas/",
        json={
            "titulo": "Estudar P1",
            "disciplina_id": disc["id"],
            "contexto": "ACADEMICO",
        },
    )
    await client.post(
        "/api/v1/faltas/",
        json={
            "disciplina_id": disc["id"],
            "data": "2026-10-28",
        },
    )
    await client.post(
        f"/api/v1/disciplinas/{disc['id']}/cancelamentos",
        json={
            "data": "2026-11-04",
        },
    )
    async with TestAsyncSessionLocal() as db:
        db.add(Feriado(data=date(2026, 11, 2), nome="Finados"))
        await db.commit()
    backup = (await client.get("/api/v1/backup/")).json()
    assert all(len(items) == 1 for items in backup["dados"].values())
    # Apenas o banco das fixtures é limpo: restauração real a partir de base vazia.
    async with TestAsyncSessionLocal() as db:
        for model in reversed(list(COLECOES.values())):
            await db.execute(delete(model))
        await db.commit()
    preview = (await client.post("/api/v1/backup/conferir", json=backup)).json()
    assert sum(preview["novos"].values()) == 7
    response = await client.post(
        "/api/v1/backup/importar", json=backup, headers={"If-Match": preview["token"]}
    )
    assert response.status_code == 200
    restored = (await client.get("/api/v1/backup/")).json()
    assert restored["dados"] == backup["dados"]


@pytest.mark.asyncio
async def test_preview_detecta_mesma_disciplina_com_outro_id(client):
    await disciplina(client)
    backup = (await client.get("/api/v1/backup/")).json()
    backup["dados"]["disciplinas"][0]["id"] = str(uuid.uuid4())
    preview = (await client.post("/api/v1/backup/conferir", json=backup)).json()
    assert any("duplicado" in conflito for conflito in preview["conflitos"])


@pytest.mark.asyncio
async def test_backup_recupera_registros_excluidos_sem_duplicar(client):
    disc = await disciplina(client)
    await client.post(
        "/api/v1/tarefas/",
        json={
            "titulo": "Estudar",
            "contexto": "ACADEMICO",
            "disciplina_id": disc["id"],
        },
    )
    await client.post(
        "/api/v1/faltas/",
        json={
            "disciplina_id": disc["id"],
            "data": "2026-10-28",
        },
    )
    response = await client.get("/api/v1/backup/")
    assert response.status_code == 200
    backup = response.json()
    assert len(backup["dados"]["faltas"]) == 1
    assert len(backup["dados"]["tarefas"]) == 1
    task = backup["dados"]["tarefas"][0]
    await client.delete(f"/api/v1/tarefas/{task['id']}")
    preview = await client.post("/api/v1/backup/conferir", json=backup)
    assert preview.status_code == 200
    assert preview.json()["novos"]["tarefas"] == 1
    restored = await client.post(
        "/api/v1/backup/importar",
        json=backup,
        headers={"If-Match": preview.json()["token"]},
    )
    assert restored.status_code == 200
    again = await client.post("/api/v1/backup/conferir", json=backup)
    assert sum(again.json()["novos"].values()) == 0
    after = (await client.get("/api/v1/backup/")).json()
    assert after["dados"] == backup["dados"]


@pytest.mark.asyncio
async def test_backup_conflitante_nao_sobrescreve_dados(client):
    await disciplina(client)
    backup = (await client.get("/api/v1/backup/")).json()
    modified = copy.deepcopy(backup)
    modified["dados"]["disciplinas"][0]["nome"] = "Nome adulterado"
    preview = (await client.post("/api/v1/backup/conferir", json=modified)).json()
    assert preview["conflitos"]
    result = await client.post(
        "/api/v1/backup/importar", json=modified, headers={"If-Match": preview["token"]}
    )
    assert result.status_code == 409
    assert (await client.get("/api/v1/backup/")).json()["dados"] == backup["dados"]


@pytest.mark.asyncio
async def test_backup_rejeita_versao_invalida_e_referencia_ausente(client):
    await disciplina(client)
    backup = (await client.get("/api/v1/backup/")).json()
    modified = copy.deepcopy(backup)
    modified["versao"] = 999
    assert (
        await client.post("/api/v1/backup/conferir", json=modified)
    ).status_code == 422
    modified = copy.deepcopy(backup)
    modified["dados"]["semestres"] = []
    await client.delete(f"/api/v1/semestres/{backup['dados']['semestres'][0]['id']}")
    assert (
        await client.post("/api/v1/backup/conferir", json=modified)
    ).status_code == 422


@pytest.mark.asyncio
async def test_importacao_exige_conferencia_atualizada(client):
    await disciplina(client)
    backup = (await client.get("/api/v1/backup/")).json()
    preview = (await client.post("/api/v1/backup/conferir", json=backup)).json()
    await client.post("/api/v1/tarefas/", json={"titulo": "Mudança após conferir"})
    response = await client.post(
        "/api/v1/backup/importar", json=backup, headers={"If-Match": preview["token"]}
    )
    assert response.status_code == 409


@pytest.mark.asyncio
async def test_backup_bloqueia_estado_mesclado_inconsistente_de_faltas(client):
    disc = await disciplina(client)
    await client.post(
        "/api/v1/faltas/",
        json={"disciplina_id": disc["id"], "data": "2026-10-28"},
    )
    backup_antigo = (await client.get("/api/v1/backup/")).json()

    await client.post(
        f"/api/v1/disciplinas/{disc['id']}/cancelamentos",
        json={"data": "2026-10-28"},
    )
    await client.post(
        "/api/v1/faltas/",
        json={"disciplina_id": disc["id"], "data": "2026-11-04"},
    )

    preview = (
        await client.post("/api/v1/backup/conferir", json=backup_antigo)
    ).json()
    assert any("cancelada" in c for c in preview["conflitos"])
    assert any("excede o total" in c for c in preview["conflitos"])

    result = await client.post(
        "/api/v1/backup/importar",
        json=backup_antigo,
        headers={"If-Match": preview["token"]},
    )
    assert result.status_code == 409
    assert (await client.get("/api/v1/backup/")).status_code == 200


@pytest.mark.asyncio
async def test_preview_detecta_feriado_duplicado_por_indice_unico(client):
    from app.models import Feriado
    from tests.conftest import TestAsyncSessionLocal

    async with TestAsyncSessionLocal() as db:
        db.add(Feriado(data=date(2026, 11, 2), nome="Finados"))
        await db.commit()

    backup = (await client.get("/api/v1/backup/")).json()
    backup["dados"]["feriados"][0]["id"] = str(uuid.uuid4())
    preview = (await client.post("/api/v1/backup/conferir", json=backup)).json()
    assert any(
        "feriados: registro duplicado em data" in c for c in preview["conflitos"]
    )
