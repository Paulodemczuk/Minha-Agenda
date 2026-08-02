from collections.abc import AsyncGenerator

import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.pool import NullPool

from app.core.config import settings
from app.db.base import Base
from app.db.session import get_db
from app.main import app

TEST_DATABASE_URL = settings.async_database_url.replace(
    "/minha_agenda_db", "/minha_agenda_test_db"
)

test_engine = create_async_engine(
    TEST_DATABASE_URL,
    poolclass=NullPool,
    future=True,
)

TestAsyncSessionLocal = async_sessionmaker(
    bind=test_engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autocommit=False,
    autoflush=False,
)


async def override_get_db() -> AsyncGenerator[AsyncSession, None]:
    async with TestAsyncSessionLocal() as session:
        yield session


async def garantir_banco_teste_existe() -> None:
    """Garante a criação do banco minha_agenda_test_db se ele ainda não existir."""
    default_engine = create_async_engine(
        settings.async_database_url,
        isolation_level="AUTOCOMMIT",
        poolclass=NullPool,
    )
    try:
        async with default_engine.connect() as conn:
            res = await conn.execute(
                text("SELECT 1 FROM pg_database WHERE datname = 'minha_agenda_test_db'")
            )
            if not res.scalar():
                await conn.execute(text("CREATE DATABASE minha_agenda_test_db"))
    except Exception as err:
        print(f"Aviso na criação do banco de teste: {err}")
    finally:
        await default_engine.dispose()


@pytest_asyncio.fixture(autouse=True)
async def preparar_e_limpar_banco_teste() -> AsyncGenerator[None, None]:
    """Cria a estrutura de tabelas no banco de testes e limpa os dados isoladamente."""
    await garantir_banco_teste_existe()
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        await conn.execute(text("TRUNCATE TABLE semestres RESTART IDENTITY CASCADE;"))
    yield
    async with test_engine.begin() as conn:
        await conn.execute(text("TRUNCATE TABLE semestres RESTART IDENTITY CASCADE;"))


@pytest_asyncio.fixture
async def client() -> AsyncGenerator[AsyncClient, None]:
    app.dependency_overrides[get_db] = override_get_db
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        yield c
    app.dependency_overrides.clear()
