import pytest
from httpx import ASGITransport, AsyncClient

from app.main import app


@pytest.mark.asyncio
async def test_rotas_sem_redirecionamento_307():
    """Garante que as rotas principais respondam 200 OK tanto com quanto

    sem a barra final, prevenindo qualquer redirecionamento HTTP 307.
    """
    transport = ASGITransport(app=app)
    async with AsyncClient(
        transport=transport, base_url="http://test", follow_redirects=False
    ) as client:
        rotas = [
            "/api/v1/disciplinas",
            "/api/v1/disciplinas/",
            "/api/v1/semestres",
            "/api/v1/semestres/",
            "/api/v1/tarefas",
            "/api/v1/tarefas/",
        ]
        for route in rotas:
            res = await client.get(route)
            assert (
                res.status_code == 200
            ), f"Rota {route} retornou {res.status_code} em vez de 200"

