import pytest
from pydantic import ValidationError

from app.schemas.tarefa import ContextoEnum, TarefaCreate, TarefaUpdate


def test_tarefa_create_schema_valid():
    data = TarefaCreate(
        titulo="Entregar trabalho de IA",
        descricao="Trabalho em dupla",
        contexto=ContextoEnum.ACADEMICO,
        esforco=3,
    )
    assert data.titulo == "Entregar trabalho de IA"
    assert data.contexto == ContextoEnum.ACADEMICO
    assert data.esforco == 3


def test_tarefa_create_esforco_invalid():
    with pytest.raises(ValidationError):
        TarefaCreate(
            titulo="Esforço inválido",
            esforco=6,  # Limite é 5
        )

    with pytest.raises(ValidationError):
        TarefaCreate(
            titulo="Esforço menor que 1",
            esforco=0,  # Mínimo é 1
        )


def test_tarefa_create_titulo_apenas_espacos():
    with pytest.raises(ValidationError):
        TarefaCreate(
            titulo="     ",  # Apenas espaços
        )


def test_tarefa_update_schema_partial():
    update_data = TarefaUpdate(esforco=5)
    assert update_data.esforco == 5
    assert update_data.titulo is None
    assert update_data.contexto is None
