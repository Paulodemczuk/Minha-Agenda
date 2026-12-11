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
        grupos_unicos = [
            [column.name for column in constraint.columns]
            for constraint in model.__table__.constraints
            if isinstance(constraint, UniqueConstraint)
        ] + [
            [column.name for column in index.columns]
            for index in model.__table__.indexes
            if index.unique
        ]
        for keys in grupos_unicos:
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

    canceladas_finais = {
        (row.disciplina_id, row.data) for row in atuais["cancelamentos"]
    } | {
        (values["disciplina_id"], values["data"])
        for values in adicionar["cancelamentos"]
    }
    faltas_finais = [
        {"disciplina_id": row.disciplina_id, "data": row.data, "horas": row.horas}
        for row in atuais["faltas"]
    ] + adicionar["faltas"]
    horas_por_disciplina: dict[object, int] = {}
    for falta in faltas_finais:
        if (falta["disciplina_id"], falta["data"]) in canceladas_finais:
            conflitos.append(
                f"faltas: aula em {falta['data']} está cancelada para a disciplina "
                f"{falta['disciplina_id']}"
            )
        horas_por_disciplina[falta["disciplina_id"]] = (
            horas_por_disciplina.get(falta["disciplina_id"], 0) + falta["horas"]
        )

    disciplinas_finais = [
        {"id": row.id, "faltas_atuais_horas": row.faltas_atuais_horas}
        for row in atuais["disciplinas"]
    ] + adicionar["disciplinas"]
    for disc in disciplinas_finais:
        if horas_por_disciplina.get(disc["id"], 0) > disc["faltas_atuais_horas"]:
            conflitos.append(
                "faltas: soma das faltas por aula excede o total da disciplina "
                f"{disc['id']}"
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
