import asyncio

from arq.connections import RedisSettings

from app.core.config import settings


async def startup(ctx: dict) -> None:
    ctx["redis_settings"] = RedisSettings(
        host=settings.REDIS_HOST,
        port=settings.REDIS_PORT,
    )


async def shutdown(ctx: dict) -> None:
    pass


async def exemplo_background_task(ctx: dict, mensagem: str) -> str:
    await asyncio.sleep(0.1)
    return f"Processado em segundo plano: {mensagem}"


class WorkerSettings:
    functions = [exemplo_background_task]
    on_startup = startup
    on_shutdown = shutdown
    redis_settings = RedisSettings(
        host=settings.REDIS_HOST,
        port=settings.REDIS_PORT,
    )
