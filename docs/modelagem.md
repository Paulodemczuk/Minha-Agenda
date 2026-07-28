# Modelagem de Dados e Diagrama Entidade-Relacionamento (DER) - Minha Agenda

> **Nota:** Este documento especifica o esquema relacional do banco de dados PostgreSQL para o backend do ecossistema Minha Agenda. Ele serve como referência direta para a criação das entidades no SQLAlchemy 2.0 e para as migrações do Alembic (Fase 4).

---

## Controle de Versão

| Campo | Descrição |
| --- | --- |
| **Autor** | Paulo |
| **Status** | Em Construção |
| **Versão** | 0.1.0 |
| **Última Atualização** | 2026-07-28 |

---

## Convenções de Nomenclatura e Arquitetura

1. **Nomes de Tabelas:** Plural em minúsculo (snake_case). Exemplo: `semestres`, `disciplinas`, `tarefas`, `compromissos`.
2. **Chaves Primárias (PK):** O campo de identificação primária de todas as tabelas será nomeado estritamente como `id`, utilizando o tipo **UUID** (versão 4), garantindo identificadores únicos não sequenciais e seguros para APIs desacopladas.
3. **Chaves Estrangeiras (FK):** Nomeadas no singular com o sufixo `_id`. Exemplo: `semestre_id`, `disciplina_id`, `projeto_id`, `sprint_id`.
4. **Datas e Horários:**
   * Datas sem horário (ex: início de semestre): tipo `DATE`.
   * Horários/Timestamps (ex: início de compromisso, `created_at`): tipo `TIMESTAMP WITH TIME ZONE` (armazenado em UTC no banco de dados).
5. **Auditoria Padrão:** Toda tabela conterá os campos automáticos:
   * `created_at`: Data e hora de criação do registro.
   * `updated_at`: Data e hora da última modificação do registro.

---

## 1. Módulo Acadêmico

### Tabela `semestres`
Armazena os períodos letivos da universidade (RF-001).

| Coluna | Tipo SQL | Nulo? | Chave | Descrição / Restrição |
| --- | --- | --- | --- | --- |
| `id` | UUID | Não | PK | Identificador único do semestre |
| `nome` | VARCHAR(50) | Não | Unique | Nome do período (ex: "2026.1") |
| `data_inicio` | DATE | Não | - | Data de início do semestre letivo |
| `data_fim` | DATE | Não | - | Data de encerramento do semestre |
| `created_at` | TIMESTAMPTZ | Não | - | Registro de criação (Default: NOW()) |
| `updated_at` | TIMESTAMPTZ | Não | - | Registro de atualização |

* **Restrição de Checagem (CHECK Constraint):** `CHECK (data_fim > data_inicio)`

---

### Tabela `disciplinas`
Armazena as matérias vinculadas a um semestre letivo (RF-002).

| Coluna | Tipo SQL | Nulo? | Chave | Descrição / Restrição |
| --- | --- | --- | --- | --- |
| `id` | UUID | Não | PK | Identificador único da disciplina |
| `semestre_id` | UUID | Não | FK | Vínculo com a tabela `semestres` (ON DELETE RESTRICT) |
| `nome` | VARCHAR(100) | Não | - | Nome da disciplina (ex: "Cálculo 1") |
| `creditos` | INTEGER | Não | - | Total de créditos da disciplina (ex: 4) |
| `horas_por_encontro` | INTEGER | Não | - | Carga horária em horas por dia de aula (ex: 2) |
| `sala` | VARCHAR(100) | Sim | - | Local da aula (ex: "Terças no PAT 09") |
| `faltas_acumuladas_horas` | INTEGER | Não | - | Contador de faltas registradas em horas (Default: 0) |
| `horarios` | JSONB | Não | - | Lista de horários semanais no formato JSON |
| `status` | VARCHAR(20) | Não | - | Status da disciplina: `ATIVA`, `CONCLUIDA`, `TRANCADA` |
| `created_at` | TIMESTAMPTZ | Não | - | Registro de criação |
| `updated_at` | TIMESTAMPTZ | Não | - | Registro de atualização |

---

### Tabela `avaliacoes`
Armazena as provas, trabalhos e projetos acadêmicos (RF-005).

| Coluna | Tipo SQL | Nulo? | Chave | Descrição / Restrição |
| --- | --- | --- | --- | --- |
| `id` | UUID | Não | PK | Identificador único da avaliação |
| `disciplina_id` | UUID | Não | FK | Vínculo com `disciplinas` (ON DELETE CASCADE) |
| `nome` | VARCHAR(100) | Não | - | Nome da avaliação (ex: "Prova 1") |
| `peso` | NUMERIC(4, 2) | Não | - | Peso da nota no cálculo final (Default: 1.0) |
| `nota_obtida` | NUMERIC(4, 2) | Sim | - | Nota alcançada de 0.0 a 10.0 (Null se pendente) |
| `data_avaliacao` | DATE | Sim | - | Data agendada da avaliação |
| `status` | VARCHAR(20) | Não | - | Status da avaliação: `PENDENTE`, `CONCLUIDA` |
| `created_at` | TIMESTAMPTZ | Não | - | Registro de criação |
| `updated_at` | TIMESTAMPTZ | Não | - | Registro de atualização |

* **Restrição de Checagem (CHECK Constraint):** `CHECK (nota_obtida IS NULL OR (nota_obtida >= 0.0 AND nota_obtida <= 10.0))`

---

## 2. Módulo Compromissos (Eventos)

### Tabela `compromissos`
Armazena compromissos com horário fixo ou de dia inteiro (RF-009).

| Coluna | Tipo SQL | Nulo? | Chave | Descrição / Restrição |
| --- | --- | --- | --- | --- |
| `id` | UUID | Não | PK | Identificador único do compromisso |
| `titulo` | VARCHAR(150) | Não | - | Título curto do compromisso |
| `descricao` | TEXT | Sim | - | Detalhamento livre |
| `data_hora_inicio` | TIMESTAMPTZ | Não | - | Data e hora de início do compromisso |
| `data_hora_fim` | TIMESTAMPTZ | Não | - | Data e hora de encerramento do compromisso |
| `is_all_day` | BOOLEAN | Não | - | Marcação de evento de dia inteiro (Default: false) |
| `local_link` | VARCHAR(255) | Sim | - | Endereço físico ou link de videochamada |
| `contexto` | VARCHAR(20) | Não | - | Contexto: `PESSOAL`, `ACADEMICO`, `PROFISSIONAL` |
| `disciplina_id` | UUID | Sim | FK | Vínculo opcional com `disciplinas` (ON DELETE SET NULL) |
| `projeto_id` | UUID | Sim | FK | Vínculo opcional com `projetos` (ON DELETE SET NULL) |
| `created_at` | TIMESTAMPTZ | Não | - | Registro de criação |
| `updated_at` | TIMESTAMPTZ | Não | - | Registro de atualização |

* **Restrição de Checagem (CHECK Constraint):** `CHECK (data_hora_fim > data_hora_inicio)`

---

## 3. Módulo Tarefas (To-Do)

### Tabela `tarefas`
Armazena as atividades e pendências (RF-003, RF-004, RF-008).

| Coluna | Tipo SQL | Nulo? | Chave | Descrição / Restrição |
| --- | --- | --- | --- | --- |
| `id` | UUID | Não | PK | Identificador único da tarefa |
| `titulo` | VARCHAR(150) | Não | - | Título curto da tarefa |
| `descricao` | TEXT | Sim | - | Detalhamento livre |
| `contexto` | VARCHAR(20) | Não | - | Contexto: `PESSOAL`, `ACADEMICO`, `PROFISSIONAL` |
| `esforco` | INTEGER | Não | - | Pontuação de esforço de 1 a 5 (Default: 1) |
| `data_limite` | DATE | Sim | - | Deadline explícito (Null se sem prazo ou dinâmico de Sprint) |
| `disciplina_id` | UUID | Sim | FK | Vínculo opcional com `disciplinas` (ON DELETE SET NULL) |
| `projeto_id` | UUID | Sim | FK | Vínculo opcional com `projetos` (ON DELETE SET NULL) |
| `sprint_id` | UUID | Sim | FK | Vínculo opcional com `sprints` (ON DELETE SET NULL) |
| `status` | VARCHAR(20) | Não | - | Status (`PENDENTE`, `CONCLUIDA`, `TO_DO`, `IN_PROGRESS`, `IN_REVIEW`, `DONE`) |
| `created_at` | TIMESTAMPTZ | Não | - | Registro de criação |
| `updated_at` | TIMESTAMPTZ | Não | - | Registro de atualização |

* **Restrição de Checagem (CHECK Constraint):** `CHECK (esforco >= 1 AND esforco <= 5)`

---

## 4. Módulo Profissional

### Tabela `projetos`
Armazena os projetos corporativos (RF-007).

| Coluna | Tipo SQL | Nulo? | Chave | Descrição / Restrição |
| --- | --- | --- | --- | --- |
| `id` | UUID | Não | PK | Identificador único do projeto |
| `nome` | VARCHAR(100) | Não | - | Nome do projeto corporativo |
| `descricao` | TEXT | Sim | - | Descrição livre do projeto |
| `data_inicio` | DATE | Não | - | Data de início da 1ª sprint |
| `duracao_sprint_dias` | INTEGER | Não | - | Duração em dias de cada sprint (7 ou 14) |
| `quantidade_sprints` | INTEGER | Não | - | Número de sprints geradas |
| `status` | VARCHAR(20) | Não | - | Status: `ACTIVE`, `COMPLETED`, `ARCHIVED` |
| `created_at` | TIMESTAMPTZ | Não | - | Registro de criação |
| `updated_at` | TIMESTAMPTZ | Não | - | Registro de atualização |

---

### Tabela `sprints`
Armazena as sprints geradas automaticamente para um projeto (RF-007).

| Coluna | Tipo SQL | Nulo? | Chave | Descrição / Restrição |
| --- | --- | --- | --- | --- |
| `id` | UUID | Não | PK | Identificador único da sprint |
| `projeto_id` | UUID | Não | FK | Vínculo com `projetos` (ON DELETE CASCADE) |
| `nome` | VARCHAR(50) | Não | - | Nome gerado (ex: "Sprint 1") |
| `data_inicio` | DATE | Não | - | Data de início da sprint |
| `data_fim` | DATE | Não | - | Data de término da sprint |
| `status` | VARCHAR(20) | Não | - | Status: `ACTIVE`, `PLANNED`, `CLOSED` |
| `created_at` | TIMESTAMPTZ | Não | - | Registro de criação |
| `updated_at` | TIMESTAMPTZ | Não | - | Registro de atualização |

* **Restrição de Checagem (CHECK Constraint):** `CHECK (data_fim > data_inicio)`

---

## 5. Módulo Suporte e Calendário

### Tabela `feriados`
Armazena feriados nacionais e do DF consultados via API (Jornada do Usuário 3.2).

| Coluna | Tipo SQL | Nulo? | Chave | Descrição / Restrição |
| --- | --- | --- | --- | --- |
| `id` | UUID | Não | PK | Identificador único do feriado |
| `nome` | VARCHAR(100) | Não | - | Nome do feriado |
| `data` | DATE | Não | - | Data do feriado |
| `tipo` | VARCHAR(20) | Não | - | Tipo: `NACIONAL`, `ESTADUAL_DF` |

---

### Tabela `aulas_canceladas`
Registra cancelamentos pontuais de aulas (Jornada do Usuário 3.1).

| Coluna | Tipo SQL | Nulo? | Chave | Descrição / Restrição |
| --- | --- | --- | --- | --- |
| `id` | UUID | Não | PK | Identificador único do registro |
| `disciplina_id` | UUID | Não | FK | Vínculo com `disciplinas` (ON DELETE CASCADE) |
| `data` | DATE | Não | - | Data da aula cancelada |

---

## 6. Diagrama Entidade-Relacionamento (DER)

```mermaid
erDiagram
    semestres ||--o{ disciplinas : "possui"
    disciplinas ||--o{ avaliacoes : "contem"
    disciplinas ||--o{ aulas_canceladas : "registra"
    disciplinas ||--o{ tarefas : "vincula (opcional)"
    disciplinas ||--o{ compromissos : "vincula (opcional)"

    projetos ||--o{ sprints : "gera"
    projetos ||--o{ compromissos : "vincula (opcional)"
    projetos ||--o{ tarefas : "vincula (opcional)"
    sprints ||--o{ tarefas : "aloca (opcional)"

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
        int creditos
        int horas_por_encontro
        varchar status
    }

    avaliacoes {
        uuid id PK
        uuid disciplina_id FK
        varchar nome
        numeric peso
        numeric nota_obtida
        varchar status
    }

    compromissos {
        uuid id PK
        varchar titulo
        timestamptz data_hora_inicio
        timestamptz data_hora_fim
        boolean is_all_day
        varchar contexto
        uuid disciplina_id FK
        uuid projeto_id FK
    }

    tarefas {
        uuid id PK
        varchar titulo
        varchar contexto
        int esforco
        date data_limite
        varchar status
        uuid disciplina_id FK
        uuid projeto_id FK
        uuid sprint_id FK
    }

    projetos {
        uuid id PK
        varchar nome
        date data_inicio
        int duracao_sprint_dias
        int quantidade_sprints
        varchar status
    }

    sprints {
        uuid id PK
        uuid projeto_id FK
        varchar nome
        date data_inicio
        date data_fim
        varchar status
    }

    feriados {
        uuid id PK
        varchar nome
        date data
        varchar tipo
    }

    aulas_canceladas {
        uuid id PK
        uuid disciplina_id FK
        date data
    }
```

