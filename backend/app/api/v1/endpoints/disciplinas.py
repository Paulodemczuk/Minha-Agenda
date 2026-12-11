import re
import uuid
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.endpoints.faltas import bloquear_disciplina, encontrar_falta
from app.db.session import get_db
from app.models.aula_cancelada import AulaCancelada
from app.models.disciplina import Disciplina
from app.models.falta_aula import FaltaAula
from app.models.semestre import Semestre
from app.schemas.aula_cancelada import (
    AulaCanceladaCreate,
    AulaCanceladaResponse,
)
from app.schemas.disciplina import (
    DisciplinaCreate,
    DisciplinaResponse,
    DisciplinaUpdate,
    ResumoAulasResponse,
)
from app.services.disciplinas_service import calcular_resumo_aulas

router = APIRouter()


async def validar_semestre_existe(
    db: AsyncSession,
    semestre_id: uuid.UUID,
) -> None:
    query_busca = select(Semestre).where(Semestre.id == semestre_id)
    res_busca = await db.execute(query_busca)
    if res_busca.scalar_one_or_none() is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Semestre não encontrado.",
        )


async def validar_duplicacao_disciplina(
    db: AsyncSession,
    nome: str,
    semestre_id: uuid.UUID,
    sigla: str | None = None,
    codigo: str | None = None,
    disciplina_id: uuid.UUID | None = None,
) -> None:
    query_nome = select(Disciplina).where(
        Disciplina.semestre_id == semestre_id,
        Disciplina.nome == nome,
    )
    if disciplina_id is not None:
        query_nome = query_nome.where(Disciplina.id != disciplina_id)
    res_nome = await db.execute(query_nome)
    if res_nome.first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Já existe uma disciplina cadastrada com este nome neste semestre.",
        )

    if sigla:
        query_sigla = select(Disciplina).where(
            Disciplina.semestre_id == semestre_id,
            Disciplina.sigla == sigla,
        )
        if disciplina_id is not None:
            query_sigla = query_sigla.where(Disciplina.id != disciplina_id)
        res_sigla = await db.execute(query_sigla)
        if res_sigla.first():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Já existe uma disciplina com esta sigla neste semestre.",
            )

    if codigo:
        query_codigo = select(Disciplina).where(
            Disciplina.semestre_id == semestre_id,
            Disciplina.codigo == codigo,
        )
        if disciplina_id is not None:
            query_codigo = query_codigo.where(Disciplina.id != disciplina_id)
        res_codigo = await db.execute(query_codigo)
        if res_codigo.first():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Já existe uma disciplina com este código neste semestre.",
            )


async def validar_choque_horario(
    db: AsyncSession,
    semestre_id: uuid.UUID,
    dias_horarios_novos: list[dict[str, Any]],
    disciplina_id: uuid.UUID | None = None,
) -> None:
    """Verifica se os horários informados entram em conflito no mesmo semestre."""
    if not dias_horarios_novos:
        return

    query = select(Disciplina).where(Disciplina.semestre_id == semestre_id)
    if disciplina_id is not None:
        query = query.where(Disciplina.id != disciplina_id)

    res = await db.execute(query)
    disciplinas_existentes = res.scalars().all()

    mapa_dias_pt = {
        "segunda": "Segunda-feira",
        "terca": "Terça-feira",
        "quarta": "Quarta-feira",
        "quinta": "Quinta-feira",
        "sexta": "Sexta-feira",
        "sabado": "Sábado",
    }

    for disc in disciplinas_existentes:
        if not disc.dias_horarios:
            continue

        for h_novo in dias_horarios_novos:
            dia_novo = h_novo.get("dia_semana")
            inicio_novo = h_novo.get("hora_inicio")
            fim_novo = h_novo.get("hora_fim")

            if not (dia_novo and inicio_novo and fim_novo):
                continue

            for h_exist in disc.dias_horarios:
                dia_exist = h_exist.get("dia_semana")
                inicio_exist = h_exist.get("hora_inicio")
                fim_exist = h_exist.get("hora_fim")

                if not (dia_exist and inicio_exist and fim_exist):
                    continue

                if dia_novo == dia_exist:
                    if inicio_novo < fim_exist and inicio_exist < fim_novo:
                        dia_nome = mapa_dias_pt.get(dia_novo, dia_novo)
                        raise HTTPException(
                            status_code=status.HTTP_400_BAD_REQUEST,
                            detail=(
                                f"Choque de horário com '{disc.nome}' na {dia_nome} "
                                f"({inicio_exist} às {fim_exist})."
                            ),
                        )


def processar_codigo_horario_unb(codigo: str) -> dict[str, Any]:
    """
    Processa códigos de horário da UnB (ex: '24T23', '35M12', '2M5 2T1')
    e deduz: dias_horarios, horas_por_encontro, carga_horaria e limite_faltas_horas.
    """
    if not codigo:
        return {}

    mapa_dias = {
        "2": "segunda",
        "3": "terca",
        "4": "quarta",
        "5": "quinta",
        "6": "sexta",
        "7": "sabado",
    }
    mapa_horarios = {
        "M": {
            "1": ("08:00", "08:50"),
            "2": ("08:50", "09:50"),
            "3": ("10:00", "10:50"),
            "4": ("10:50", "11:50"),
            "5": ("11:50", "12:50"),
        },
        "T": {
            "1": ("13:00", "13:50"),
            "2": ("14:00", "14:50"),
            "3": ("14:50", "15:50"),
            "4": ("16:00", "16:50"),
            "5": ("16:50", "17:50"),
            "6": ("18:00", "19:00"),
        },
        "N": {
            "1": ("19:00", "19:50"),
            "2": ("19:50", "20:50"),
            "3": ("20:50", "21:50"),
            "4": ("21:50", "22:50"),
        },
    }

    tokens = codigo.strip().upper().split()
    horarios_por_dia: dict[str, dict[str, Any]] = {}

    for token in tokens:
        match = re.match(r"^([2-7]+)([MTN])([1-6]+)$", token)
        if not match:
            continue

        dias_str, turno, blocos_str = match.groups()
        dias = [mapa_dias[d] for d in dias_str if d in mapa_dias]
        blocos = list(blocos_str)

        if turno in mapa_horarios and blocos:
            h_inicio = mapa_horarios[turno].get(blocos[0], ("08:00", "09:50"))[0]
            h_fim = mapa_horarios[turno].get(blocos[-1], ("08:00", "09:50"))[1]
            horas_bloco = len(blocos)

            for dia in dias:
                if dia not in horarios_por_dia:
                    horarios_por_dia[dia] = {
                        "dia_semana": dia,
                        "hora_inicio": h_inicio,
                        "hora_fim": h_fim,
                        "horas": horas_bloco,
                    }
                else:
                    horarios_por_dia[dia]["hora_inicio"] = min(
                        horarios_por_dia[dia]["hora_inicio"], h_inicio
                    )
                    horarios_por_dia[dia]["hora_fim"] = max(
                        horarios_por_dia[dia]["hora_fim"], h_fim
                    )
                    horarios_por_dia[dia]["horas"] += horas_bloco

    if not horarios_por_dia:
        return {}

    dias_horarios = [
        {
            "dia_semana": v["dia_semana"],
            "hora_inicio": v["hora_inicio"],
            "hora_fim": v["hora_fim"],
        }
        for v in horarios_por_dia.values()
    ]

    horas_por_encontro = list(horarios_por_dia.values())[0]["horas"]
    total_dias = len(horarios_por_dia)
    carga_horaria = total_dias * horas_por_encontro * 15
    limite_faltas_horas = int(carga_horaria * 0.25)

    return {
        "dias_horarios": dias_horarios,
        "horas_por_encontro": horas_por_encontro,
        "carga_horaria": carga_horaria,
        "limite_faltas_horas": limite_faltas_horas,
    }


async def encontrar_disciplina(
    db: AsyncSession,
    disciplina_id: uuid.UUID,
) -> Disciplina:
    query = select(Disciplina).where(Disciplina.id == disciplina_id)
    res = await db.execute(query)
    disciplina = res.scalar_one_or_none()
    if disciplina is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Disciplina não encontrada.",
        )
    return disciplina


@router.post(
    "",
    response_model=DisciplinaResponse,
    status_code=status.HTTP_201_CREATED,
    include_in_schema=False,
)
@router.post(
    "/",
    response_model=DisciplinaResponse,
    status_code=status.HTTP_201_CREATED,
)
async def criar_disciplina(
    disciplina_in: DisciplinaCreate,
    db: AsyncSession = Depends(get_db),
) -> Disciplina:
    """Cria uma nova disciplina no semestre especificado."""
    await validar_semestre_existe(db, disciplina_in.semestre_id)
    await validar_duplicacao_disciplina(
        db=db,
        nome=disciplina_in.nome,
        semestre_id=disciplina_in.semestre_id,
        sigla=disciplina_in.sigla,
        codigo=disciplina_in.codigo,
    )

    dados = disciplina_in.model_dump()

    if disciplina_in.codigo_horario:
        info_unb = processar_codigo_horario_unb(disciplina_in.codigo_horario)
        if info_unb:
            if not dados.get("dias_horarios"):
                dados["dias_horarios"] = info_unb["dias_horarios"]
            dados["horas_por_encontro"] = info_unb["horas_por_encontro"]
            dados["carga_horaria"] = info_unb["carga_horaria"]
            dados["limite_faltas_horas"] = info_unb["limite_faltas_horas"]

    await validar_choque_horario(
        db=db,
        semestre_id=disciplina_in.semestre_id,
        dias_horarios_novos=dados.get("dias_horarios") or [],
    )

    disciplina = Disciplina(**dados)
    db.add(disciplina)
    await db.commit()
    await db.refresh(disciplina)
    return disciplina


@router.get(
    "/cancelamentos/bulk",
    response_model=list[AulaCanceladaResponse],
    status_code=status.HTTP_200_OK,
)
async def listar_aulas_canceladas_bulk(
    semestre_id: uuid.UUID | None = None,
    db: AsyncSession = Depends(get_db),
) -> Any:
    """Lista todas as aulas canceladas em lote filtradas por semestre."""
    query = select(AulaCancelada)
    if semestre_id is not None:
        query = query.join(
            Disciplina, AulaCancelada.disciplina_id == Disciplina.id
        ).where(Disciplina.semestre_id == semestre_id)

    query = query.order_by(AulaCancelada.data.asc())
    res = await db.execute(query)
    return res.scalars().all()


@router.get(
    "/{disciplina_id}",
    response_model=DisciplinaResponse,
    status_code=status.HTTP_200_OK,
)
async def obter_disciplina(
    disciplina_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
) -> Disciplina:
    """Obtém os detalhes de uma disciplina específica por seu ID."""
    return await encontrar_disciplina(db=db, disciplina_id=disciplina_id)


@router.get(
    "",
    response_model=list[DisciplinaResponse],
    status_code=status.HTTP_200_OK,
    include_in_schema=False,
)
@router.get(
    "/", response_model=list[DisciplinaResponse], status_code=status.HTTP_200_OK
)
async def listar_disciplinas(
    semestre_id: uuid.UUID | None = None,
    db: AsyncSession = Depends(get_db),
) -> Any:
    """Lista disciplinas cadastradas (com filtro opcional por semestre_id)."""
    query = select(Disciplina)
    if semestre_id is not None:
        query = query.where(Disciplina.semestre_id == semestre_id)
    res = await db.execute(query)
    return res.scalars().all()


@router.put(
    "/{disciplina_id}",
    response_model=DisciplinaResponse,
    status_code=status.HTTP_200_OK,
)
async def editar_disciplina(
    disciplina_id: uuid.UUID,
    disciplina_in: DisciplinaUpdate,
    db: AsyncSession = Depends(get_db),
) -> Disciplina:
    """Atualiza parcialmente os dados de uma disciplina existente."""
    disciplina = await bloquear_disciplina(db, disciplina_id)

    dados_atualizar = disciplina_in.model_dump(exclude_unset=True)
    if "faltas_atuais_horas" in dados_atualizar:
        registradas = await db.scalar(select(func.sum(FaltaAula.horas)).where(
            FaltaAula.disciplina_id == disciplina_id,
        )) or 0
        total_informado = dados_atualizar["faltas_atuais_horas"]
        if total_informado is None or total_informado < registradas:
            raise HTTPException(
                409, "Desfaça as faltas por aula antes de reduzir o total.",
            )

    if "semestre_id" in dados_atualizar:
        await validar_semestre_existe(db, dados_atualizar["semestre_id"])

    await validar_duplicacao_disciplina(
        db=db,
        nome=dados_atualizar.get("nome", disciplina.nome),
        semestre_id=dados_atualizar.get("semestre_id", disciplina.semestre_id),
        sigla=dados_atualizar.get("sigla"),
        codigo=dados_atualizar.get("codigo"),
        disciplina_id=disciplina_id,
    )

    if "codigo_horario" in dados_atualizar and dados_atualizar["codigo_horario"]:
        info_unb = processar_codigo_horario_unb(dados_atualizar["codigo_horario"])
        if info_unb:
            if "dias_horarios" not in dados_atualizar:
                dados_atualizar["dias_horarios"] = info_unb["dias_horarios"]
            dados_atualizar.setdefault(
                "horas_por_encontro", info_unb["horas_por_encontro"]
            )
            dados_atualizar.setdefault("carga_horaria", info_unb["carga_horaria"])
            dados_atualizar.setdefault(
                "limite_faltas_horas", info_unb["limite_faltas_horas"]
            )

    dias_horarios_finais = (
        dados_atualizar.get("dias_horarios") or disciplina.dias_horarios or []
    )
    if dias_horarios_finais:
        await validar_choque_horario(
            db=db,
            semestre_id=dados_atualizar.get("semestre_id", disciplina.semestre_id),
            dias_horarios_novos=dias_horarios_finais,
            disciplina_id=disciplina_id,
        )

    for campo, valor in dados_atualizar.items():
        setattr(disciplina, campo, valor)

    db.add(disciplina)
    await db.commit()
    await db.refresh(disciplina)
    return disciplina


@router.delete("/{disciplina_id}", status_code=status.HTTP_204_NO_CONTENT)
async def deletar_disciplina(
    disciplina_id: uuid.UUID, db: AsyncSession = Depends(get_db)
) -> None:
    """Remove permanentemente uma disciplina pelo seu ID."""
    disciplina = await encontrar_disciplina(db=db, disciplina_id=disciplina_id)
    await db.delete(disciplina)
    await db.commit()


@router.post(
    "/{disciplina_id}/cancelamentos",
    response_model=AulaCanceladaResponse,
    status_code=status.HTTP_201_CREATED,
)
async def registrar_aula_cancelada(
    disciplina_id: uuid.UUID,
    cancelamento_in: AulaCanceladaCreate,
    db: AsyncSession = Depends(get_db),
) -> AulaCancelada:
    """Registra uma exceção de aula cancelada em uma data específica."""
    disciplina = await bloquear_disciplina(db, disciplina_id)

    query_duplicado = select(AulaCancelada).where(
        AulaCancelada.disciplina_id == disciplina_id,
        AulaCancelada.data == cancelamento_in.data,
    )
    res = await db.execute(query_duplicado)
    if res.scalar_one_or_none() is not None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Esta aula já está registrada como cancelada nesta data.",
        )

    cancelamento = AulaCancelada(
        disciplina_id=disciplina_id,
        data=cancelamento_in.data,
        motivo=cancelamento_in.motivo,
    )
    falta = await encontrar_falta(db, disciplina_id, cancelamento_in.data)
    horas_devolvidas = falta.horas if falta else 0
    if falta:
        disciplina.faltas_atuais_horas = max(
            0, disciplina.faltas_atuais_horas - falta.horas,
        )
        await db.delete(falta)
    db.add(cancelamento)
    await db.commit()
    await db.refresh(cancelamento)
    cancelamento.faltas_devolvidas_horas = horas_devolvidas
    horas = max(1, disciplina.horas_por_encontro)
    cancelamento.aulas_restantes = max(
        0,
        (disciplina.limite_faltas_horas // horas
         - disciplina.faltas_atuais_horas // horas),
    )
    return cancelamento


@router.get(
    "/{disciplina_id}/cancelamentos",
    response_model=list[AulaCanceladaResponse],
    status_code=status.HTTP_200_OK,
)
async def listar_aulas_canceladas(
    disciplina_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
) -> Any:
    """Lista todas as exceções de aulas canceladas de uma disciplina."""
    await encontrar_disciplina(db=db, disciplina_id=disciplina_id)

    query = (
        select(AulaCancelada)
        .where(AulaCancelada.disciplina_id == disciplina_id)
        .order_by(AulaCancelada.data.asc())
    )
    res = await db.execute(query)
    return res.scalars().all()


@router.delete(
    "/{disciplina_id}/cancelamentos/{cancelamento_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def remover_aula_cancelada(
    disciplina_id: uuid.UUID,
    cancelamento_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
) -> None:
    """Desfaz o registro de cancelamento de uma aula específica."""
    await encontrar_disciplina(db=db, disciplina_id=disciplina_id)

    query = select(AulaCancelada).where(
        AulaCancelada.id == cancelamento_id,
        AulaCancelada.disciplina_id == disciplina_id,
    )
    res = await db.execute(query)
    cancelamento = res.scalar_one_or_none()
    if cancelamento is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Registro de aula cancelada não encontrado.",
        )

    await db.delete(cancelamento)
    await db.commit()


@router.get(
    "/{disciplina_id}/resumo-aulas",
    response_model=ResumoAulasResponse,
    status_code=status.HTTP_200_OK,
)
async def obter_resumo_aulas(
    disciplina_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
) -> Any:
    """Calcula o número de encontros reais descontando feriados e cancelamentos."""
    return await calcular_resumo_aulas(db=db, disciplina_id=disciplina_id)
