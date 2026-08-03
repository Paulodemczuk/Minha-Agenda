from datetime import date, timedelta

from app.services.priorizacao import calcular_score_urgencia


def test_score_sem_prazo():
    # C=2 (ACADEMICO), E=5, sem prazo -> (2 * 5) / 14 = 0.7143
    score = calcular_score_urgencia("ACADEMICO", 5, None)
    assert score == round(10 / 14, 4)


def test_score_vence_hoje():
    hoje = date(2026, 8, 3)
    # C=3 (PROFISSIONAL), E=2, D=0 -> (3 * 2) * 5 = 30.0
    score = calcular_score_urgencia("PROFISSIONAL", 2, hoje, data_referencia=hoje)
    assert score == 30.0


def test_score_atrasada():
    hoje = date(2026, 8, 3)
    ontem = hoje - timedelta(days=2)  # D = -2
    # C=2 (ACADEMICO), E=5 -> (2 * 5) * (10 + 2) = 120.0
    score = calcular_score_urgencia("ACADEMICO", 5, ontem, data_referencia=hoje)
    assert score == 120.0


def test_score_futuro():
    hoje = date(2026, 8, 3)
    daqui_a_4_dias = hoje + timedelta(days=4)  # D = 4, sqrt(4) = 2
    # C=2 (ACADEMICO), E=5 -> (2 * 5) / 2 = 5.0
    score = calcular_score_urgencia(
        "ACADEMICO", 5, daqui_a_4_dias, data_referencia=hoje
    )
    assert score == 5.0


def test_score_diferenca_pesos_contexto():
    hoje = date(2026, 8, 3)
    prazo = hoje + timedelta(days=1)  # D = 1, sqrt(1) = 1

    # E=2 para os 3 contextos no mesmo prazo:
    score_prof = calcular_score_urgencia("PROFISSIONAL", 2, prazo, data_referencia=hoje)
    score_acad = calcular_score_urgencia("ACADEMICO", 2, prazo, data_referencia=hoje)
    score_pess = calcular_score_urgencia("PESSOAL", 2, prazo, data_referencia=hoje)

    assert score_prof == 6.0  # 3 * 2
    assert score_acad == 4.0  # 2 * 2
    assert score_pess == 2.0  # 1 * 2

    assert score_prof > score_acad > score_pess
