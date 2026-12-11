# Arquitetura e Estrutura de Diretórios do Backend - Minha Agenda

> **Nota:** Este documento descreve o padrão arquitetural e a organização real dos arquivos do backend Python (FastAPI + SQLAlchemy 2.0 + Pydantic v2), em conformidade com a ADR-002.

---

## Controle de Versão

| Campo | Descrição |
| --- | --- |
| **Autor** | Paulo |
| **Status** | Ativo |
| **Versão** | 1.0.0 |
| **Última Atualização** | 2026-12-11 |

---

## Princípios Adotados no Backend

A organização em camadas isola as **regras de negócio** (cálculo de priorização, menções da UnB, parsing de horários, consolidação da agenda) da camada HTTP (FastAPI) e da infraestrutura (PostgreSQL, Redis):

1. **Separação de responsabilidades:** rotas em `app/api/v1/endpoints/` orquestram HTTP, transações e validações; regras matemáticas e de domínio ficam em `app/services/`.
2. **Contratos fortes com Pydantic v2:** todos os payloads de entrada e saída são tipados em `app/schemas/`.
3. **Persistência assíncrona:** SQLAlchemy 2.0 com `asyncpg`, modelos ORM em `app/models/` e versionamento de schema via Alembic.
4. **Configuração segura por ambiente:** factory `create_app()` em `app/main.py` lê `Settings` (`app/core/config.py`) para controlar `CORS_ORIGINS` e desabilitar `/docs`, `/redoc` e `/openapi.json` quando `ENVIRONMENT=production`.

---

## Árvore Real de Diretórios do Backend

```text
backend/
├── app/
│   ├── api/
│   │   └── v1/
│   │       ├── endpoints/
│   │       │   ├── agenda.py           # Resumo consolidado da agenda diária/semanal
│   │       │   ├── avaliacoes.py       # CRUD de avaliações e cálculo de menção
│   │       │   ├── backup.py           # Exportação JSON, conferência e importação com If-Match
│   │       │   ├── disciplinas.py      # CRUD de disciplinas, cancelamentos e endpoints bulk
│   │       │   ├── faltas.py           # Registro e estorno idempotente de faltas por data
│   │       │   ├── feriados.py         # Sincronização e listagem de feriados
│   │       │   ├── semestres.py        # CRUD de semestres letivos
│   │       │   └── tarefas.py          # CRUD de tarefas com ordenação por Score de Urgência
│   │       └── router.py               # Roteador agregando todos os módulos em /api/v1
│   ├── core/
│   │   └── config.py                   # Variáveis de ambiente (pydantic-settings), CORS e URL asyncpg
│   ├── db/
│   │   ├── base.py                     # DeclarativeBase do SQLAlchemy 2.0
│   │   └── session.py                  # Engine assíncrono, SessionMaker e dependency get_db
│   ├── models/
│   │   ├── __init__.py                 # Registro centralizado dos modelos para metadata/Alembic
│   │   ├── aula_cancelada.py
│   │   ├── avaliacao.py
│   │   ├── disciplina.py
│   │   ├── falta_aula.py
│   │   ├── feriado.py
│   │   ├── semestre.py
│   │   └── tarefa.py
│   ├── schemas/                        # Schemas Pydantic v2 (um módulo por recurso)
│   │   ├── agenda.py
│   │   ├── aula_cancelada.py
│   │   ├── avaliacao.py
│   │   ├── backup.py
│   │   ├── disciplina.py
│   │   ├── falta_aula.py
│   │   ├── feriado.py
│   │   ├── semestre.py
│   │   └── tarefa.py
│   ├── services/                       # Regras de negócio e integrações externas
│   │   ├── agenda_service.py           # Montagem do resumo diário/semanal em America/Sao_Paulo
│   │   ├── disciplinas_service.py      # Parser de códigos UnB e detecção de choque de horários
│   │   ├── faltas_service.py           # Bloqueio transacional e consulta compartilhada de faltas
│   │   ├── feriados_service.py         # Integração com BrasilAPI para feriados
│   │   ├── mencao_service.py           # Média ponderada, escala UnB e simulador de nota necessária
│   │   └── priorizacao.py              # Algoritmo de Score de Urgência das tarefas
│   ├── main.py                         # Factory create_app(), lifespan, CORS e rota /health
│   └── worker.py                       # Estrutura do worker Arq (Redis) para tarefas assíncronas
├── alembic/
│   ├── versions/                       # Migrações versionadas do PostgreSQL
│   └── env.py                          # Runner assíncrono do Alembic
├── scripts/
│   └── init-test-db.sql                # Script de inicialização de banco para Docker
├── tests/                              # Suíte Pytest (unitários + integração com PostgreSQL)
│   ├── conftest.py                     # Banco isolado *_test e cliente ASGI assíncrono
│   ├── test_agenda.py
│   ├── test_avaliacoes.py
│   ├── test_backup.py
│   ├── test_disciplinas.py
│   ├── test_faltas.py
│   ├── test_feriados.py
│   ├── test_health.py
│   ├── test_mencao_service.py
│   ├── test_priorizacao.py
│   ├── test_router.py
│   ├── test_security_config.py
│   ├── test_semestres.py
│   ├── test_tarefas.py
│   ├── test_tarefas_model.py
│   ├── test_tarefas_schemas.py
│   └── test_worker.py
├── .env.example
├── Dockerfile
├── alembic.ini
└── pyproject.toml
```

---

## Fluxo de Dados entre as Camadas

```text
[Cliente Frontend (Next.js PWA)]
         │  1. Requisição HTTP JSON (ex: POST /api/v1/tarefas/)
         ▼
[app/api/v1/endpoints/*.py]
         │  2. Validação de entrada via Pydantic v2 [app/schemas/*.py]
         ▼
[app/services/*.py]
         │  3. Execução de regras de negócio (Score, Menção UnB, Horários, Agenda)
         ▼
[app/models/*.py + app/db/session.py]
         │  4. Persistência transacional assíncrona (SQLAlchemy 2.0 + asyncpg)
         ▼
[PostgreSQL 16]
         │  5. Registro salvo / consultado
         ▼
[app/schemas/*.py]
         │  6. Serialização de resposta JSON
         ▼
[Cliente recebe resposta HTTP]
```
