# Arquitetura e Estrutura de Diretórios do Backend (Clean Architecture) - Minha Agenda

> **Nota:** Este documento especifica o padrão arquitetural e a organização física de arquivos do backend Python (FastAPI + SQLAlchemy 2.0 + Pydantic v2), em conformidade com as diretrizes de desacoplamento da ADR-002 e a tarefa MA-29.

---

## Controle de Versão

| Campo | Descrição |
| --- | --- |
| **Autor** | Paulo |
| **Status** | Em Construção |
| **Versão** | 0.1.0 |
| **Última Atualização** | 2026-07-28 |

---

## Princípios da Clean Architecture (Arquitetura Limpa)

A **Clean Architecture** (Arquitetura Limpa) visa isolar as **Regras de Negócio** (cálculo de priorização de tarefas, nota preditiva, cálculo de faltas) das ferramentas de infraestrutura e frameworks (FastAPI, PostgreSQL, Redis).

### Os 4 Pilares Adotados no Backend:

1. **Independência de Frameworks:** A lógica de cálculo do Score de Urgência não sabe que o FastAPI existe. Ela é composta por código Python puro e testável.
2. **Independência de Banco de Dados:** A camada de serviços de domínio não executa queries diretas no PostgreSQL; ela utiliza abstrações de persistência (Repositories/SQLAlchemy ORM).
3. **Testabilidade:** As regras matemáticas de cálculo de faltas e notas preditivas podem ser testadas via testes unitários instantâneos (pytest) sem necessidade de levantar banco de dados.
4. **Contratos Fortes:** O fluxo de dados entre as camadas utiliza validação estrita via **Pydantic v2** (Schemas).

---

## Árvore de Diretórios do Backend

```text
backend/
├── app/
│   ├── api/                  # Camada de Apresentação (Controladores e Rotas HTTP)
│   │   ├── v1/               # Versionamento da API
│   │   │   ├── endpoints/    # Rotas divididas por recurso
│   │   │   │   ├── semestres.py
│   │   │   │   ├── disciplinas.py
│   │   │   │   ├── avaliacoes.py
│   │   │   │   ├── compromissos.py
│   │   │   │   ├── tarefas.py
│   │   │   │   ├── projetos.py
│   │   │   │   └── dashboard.py
│   │   │   └── router.py     # Roteador principal consolidando os endpoints
│   ├── core/                 # Configurações Globais e Segurança
│   │   ├── config.py         # Leitura de variáveis de ambiente (.env via pydantic-settings)
│   │   ├── security.py       # Funções de hashing e tokens JWT (se aplicável)
│   │   └── exceptions.py     # Exceções customizadas da aplicação
│   ├── db/                   # Camada de Infraestrutura de Banco de Dados
│   │   ├── session.py        # Configuração do Engine e SessionMaker do SQLAlchemy 2.0 (Assíncrono)
│   │   └── base.py           # Importação consolidada de todas as entidades para o Alembic
│   ├── models/               # Camada de Persistência (Modelos ORM SQLAlchemy 2.0)
│   │   ├── semestre.py
│   │   ├── disciplina.py
│   │   ├── avaliacao.py
│   │   ├── compromisso.py
│   │   ├── tarefa.py
│   │   ├── projeto.py
│   │   ├── sprint.py
│   │   ├── feriado.py
│   │   └── aula_cancelada.py
│   ├── schemas/              # Camada de Validação e DTOs (Data Transfer Objects com Pydantic v2)
│   │   ├── semestre.py       # SemestreCreate, SemestreUpdate, SemestreResponse
│   │   ├── disciplina.py
│   │   ├── avaliacao.py
│   │   ├── compromisso.py
│   │   ├── tarefa.py
│   │   ├── projeto.py
│   │   └── dashboard.py
│   ├── services/             # Camada de Regras de Negócio e Serviços de Domínio
│   │   ├── priorizacao.py    # Algoritmo de Score de Urgência (RF-004)
│   │   ├── faltas.py         # Cálculo de limite e conversão de faltas (RF-002)
│   │   ├── notas.py          # Cálculo preditivo de menções (RF-005, RF-006)
│   │   ├── compromissos.py   # Validação e checagem de choque de horário (RF-009)
│   │   └── sprints.py        # Bulk insert e cálculo encadeado de sprints (RF-007)
│   └── main.py               # Ponto de entrada do aplicativo FastAPI (Instanciação do app)
├── alembic/                  # Ferramenta de Migração do Banco de Dados
│   ├── versions/             # Scripts de migração gerados (.py)
│   └── env.py                # Configuração do ambiente Alembic
├── tests/                    # Suíte de Testes Automatizados (pytest)
│   ├── unit/                 # Testes unitários puros das regras em app/services/
│   ├── integration/          # Testes de integração com banco PostgreSQL
│   └── api/                  # Testes das rotas HTTP (TestClient)
├── .env.example              # Exemplo de variáveis de ambiente
├── Dockerfile                # Configuração de container da API Python
├── docker-compose.yml        # Orquestração local (API + PostgreSQL + Redis)
├── pyproject.toml            # Gerenciador de dependências e ferramentas (Poetry/Ruff)
└── README.md
```

---

## Fluxo de Dados entre as Camadas

Quando o cliente (Frontend) envia uma requisição HTTP, o ciclo de vida dos dados segue o fluxo unidirecional abaixo:

```text
[Cliente Web / Mobile]
         │  1. Envia Requisição JSON (ex: POST /api/v1/tarefas)
         ▼
[app/api/v1/endpoints/tarefas.py]
         │  2. Valida o JSON de entrada usando [app/schemas/tarefa.py] (Pydantic v2)
         ▼
[app/services/priorizacao.py]
         │  3. Executa a Lógica de Negócio (Calcula Score de Urgência e Deadline Efetivo)
         ▼
[app/models/tarefa.py]
         │  4. Converte o Schema para Modelo ORM SQLAlchemy 2.0 e persiste no [app/db/session.py]
         ▼
[PostgreSQL Database]
         │  5. Retorna o registro salvo
         ▼
[app/schemas/tarefa.py]
         │  6. Serializa o resultado final em JSON (TarefaResponse)
         ▼
[Cliente Web / Mobile recebendo 201 Created]
```

---
