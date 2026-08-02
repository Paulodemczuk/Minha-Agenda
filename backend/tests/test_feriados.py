from unittest.mock import AsyncMock, patch

import pytest
from httpx import ASGITransport, AsyncClient

from app.main import app

# Utiliza um ano fictício (2099) para isolamento total no banco de dados de teste
MOCK_FERIADOS_BRASIL_API = [
    {
        "date": "2099-01-01",
        "name": "Confraternização Universal Fictícia",
        "type": "national",
    },
    {
        "date": "2099-04-21",
        "name": "Tiradentes Fictício",
        "type": "national",
    },
    {
        "date": "2099-09-07",
        "name": "Independência Fictícia",
        "type": "national",
    },
]


@pytest.mark.asyncio
async def test_sincronizar_e_listar_feriados_com_mock():
    transport = ASGITransport(app=app)

    # Intercepta buscar_feriados_brasil_api para usar dados simulados
    with patch(
        "app.services.feriados_service.buscar_feriados_brasil_api",
        new_callable=AsyncMock,
    ) as mock_api:
        mock_api.return_value = MOCK_FERIADOS_BRASIL_API

        async with AsyncClient(transport=transport, base_url="http://test") as client:
            # 1. Sincronizar feriados do ano fictício 2099
            res_sync = await client.post("/api/v1/feriados/sincronizar?ano=2099")
            assert res_sync.status_code == 200
            data_sync = res_sync.json()
            assert data_sync["ano"] == 2099
            assert data_sync["feriados_importados"] == 3

            # 2. Re-sincronizar o mesmo ano (deve ser idempotente: 0 novos feriados)
            res_resync = await client.post("/api/v1/feriados/sincronizar?ano=2099")
            assert res_resync.status_code == 200
            assert res_resync.json()["feriados_importados"] == 0

            # 3. Listar feriados importados do ano 2099
            res_list = await client.get("/api/v1/feriados/?ano=2099")
            assert res_list.status_code == 200
            feriados = res_list.json()
            assert len(feriados) == 3
            assert any(f["nome"] == "Independência Fictícia" for f in feriados)
