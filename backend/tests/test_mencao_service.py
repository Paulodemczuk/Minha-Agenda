import uuid

from app.models.avaliacao import Avaliacao
from app.services.mencao_service import calcular_mencao_unb, calcular_resumo_mencao


def test_calcular_mencao_unb_faixas():
    assert calcular_mencao_unb(10.0) == "SS"
    assert calcular_mencao_unb(9.0) == "SS"
    assert calcular_mencao_unb(8.95) == "MS"
    assert calcular_mencao_unb(7.0) == "MS"
    assert calcular_mencao_unb(6.5) == "MM"
    assert calcular_mencao_unb(5.0) == "MM"
    assert calcular_mencao_unb(4.0) == "MI"
    assert calcular_mencao_unb(3.0) == "MI"
    assert calcular_mencao_unb(2.5) == "II"
    assert calcular_mencao_unb(0.1) == "II"
    assert calcular_mencao_unb(0.0) == "SR"


def test_calcular_resumo_mencao_vazio():
    disc_id = uuid.uuid4()
    resumo = calcular_resumo_mencao(disc_id, [])

    assert resumo["disciplina_id"] == disc_id
    assert resumo["media_ponderada"] is None
    assert resumo["mencao_atual"] is None
    assert resumo["total_peso_avaliado"] == 0.0
    assert resumo["total_peso_cadastrado"] == 0.0


def test_calcular_resumo_mencao_sem_notas_lancadas():
    disc_id = uuid.uuid4()
    p1 = Avaliacao(
        id=uuid.uuid4(),
        disciplina_id=disc_id,
        nome="Prova 1",
        peso=2.0,
        nota_obtida=None,
    )
    resumo = calcular_resumo_mencao(disc_id, [p1])

    assert resumo["media_ponderada"] is None
    assert resumo["mencao_atual"] is None
    assert resumo["total_peso_avaliado"] == 0.0
    assert resumo["total_peso_cadastrado"] == 2.0


def test_calcular_resumo_mencao_ponderada():
    disc_id = uuid.uuid4()
    p1 = Avaliacao(
        id=uuid.uuid4(),
        disciplina_id=disc_id,
        nome="Prova 1",
        peso=1.0,
        nota_obtida=8.0,
    )
    p2 = Avaliacao(
        id=uuid.uuid4(),
        disciplina_id=disc_id,
        nome="Prova 2",
        peso=2.0,
        nota_obtida=10.0,
    )
    # (8*1 + 10*2) / (1 + 2) = 28 / 3 = 9.33 -> SS

    resumo = calcular_resumo_mencao(disc_id, [p1, p2])

    assert resumo["media_ponderada"] == 9.33
    assert resumo["mencao_atual"] == "SS"
    assert resumo["total_peso_avaliado"] == 3.0
    assert resumo["total_peso_cadastrado"] == 3.0


def test_calcular_resumo_mencao_com_provas_pendentes_como_zero():
    disc_id = uuid.uuid4()
    p1 = Avaliacao(
        id=uuid.uuid4(),
        disciplina_id=disc_id,
        nome="Prova 1",
        peso=2.0,
        nota_obtida=8.0,
    )
    p2 = Avaliacao(
        id=uuid.uuid4(),
        disciplina_id=disc_id,
        nome="Prova 2",
        peso=2.0,
        nota_obtida=None,  # Pendente conta como 0.0
    )
    # (8*2 + 0*2) / (2 + 2) = 16 / 4 = 4.0 -> MI

    resumo = calcular_resumo_mencao(disc_id, [p1, p2])

    assert resumo["media_ponderada"] == 4.0
    assert resumo["mencao_atual"] == "MI"
    assert resumo["total_peso_avaliado"] == 2.0
    assert resumo["total_peso_cadastrado"] == 4.0
