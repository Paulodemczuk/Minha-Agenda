from typing import Sequence

from app.models.avaliacao import Avaliacao


def calcular_mencao_unb(media: float) -> str:
    """Calcula a menção oficial da UnB a partir da média ponderada obtida.

    Escala oficial UnB:
    - SS (Superior): 9.0 a 10.0
    - MS (Médio Superior): 7.0 a 8.9
    - MM (Médio): 5.0 a 6.9
    - MI (Médio Inferior): 3.0 a 4.9
    - II (Inferior): 0.1 a 2.9
    - SR (Sem Rendimento): 0.0
    """
    if media >= 9.0:
        return "SS"
    if media >= 7.0:
        return "MS"
    if media >= 5.0:
        return "MM"
    if media >= 3.0:
        return "MI"
    if media > 0.0:
        return "II"
    return "SR"


def calcular_resumo_mencao(disciplina_id, avaliacoes: Sequence[Avaliacao]) -> dict:
    """Calcula a média ponderada dividindo os pontos pelo peso total.

    Avaliações pendentes sem nota contam como 0.0 na média acumulada.
    Se nenhuma nota tiver sido lançada ainda, retorna None.
    """
    total_peso_cadastrado = sum(a.peso for a in avaliacoes)
    avaliacoes_com_nota = [a for a in avaliacoes if a.nota_obtida is not None]
    total_peso_avaliado = sum(a.peso for a in avaliacoes_com_nota)

    if total_peso_avaliado > 0 and total_peso_cadastrado > 0:
        soma_ponderada = sum(a.nota_obtida * a.peso for a in avaliacoes_com_nota)
        media_ponderada = round(soma_ponderada / total_peso_cadastrado, 2)
        mencao_atual = calcular_mencao_unb(media_ponderada)
    else:
        media_ponderada = None
        mencao_atual = None

    return {
        "disciplina_id": disciplina_id,
        "media_ponderada": media_ponderada,
        "mencao_atual": mencao_atual,
        "total_peso_avaliado": total_peso_avaliado,
        "total_peso_cadastrado": total_peso_cadastrado,
        "avaliacoes": list(avaliacoes),
    }


def calcular_nota_necessaria(
    avaliacoes: Sequence[Avaliacao], media_alvo: float
) -> float | None:
    """Calcula a nota média necessária para atingir uma média alvo.


    Retorna None se não houver peso pendente.
    Retorna 0.0 se a meta já foi atingida.
    """
    total_peso_cadastrado = sum(a.peso for a in avaliacoes)
    if total_peso_cadastrado == 0:
        return None

    avaliacoes_com_nota = [a for a in avaliacoes if a.nota_obtida is not None]
    avaliacoes_pendentes = [a for a in avaliacoes if a.nota_obtida is None]

    total_peso_pendente = sum(a.peso for a in avaliacoes_pendentes)
    if total_peso_pendente == 0:
        return None

    pontos_acumulados = sum(a.nota_obtida * a.peso for a in avaliacoes_com_nota)
    pontos_necessarios = (media_alvo * total_peso_cadastrado) - pontos_acumulados

    if pontos_necessarios <= 0:
        return 0.0

    nota_necessaria = round(pontos_necessarios / total_peso_pendente, 2)
    if nota_necessaria > 10.0:
        return None

    return nota_necessaria


