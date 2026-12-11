import hashlib
import json
from datetime import UTC, datetime

from fastapi import APIRouter, Depends, Header, HTTPException, Request
from pydantic import ValidationError
from sqlalchemy import UniqueConstraint, select, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.models import (
    AulaCancelada,
    Avaliacao,
    Disciplina,
    FaltaAula,
    Feriado,
    Semestre,
    Tarefa,
)
from app.schemas.backup import Backup, DadosBackup

router = APIRouter()
COLECOES = {
    "semestres": Semestre,
    "disciplinas": Disciplina,
    "feriados": Feriado,
    "avaliacoes": Avaliacao,
    "tarefas": Tarefa,
    "cancelamentos": AulaCancelada,
    "faltas": FaltaAula,
}


async def ler_backup(request: Request) -> Backup:
    body = bytearray()
    async for chunk in request.stream():
        body.extend(chunk)
        if len(body) > 5 * 1024 * 1024:
            raise HTTPException(413, "O backup deve ter no máximo 5 MB.")
    try:
        return Backup.model_validate_json(body)
    except ValidationError:
        raise HTTPException(422, "Arquivo inválido ou versão de backup incompatível.")


async def estado_atual(db):
    return {
        nome: (await db.scalars(select(model).order_by(model.id))).all()
        for nome, model in COLECOES.items()
    }


def valores(registro, model):
    campos = {c.name for c in model.__table__.columns}
    return {key: value for key, value in registro.model_dump().items() if key in campos}


def comparar(values):
    return {k: v for k, v in values.items() if k not in {"created_at", "updated_at"}}


def planejar(backup, atuais):
    novos, existentes, conflitos, adicionar = {}, {}, [], {}
    presentes = {}
    for nome, model in COLECOES.items():
        registros = getattr(backup.dados, nome)
        ids = [r.id for r in registros]
        if len(set(ids)) != len(ids):
            raise HTTPException(422, f"IDs repetidos em {nome}.")
        atuais_por_id = {row.id: row for row in atuais[nome]}
        presentes[model.__tablename__] = set(atuais_por_id) | set(ids)
        adicionar[nome] = []
        for registro in registros:
            values = valores(registro, model)
            existente = atuais_por_id.get(registro.id)
            if existente:
                original = {key: getattr(existente, key) for key in values}
                if comparar(values) != comparar(original):
                    conflitos.append(f"{nome}: {registro.id} difere do registro atual")
            else:
                adicionar[nome].append(values)
        novos[nome] = len(adicionar[nome])
        existentes[nome] = len(registros) - novos[nome]
        for constraint in model.__table__.constraints:
            if not isinstance(constraint, UniqueConstraint):
                continue
            keys = [column.name for column in constraint.columns]
            seen = set()
            values_to_check = [
                {key: getattr(row, key) for key in keys} for row in atuais[nome]
            ] + adicionar[nome]
            for values in values_to_check:
                key = tuple(values[column] for column in keys)
                if any(value is None for value in key):
                    continue
                if key in seen:
                    conflitos.append(f"{nome}: registro duplicado em {', '.join(keys)}")
                seen.add(key)

    for nome, model in COLECOES.items():
        for registro in getattr(backup.dados, nome):
            for coluna in model.__table__.columns:
                value = getattr(registro, coluna.name, None)
                for fk in coluna.foreign_keys:
                    target = presentes[fk.column.table.name]
                    if value is not None and value not in target:
                        raise HTTPException(
                            422,
                            f"Vínculo ausente em {nome}: {coluna.name}.",
                        )

    # Uma alteração após a conferência exige nova leitura.
    snapshot = {
        nome: [
            {c.name: getattr(r, c.name) for c in model.__table__.columns}
            for r in atuais[nome]
        ]
        for nome, model in COLECOES.items()
    }
    token = hashlib.sha256(
        json.dumps(
            [backup.model_dump(mode="json"), snapshot],
            sort_keys=True,
            default=str,
        ).encode()
    ).hexdigest()
    return {
        "novos": novos,
        "existentes": existentes,
        "conflitos": conflitos,
        "token": token,
    }, adicionar


@router.get("/", response_model=Backup)
async def exportar(db: AsyncSession = Depends(get_db)):
    """Exporta um snapshot JSON consistente de todas as coleções do banco."""
    await db.execute(text("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY"))
    atuais = await estado_atual(db)
    return Backup(exportado_em=datetime.now(UTC), dados=DadosBackup(**atuais))


@router.post("/conferir")
async def conferir(
    backup: Backup = Depends(ler_backup), db: AsyncSession = Depends(get_db)
):
    """Valida um backup JSON e retorna contagens, conflitos e token de conferência."""
    await db.execute(text("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY"))
    plano, _ = planejar(backup, await estado_atual(db))
    return plano


@router.post("/importar")
async def importar(
    backup: Backup = Depends(ler_backup),
    if_match: str = Header(...),
    db: AsyncSession = Depends(get_db),
):
    """Importa registros ausentes de um backup validado exigindo token If-Match."""
    # Nomes fixos, nunca derivados do arquivo. Conferir antes de gravar.
    tabelas = ", ".join(model.__tablename__ for model in COLECOES.values())
    await db.execute(text(f"LOCK TABLE {tabelas} IN SHARE ROW EXCLUSIVE MODE"))
    plano, adicionar = planejar(backup, await estado_atual(db))
    if plano["token"] != if_match:
        raise HTTPException(409, "Os dados mudaram. Confira o arquivo novamente.")
    if plano["conflitos"]:
        raise HTTPException(409, "Existem conflitos. Nenhum registro foi importado.")
    try:
        for nome, model in COLECOES.items():
            db.add_all(model(**values) for values in adicionar[nome])
            await db.flush()
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            409,
            "Há registros duplicados ou vínculos inválidos. Nada foi importado.",
        )
    return {"importados": plano["novos"]}
