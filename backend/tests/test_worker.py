import pytest

from app.worker import exemplo_background_task


@pytest.mark.asyncio
async def test_exemplo_background_task():
    result = await exemplo_background_task({}, "teste_agenda")
    assert result == "Processado em segundo plano: teste_agenda"
