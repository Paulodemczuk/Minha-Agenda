# Modelagem de Dados e Diagrama Entidade-Relacionamento (DER) - Minha Agenda

> **Nota:** Este documento especifica o esquema relacional do banco de dados PostgreSQL utilizado pelo backend (SQLAlchemy 2.0 + Alembic), distinguindo as **7 tabelas implementadas** das tabelas reservadas para fases futuras.

---

## Controle de Versão

| Campo | Descrição |
| --- | --- |
| **Autor** | Paulo |
| **Status** | Ativo |
| **Versão** | 1.0.0 |
| **Última Atualização** | 2026-12-11 |

---

## Convenções de Nomenclatura

1. **Nomes de Tabelas:** Plural em minúsculo (`snake_case`). Exemplos: `semestres`, `disciplinas`, `faltas_aulas`, `tarefas`.
2. **Chaves Primárias (PK):** `id` do tipo **UUID** (v4).
3. **Chaves Estrangeiras (FK):** Singular com sufixo `_id` (`semestre_id`, `disciplina_id`).
4. **Datas e Timestamps:** `DATE` para datas de calendário e `TIMESTAMP WITH TIME ZONE` (`TIMESTAMPTZ`) para auditoria (`created_at`, `updated_at`).

---

## 1. Tabelas Implementadas (7 Coleções Ativas)

### Tabela `semestres`
Períodos letivos acadêmicos (RF-001).

| Coluna | Tipo SQL | Nulo? | Chave | Descrição / Restrição |
| --- | --- | --- | --- | --- |
| `id` | UUID | Não | PK | Identificador único do semestre |
| `nome` | VARCHAR(50) | Não | Unique | Nome do período (ex: `"2026.1"`) |
| `data_inicio` | DATE | Não | - | Data de início do semestre letivo |
| `data_fim` | DATE | Não | - | Data de encerramento do semestre |
| `created_at` | TIMESTAMPTZ | Não | - | Registro de criação |
| `updated_at` | TIMESTAMPTZ | Não | - | Registro de atualização |

---

### Tabela `disciplinas`
Matérias vinculadas a um semestre letivo (RF-002).

| Coluna | Tipo SQL | Nulo? | Chave | Descrição / Restrição |
| --- | --- | --- | --- | --- |
| `id` | UUID | Não | PK | Identificador único da disciplina |
| `semestre_id` | UUID | Não | FK | Vínculo com `semestres` (`ON DELETE CASCADE`, indexado) |
| `nome` | VARCHAR(100) | Não | Unique composta | Nome da disciplina (`uq_disciplina_semestre_nome`) |
| `sigla` | VARCHAR(10) | Sim | Unique composta | Sigla curta (`uq_disciplina_semestre_sigla`) |
| `codigo` | VARCHAR(20) | Sim | Unique composta | Código institucional (`uq_disciplina_semestre_codigo`) |
| `professor` | VARCHAR(50) | Sim | - | Docente responsável |
| `sala` | VARCHAR(50) | Sim | - | Local da aula |
| `cor` | VARCHAR(20) | Não | - | Cor hexadecimal de destaque (Default: `#006633`) |
| `codigo_horario` | VARCHAR(30) | Sim | - | Código de horário no padrão UnB (ex: `"24T23"`) |
| `carga_horaria` | INTEGER | Não | - | Carga horária total em horas (Default: `30`) |
| `horas_por_encontro` | INTEGER | Não | - | Horas por dia de aula (Default: `2`) |
| `limite_faltas_horas` | INTEGER | Não | - | Limite permitido de faltas em horas (Default: `7`) |
| `faltas_atuais_horas` | INTEGER | Não | - | Acumulado atual de faltas em horas (Default: `0`) |
| `dias_horarios` | JSON | Sim | - | Lista estruturada dos blocos de aula da semana |
| `created_at` | TIMESTAMPTZ | Não | - | Registro de criação |
| `updated_at` | TIMESTAMPTZ | Não | - | Registro de atualização |

---

### Tabela `avaliacoes`
Provas, trabalhos e atividades avaliativas vinculadas às disciplinas (RF-005).

| Coluna | Tipo SQL | Nulo? | Chave | Descrição / Restrição |
| --- | --- | --- | --- | --- |
| `id` | UUID | Não | PK | Identificador único da avaliação |
| `disciplina_id` | UUID | Não | FK | Vínculo com `disciplinas` (`ON DELETE CASCADE`) |
| `nome` | VARCHAR(100) | Não | - | Nome da avaliação (ex: `"P1"`) |
| `peso` | NUMERIC(4, 2) | Não | - | Peso no cálculo da média ponderada (Default: `1.0`) |
| `nota_obtida` | NUMERIC(4, 2) | Sim | - | Nota de `0.0` a `10.0` (`NULL` se pendente) |
| `data_avaliacao` | DATE | Sim | - | Data agendada da avaliação |
| `status` | VARCHAR(20) | Não | - | Status (`PENDENTE`, `CONCLUIDA`) |
| `created_at` | TIMESTAMPTZ | Não | - | Registro de criação |
| `updated_at` | TIMESTAMPTZ | Não | - | Registro de atualização |

---

### Tabela `tarefas`
Atividades e pendências priorizadas pelo Score de Urgência (RF-003 / RF-004).

| Coluna | Tipo SQL | Nulo? | Chave | Descrição / Restrição |
| --- | --- | --- | --- | --- |
| `id` | UUID | Não | PK | Identificador único da tarefa |
| `titulo` | VARCHAR(150) | Não | - | Título curto da tarefa |
| `descricao` | TEXT | Sim | - | Detalhamento opcional |
| `contexto` | VARCHAR(20) | Não | - | `PESSOAL`, `ACADEMICO` ou `PROFISSIONAL` |
| `esforco` | INTEGER | Não | - | Nível de esforço de `1` a `5` (`CHECK esforco >= 1 AND esforco <= 5`) |
| `data_limite` | DATE | Sim | Index | Prazo limite (`NULL` se sem prazo) |
| `disciplina_id` | UUID | Sim | FK | Vínculo opcional com `disciplinas` (`ON DELETE SET NULL`) |
| `projeto_id` | UUID | Sim | Index | Reservado para o módulo futuro de Projetos |
| `sprint_id` | UUID | Sim | Index | Reservado para o módulo futuro de Sprints |
| `status` | VARCHAR(20) | Não | Index | Status atual (Default: `PENDENTE`) |
| `created_at` | TIMESTAMPTZ | Não | - | Registro de criação |
| `updated_at` | TIMESTAMPTZ | Não | - | Registro de atualização |

---

### Tabela `feriados`
Feriados nacionais e acadêmicos sincronizados (ex: BrasilAPI).

| Coluna | Tipo SQL | Nulo? | Chave | Descrição / Restrição |
| --- | --- | --- | --- | --- |
| `id` | UUID | Não | PK | Identificador único do feriado |
| `data` | DATE | Não | Unique / Index | Data do feriado |
| `nome` | VARCHAR(100) | Não | - | Nome do feriado |
| `tipo` | VARCHAR(30) | Não | - | Tipo do feriado (Default: `"nacional"`) |
| `created_at` | TIMESTAMPTZ | Não | - | Registro de criação |
| `updated_at` | TIMESTAMPTZ | Não | - | Registro de atualização |

---

### Tabela `aulas_canceladas`
Exceções de aulas canceladas em datas específicas.

| Coluna | Tipo SQL | Nulo? | Chave | Descrição / Restrição |
| --- | --- | --- | --- | --- |
| `id` | UUID | Não | PK | Identificador único do registro |
| `disciplina_id` | UUID | Não | FK / Unique composta | Vínculo com `disciplinas` (`ON DELETE CASCADE`) |
| `data` | DATE | Não | Index / Unique composta | Data da aula cancelada (`uq_disciplina_data_cancelada`) |
| `motivo` | VARCHAR(200) | Sim | - | Justificativa opcional |
| `created_at` | TIMESTAMPTZ | Não | - | Registro de criação |
| `updated_at` | TIMESTAMPTZ | Não | - | Registro de atualização |

---

### Tabela `faltas_aulas`
Registro idempotente de faltas por disciplina e data, preservando as horas exatas de cada ocorrência.

| Coluna | Tipo SQL | Nulo? | Chave | Descrição / Restrição |
| --- | --- | --- | --- | --- |
| `id` | UUID | Não | PK | Identificador único da falta |
| `disciplina_id` | UUID | Não | FK / Unique composta | Vínculo com `disciplinas` (`ON DELETE CASCADE`) |
| `data` | DATE | Não | Index / Unique composta | Data da falta (`uq_falta_disciplina_data`) |
| `horas` | INTEGER | Não | - | Horas registradas naquela ocorrência |
| `created_at` | TIMESTAMPTZ | Não | - | Registro de criação |

---

## 2. Tabelas Planejadas (Fase 12+ — Ainda não Criadas)

As entidades abaixo fazem parte do planejamento de expansão (módulo profissional e eventos avulsos) e ainda não possuem migração ativa:

* **`projetos` (RF-007):** projetos corporativos com configuração de duração e quantidade de sprints.
* **`sprints` (RF-007):** ciclos encadeados vinculados a um projeto.
* **`compromissos` (RF-009):** eventos com horário fixo ou de dia inteiro.

---

## 3. Diagrama Entidade-Relacionamento (DER — Esquema Atual)

```mermaid
erDiagram
    semestres ||--o{ disciplinas : "possui"
    disciplinas ||--o{ avaliacoes : "contem"
    disciplinas ||--o{ aulas_canceladas : "registra"
    disciplinas ||--o{ faltas_aulas : "registra"
    disciplinas ||--o{ tarefas : "vincula (opcional)"

    semestres {
        uuid id PK
        varchar nome UK
        date data_inicio
        date data_fim
    }

    disciplinas {
        uuid id PK
        uuid semestre_id FK
        varchar nome
        varchar codigo_horario
        int carga_horaria
        int horas_por_encontro
        int limite_faltas_horas
        int faltas_atuais_horas
    }

    avaliacoes {
        uuid id PK
        uuid disciplina_id FK
        varchar nome
        numeric peso
        numeric nota_obtida
        date data_avaliacao
        varchar status
    }

    tarefas {
        uuid id PK
        varchar titulo
        varchar contexto
        int esforco
        date data_limite
        varchar status
        uuid disciplina_id FK
    }

    feriados {
        uuid id PK
        date data UK
        varchar nome
        varchar tipo
    }

    aulas_canceladas {
        uuid id PK
        uuid disciplina_id FK
        date data
        varchar motivo
    }

    faltas_aulas {
        uuid id PK
        uuid disciplina_id FK
        date data
        int horas
    }
```
