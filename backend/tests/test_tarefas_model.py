from app.models.tarefa import Tarefa


def test_tarefa_model_defaults():
    tarefa = Tarefa(
        titulo="Estudar para Prova de Cálculo",
        contexto="ACADEMICO",
        esforco=4,
        status="PENDENTE",
    )

    assert tarefa.titulo == "Estudar para Prova de Cálculo"
    assert tarefa.contexto == "ACADEMICO"
    assert tarefa.esforco == 4
    assert tarefa.status == "PENDENTE"
    assert tarefa.descricao is None
    assert tarefa.data_limite is None
    assert tarefa.disciplina_id is None
