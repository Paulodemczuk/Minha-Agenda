import pytest
from httpx import ASGITransport, AsyncClient

from app.core.config import Settings
from app.main import create_app


@pytest.mark.asyncio
async def test_production_desabilita_documentacao_openapi():
    prod_settings = Settings(
        ENVIRONMENT="production",
        CORS_ORIGINS="https://privado.example.com/",
    )
    prod_app = create_app(prod_settings)

    transport = ASGITransport(app=prod_app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        assert (await client.get("/docs")).status_code == 404
        assert (await client.get("/redoc")).status_code == 404
        assert (await client.get("/api/v1/openapi.json")).status_code == 404
        assert (await client.get("/health")).status_code == 200


@pytest.mark.asyncio
async def test_development_mantem_documentacao_openapi():
    dev_settings = Settings(
        ENVIRONMENT="development",
        CORS_ORIGINS="http://localhost:3000",
    )
    dev_app = create_app(dev_settings)

    transport = ASGITransport(app=dev_app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        assert (await client.get("/docs")).status_code == 200
        assert (await client.get("/api/v1/openapi.json")).status_code == 200


@pytest.mark.asyncio
async def test_cors_aceita_apenas_origens_configuradas():
    prod_settings = Settings(
        ENVIRONMENT="production",
        CORS_ORIGINS="https://app-privado.example.com/, https://alt.example.com ",
    )
    prod_app = create_app(prod_settings)

    transport = ASGITransport(app=prod_app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        allowed = await client.get(
            "/health",
            headers={"Origin": "https://app-privado.example.com"},
        )
        assert (
            allowed.headers.get("access-control-allow-origin")
            == "https://app-privado.example.com"
        )

        blocked = await client.get(
            "/health",
            headers={"Origin": "https://invasor.example.com"},
        )
        assert "access-control-allow-origin" not in blocked.headers
