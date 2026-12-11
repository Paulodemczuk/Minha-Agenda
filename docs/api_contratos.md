# Especificação de Contratos de API (FastAPI) - Minha Agenda

> **Nota:** Este documento especifica as rotas HTTP, payloads de requisição/resposta (Schemas Pydantic v2) e códigos de status da API backend do ecossistema Minha Agenda.

---

## Controle de Versão

| Campo | Descrição |
| --- | --- |
| **Autor** | Paulo |
| **Status** | Ativo |
| **Versão** | 1.0.0 |
| **Última Atualização** | 2026-12-11 |

> **Fonte da verdade em tempo de execução:** com a API rodando localmente (`ENVIRONMENT=development`), a especificação OpenAPI completa e interativa está disponível em `http://localhost:8000/docs`.

---

## Mapa de Endpoints Implementados

| Recurso | Prefixo / Rotas Principais | Descrição |
| --- | --- | --- |
| **Health** | `GET /health` | Status operacional da API e ambiente |
| **Semestres** | `GET/POST /api/v1/semestres/`, `GET/PUT/DELETE /api/v1/semestres/{id}` | CRUD de semestres letivos com validação de sobreposição |
| **Disciplinas** | `GET/POST /api/v1/disciplinas/`, `GET/PUT/DELETE /api/v1/disciplinas/{id}` | CRUD de disciplinas, horários UnB e controle de faltas |
| **Cancelamentos** | `GET/POST /api/v1/disciplinas/{id}/cancelamentos`, `DELETE .../{cancelamento_id}`, `GET /api/v1/disciplinas/cancelamentos/bulk` | Cancelamento/restauração de aulas com estorno automático de falta |
| **Avaliações e Menções** | `GET/POST /api/v1/disciplinas/{id}/avaliacoes`, `PUT/DELETE /api/v1/avaliacoes/{id}`, `GET /api/v1/disciplinas/{id}/resumo-mencao`, `GET /api/v1/disciplinas/resumo-mencao/bulk` | Gestão de notas, cálculo de média ponderada, menção UnB e simulador |
| **Faltas por Aula** | `GET/POST /api/v1/faltas/`, `DELETE /api/v1/faltas/{disciplina_id}/{data}` | Registro e estorno idempotente de faltas por data |
| **Feriados** | `GET /api/v1/feriados/`, `POST /api/v1/feriados/sincronizar/{ano}` | Listagem e sincronização de feriados nacionais |
| **Tarefas** | `GET/POST /api/v1/tarefas/`, `GET/PUT/DELETE /api/v1/tarefas/{id}` | CRUD paginado com ordenação dinâmica por Score de Urgência |
| **Agenda Unificada** | `GET /api/v1/agenda/resumo` | Resumo consolidado diário e semanal (aulas, provas, faltas e tarefas) |
| **Backup** | `GET /api/v1/backup/`, `POST /api/v1/backup/conferir`, `POST /api/v1/backup/importar` | Exportação `REPEATABLE READ`, conferência de conflitos e importação via `If-Match` |

*(Os detalhes dos endpoints de `/faltas` e `/backup` também estão descritos em [Configurações e Confiabilidade](confiabilidade_configuracoes.md). Os módulos de Compromissos e Projetos/Sprints descritos mais abaixo são especificações de referência para fases futuras.)*

---

## Padronização e Arquitetura da API REST

1. **Prefixo Global das Rotas:** `/api/v1`
2. **Formato de Dados:** `application/json` (nomenclatura em `snake_case`).
3. **Verbos HTTP Utilizados:**
   * `GET`: Leitura e listagem de recursos.
   * `POST`: Criação de novos recursos.
   * `PUT` / `PATCH`: Atualização total ou parcial de recursos.
   * `DELETE`: Remoção de recursos.
4. **Códigos de Status HTTP Padrão:**
   * `200 OK`: Requisição processada com sucesso.
   * `201 Created`: Novo recurso criado com sucesso.
   * `204 No Content`: Recurso deletado com sucesso (sem corpo de resposta).
   * `400 Bad Request`: Erro de regra de negócio (ex: data final anterior à data inicial).
   * `404 Not Found`: Recurso não encontrado pelo ID.
   * `422 Unprocessable Entity`: Falha na validação do schema Pydantic.

---

## 1. Módulo Acadêmico

### A. Semestres (`/api/v1/semestres`)

#### `POST /api/v1/semestres`
Cria um novo semestre letivo (RF-001).

* **Payload de Entrada (SemestreCreateSchema):**
```json
{
  "nome": "2026.1",
  "data_inicio": "2026-03-09",
  "data_fim": "2026-07-15"
}
```

* **Resposta de Sucesso (`201 Created` - SemestreResponseSchema):**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "nome": "2026.1",
  "data_inicio": "2026-03-09",
  "data_fim": "2026-07-15",
  "created_at": "2026-07-28T18:00:00Z",
  "updated_at": "2026-07-28T18:00:00Z"
}
```

* **Respostas de Erro:**
  * `400 Bad Request`: `"A data de fim do semestre deve ser posterior à data de início."`
  * `409 Conflict`: `"Já existe um semestre cadastrado com esse nome."`

---

#### `GET /api/v1/semestres`
Lista todos os semestres cadastrados.

* **Resposta de Sucesso (`200 OK`):** Lista de `SemestreResponseSchema`.

---

### B. Disciplinas (`/api/v1/disciplinas`)

#### `POST /api/v1/disciplinas`
Cadastra uma nova disciplina no semestre (RF-002).

* **Payload de Entrada (DisciplinaCreateSchema):**
```json
{
  "semestre_id": "550e8400-e29b-41d4-a716-446655440000",
  "nome": "Cálculo 1",
  "creditos": 4,
  "horas_por_encontro": 2,
  "sala": "PAT 09",
  "horarios": [
    { "dia_semana": 2, "horario_inicio": "14:00" },
    { "dia_semana": 4, "horario_inicio": "14:00" }
  ]
}
```

* **Resposta de Sucesso (`201 Created` - DisciplinaResponseSchema):**
Retorna a disciplina com os cálculos computados pelo backend:
```json
{
  "id": "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
  "semestre_id": "550e8400-e29b-41d4-a716-446655440000",
  "nome": "Cálculo 1",
  "creditos": 4,
  "horas_por_encontro": 2,
  "sala": "PAT 09",
  "faltas_acumuladas_horas": 0,
  "limite_faltas_horas": 15.0,
  "dias_faltas_permitidos": 7,
  "dias_faltas_restantes": 7,
  "horarios": [
    { "dia_semana": 2, "horario_inicio": "14:00" },
    { "dia_semana": 4, "horario_inicio": "14:00" }
  ],
  "status": "ATIVA",
  "warning_choque_horario": null
}
```

* **Aviso de Choque de Horário (RF-002 - Regra 5):**
Se houver choque de horário com outra disciplina do mesmo semestre, o backend aceita o salvamento, mas retorna no campo `warning_choque_horario` a mensagem de alerta.

---

## 2. Módulo Compromissos (Eventos - RF-009)

### `POST /api/v1/compromissos`
Agenda um novo compromisso.

* **Payload de Entrada (CompromissoCreateSchema):**
```json
{
  "titulo": "Reunião de Alinhamento",
  "descricao": "Alinhamento semanal de metas",
  "data_hora_inicio": "2026-08-10T14:00:00Z",
  "data_hora_fim": "2026-08-10T15:00:00Z",
  "is_all_day": false,
  "local_link": "https://meet.google.com/abc-defg-hij",
  "contexto": "PROFISSIONAL",
  "disciplina_id": null,
  "projeto_id": "770e8400-e29b-41d4-a716-446655440999",
  "confirmar_sobreposicao": false
}
```

* **Resposta de Sucesso (`201 Created`):**
```json
{
  "id": "990e8400-e29b-41d4-a716-446655440888",
  "titulo": "Reunião de Alinhamento",
  "descricao": "Alinhamento semanal de metas",
  "data_hora_inicio": "2026-08-10T14:00:00Z",
  "data_hora_fim": "2026-08-10T15:00:00Z",
  "is_all_day": false,
  "local_link": "https://meet.google.com/abc-defg-hij",
  "contexto": "PROFISSIONAL",
  "disciplina_id": null,
  "projeto_id": "770e8400-e29b-41d4-a716-446655440999",
  "created_at": "2026-07-28T18:00:00Z",
  "updated_at": "2026-07-28T18:00:00Z"
}
```

* **Aviso Suave de Choque de Horários (`409 Conflict` com `warning`):**
Se houver outro compromisso no mesmo horário e `confirmar_sobreposicao` for `false`, o backend retorna erro `409` avisando sobre a colisão:
```json
{
  "error": "CHOQUE_DE_HORARIO",
  "mensagem": "Existe um compromisso colidente nesse horário: 'Consulta Médica' (14:00 - 15:00).",
  "requer_confirmacao": true
}
```
Se o usuário reenviar a requisição com `"confirmar_sobreposicao": true`, o backend persiste o agendamento com status `201 Created`.

---

## 3. Módulo Tarefas (To-Do & Priorização - RF-003, RF-004)

### `POST /api/v1/tarefas`
Cria uma nova tarefa.

* **Payload de Entrada (TarefaCreateSchema):**
```json
{
  "titulo": "Entregar Relatório de Estágio",
  "descricao": "Preencher formulário de atividades",
  "contexto": "PROFISSIONAL",
  "esforco": 3,
  "data_limite": null,
  "disciplina_id": null,
  "projeto_id": "770e8400-e29b-41d4-a716-446655440999",
  "sprint_id": "880e8400-e29b-41d4-a716-446655440777"
}
```

* **Resposta de Sucesso (`201 Created` - TarefaResponseSchema):**
```json
{
  "id": "110e8400-e29b-41d4-a716-446655440111",
  "titulo": "Entregar Relatório de Estágio",
  "descricao": "Preencher formulário de atividades",
  "contexto": "PROFISSIONAL",
  "esforco": 3,
  "data_limite": null,
  "data_limite_efetiva": "2026-08-14",
  "score_urgencia": 4.02,
  "disciplina_id": null,
  "projeto_id": "770e8400-e29b-41d4-a716-446655440999",
  "sprint_id": "880e8400-e29b-41d4-a716-446655440777",
  "status": "TO_DO",
  "created_at": "2026-07-28T18:00:00Z",
  "updated_at": "2026-07-28T18:00:00Z"
}
```
*(Nota: O campo `data_limite_efetiva` é calculado dinamicamente no backend via COALESCE a partir da `data_fim` da Sprint vinculada, e o `score_urgencia` é gerado pelo algoritmo do RF-004).*

---

### `GET /api/v1/tarefas/dashboard`
Retorna a lista de tarefas pendentes ordenadas pelo Score de Urgência (do maior para o menor).

* **Parâmetros de Query (Opcionais):** `?contexto=PROFISSIONAL` (Filtra por contexto).
* **Resposta de Sucesso (`200 OK`):** Lista ordenada de `TarefaResponseSchema`.

---

### `PATCH /api/v1/tarefas/{id}/status`
Atualiza o status de uma tarefa.

* **Payload de Entrada (TarefaStatusUpdateSchema):**
```json
{
  "status": "DONE"
}
```

* **Resposta de Sucesso (`200 OK`):** Objeto `TarefaResponseSchema` atualizado.

---

## 4. Módulo Profissional (Projetos & Bulk Sprints - RF-007)

### `POST /api/v1/projetos`
Cria um projeto e gera automaticamente as Sprints em lote de forma encadeada.

* **Payload de Entrada (ProjetoCreateSchema):**
```json
{
  "nome": "Refatoração do Backend",
  "descricao": "Migração para FastAPI e SQLAlchemy 2.0",
  "data_inicio": "2026-08-01",
  "duracao_sprint_dias": 14,
  "quantidade_sprints": 4
}
```

* **Resposta de Sucesso (`201 Created` - ProjetoComSprintsResponseSchema):**
```json
{
  "id": "770e8400-e29b-41d4-a716-446655440999",
  "nome": "Refatoração do Backend",
  "descricao": "Migração para FastAPI e SQLAlchemy 2.0",
  "data_inicio": "2026-08-01",
  "duracao_sprint_dias": 14,
  "quantidade_sprints": 4,
  "status": "ACTIVE",
  "sprints": [
    { "id": "s1-id", "nome": "Sprint 1", "data_inicio": "2026-08-01", "data_fim": "2026-08-15", "status": "ACTIVE" },
    { "id": "s2-id", "nome": "Sprint 2", "data_inicio": "2026-08-16", "data_fim": "2026-08-30", "status": "PLANNED" },
    { "id": "s3-id", "nome": "Sprint 3", "data_inicio": "2026-08-31", "data_fim": "2026-09-14", "status": "PLANNED" },
    { "id": "s4-id", "nome": "Sprint 4", "data_inicio": "2026-09-15", "data_fim": "2026-09-29", "status": "PLANNED" }
  ]
}
```

---

## 5. Módulo Dashboard Diária e Calendário

### `GET /api/v1/dashboard/semanal`
Retorna a visão unificada de 7 dias (aulas ativas, compromissos, feriados e tarefas urgentes).

* **Parâmetros de Query:** `?data_referencia=2026-08-10`
* **Resposta de Sucesso (`200 OK`):**
```json
{
  "data_referencia": "2026-08-10",
  "dias": [
    {
      "data": "2026-08-10",
      "dia_semana": 1,
      "feriado": null,
      "aulas": [
        { "disciplina_id": "a1b2...", "nome": "Cálculo 1", "horario_inicio": "14:00", "sala": "PAT 09", "cancelada": false }
      ],
      "compromissos": [
        { "id": "990e...", "titulo": "Reunião de Alinhamento", "horario_inicio": "14:00", "horario_fim": "15:00", "is_all_day": false }
      ],
      "tarefas_vencendo": [
        { "id": "110e...", "titulo": "Entregar Relatório", "score_urgencia": 4.02 }
      ]
    }
  ]
}
```

---

## 6. Módulo de Avaliações, Provas & Menção UnB (`/api/v1/avaliacoes`)

### `POST /api/v1/avaliacoes`
Cadastra uma nova avaliação/prova vinculada a uma disciplina.

* **Payload de Entrada (`AvaliacaoCreateSchema`):**
```json
{
  "disciplina_id": "880e8400-e29b-41d4-a716-446655440000",
  "nome": "Prova 1 (P1)",
  "data_avaliacao": "2026-09-25",
  "peso": 4.0,
  "nota_obtida": null
}
```

* **Resposta de Sucesso (`201 Created` - `AvaliacaoResponseSchema`):**
```json
{
  "id": "990e8400-e29b-41d4-a716-446655440123",
  "disciplina_id": "880e8400-e29b-41d4-a716-446655440000",
  "nome": "Prova 1 (P1)",
  "data_avaliacao": "2026-09-25",
  "peso": 4.0,
  "nota_obtida": null,
  "status": "PENDENTE",
  "created_at": "2026-08-03T22:50:00Z"
}
```

### `GET /api/v1/avaliacoes/disciplina/{disciplina_id}`
Retorna todas as avaliações de uma disciplina com o resumo computado de Média Ponderada Parcial e Menção Esperada (UnB).

* **Resposta de Sucesso (`200 OK` - `ResumoAvaliacoesResponseSchema`):**
```json
{
  "disciplina_id": "880e8400-e29b-41d4-a716-446655440000",
  "media_parcial": 8.5,
  "mencao_estimada": "MS",
  "avaliacoes": [
    { "id": "1", "nome": "Prova 1 (P1)", "peso": 4.0, "nota_obtida": 8.5, "status": "CONCLUIDA" },
    { "id": "2", "nome": "Prova 2 (P2)", "peso": 6.0, "nota_obtida": null, "status": "PENDENTE" }
  ]
}
```


---

## 7. Módulo de Agenda & Central Operacional (`/api/v1/agenda`)

### `GET /api/v1/agenda/resumo`
Retorna a agenda consolidada contendo as aulas do dia/semana (com injeção de provas e nota alvo recomendada) e as tarefas pendentes a vencer hoje e amanhã.

* **Parâmetros de Query Opcionais:**
  * `data_referencia` (date, ex: `2026-08-05`): Data base de consulta. Padrão: data atual do servidor.

* **Resposta de Sucesso (`200 OK` - `AgendaResumoSchema`):**
```json
{
  "data_referencia": "2026-08-05",
  "aulas_hoje": [
    {
      "disciplina_id": "880e8400-e29b-41d4-a716-446655440000",
      "disciplina_nome": "Cálculo 1",
      "sala": "PAT 09",
      "horario_inicio": "14:00",
      "tem_prova": true,
      "prova_info": {
        "id": "990e8400-e29b-41d4-a716-446655440123",
        "nome": "Prova 1 (P1)",
        "peso": 4.0,
        "nota_alvo_ms": 7.0
      }
    }
  ],
  "tarefas_vincendas": [
    {
      "id": "110e8400-e29b-41d4-a716-446655440000",
      "titulo": "Lista de Exercícios 3",
      "contexto": "ACADEMICO",
      "data_limite": "2026-08-05",
      "score_urgencia": 16.5,
      "vence_hoje": true
    },
    {
      "id": "220e8400-e29b-41d4-a716-446655440000",
      "titulo": "Relatório de Física",
      "contexto": "ACADEMICO",
      "data_limite": "2026-08-06",
      "score_urgencia": 9.2,
      "vence_hoje": false
    }
  ]
}
```
