from unittest.mock import AsyncMock, patch

import pytest
from httpx import AsyncClient

MOCK_FERIADOS_BRASIL_API = [
    {
        "date": "2026-01-01",
        "name": "Confraternização Universal",
        "type": "national",
    },
    {
        "date": "2026-04-21",
        "name": "Tiradentes",
        "type": "national",
    },
    {
        "date": "2026-09-07",
        "name": "Independência do Brasil",
        "type": "national",
    },
]


@pytest.mark.asyncio
async def test_sincronizar_e_listar_feriados_com_mock(client: AsyncClient):
    with patch(
        "app.services.feriados_service.buscar_feriados_brasil_api",
        new_callable=AsyncMock,
    ) as mock_api:
        mock_api.return_value = MOCK_FERIADOS_BRASIL_API

        res_sync = await client.post("/api/v1/feriados/sincronizar?ano=2026")
        assert res_sync.status_code == 200
        data_sync = res_sync.json()
        assert data_sync["ano"] == 2026
        assert data_sync["feriados_importados"] == 3

        res_resync = await client.post("/api/v1/feriados/sincronizar?ano=2026")
        assert res_resync.status_code == 200
        assert res_resync.json()["feriados_importados"] == 0

        res_list = await client.get("/api/v1/feriados/?ano=2026")
        assert res_list.status_code == 200
        feriados = res_list.json()
        assert len(feriados) == 3
        assert any(f["nome"] == "Independência do Brasil" for f in feriados)
