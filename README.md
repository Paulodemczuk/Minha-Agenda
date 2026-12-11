# Minha Agenda

[![CI Backend](https://github.com/Paulodemczuk/Minha-Agenda/actions/workflows/ci-backend.yml/badge.svg)](https://github.com/Paulodemczuk/Minha-Agenda/actions/workflows/ci-backend.yml)
[![CI Frontend](https://github.com/Paulodemczuk/Minha-Agenda/actions/workflows/ci-frontend.yml/badge.svg)](https://github.com/Paulodemczuk/Minha-Agenda/actions/workflows/ci-frontend.yml)
[![CI Documentation](https://github.com/Paulodemczuk/Minha-Agenda/actions/workflows/ci-docs.yml/badge.svg)](https://github.com/Paulodemczuk/Minha-Agenda/actions/workflows/ci-docs.yml)

Ecossistema full-stack de organização pessoal e gestão acadêmica (modelado para o formato de horários e menções da UnB), estruturado como Progressive Web App (PWA) com foco em desempenho, confiabilidade de dados e arquitetura desacoplada.

**Portal de Documentação Técnica:** [paulodemczuk.github.io/Minha-Agenda](https://paulodemczuk.github.io/Minha-Agenda/)

Toda a regra de negócio (cálculo de média ponderada e menções, simulador de notas, motor de priorização por Score de Urgência, controle transacional de faltas e snapshot de backup) reside no backend FastAPI, mantendo o frontend Next.js enxuto e previsível.

---

## Visão da Interface

### Agenda Unificada (`/agenda`)
![Agenda Unificada](docs/assets/screenshots/agenda.png)

### Grade Horária Semanal (`/horarios`)
![Grade Horária Semanal](docs/assets/screenshots/grade-horaria.png)

### Avaliações e Menção UnB (`/avaliacoes`)
![Avaliações e Menção UnB](docs/assets/screenshots/avaliacoes.png)

---

## Principais Funcionalidades

* **Agenda do Dia e Visão Unificada (`/agenda`):** exibe aulas do dia, provas vinculadas, tarefas atrasadas, pendentes e do dia seguinte, com ações rápidas em bottom sheet e atualização automática na virada do dia.
* **Gestão de Semestres e Disciplinas (`/semestres`, `/disciplinas`):** cadastro de períodos letivos, grade de horários no padrão de códigos da UnB (ex: `24T23`, `35M12`), validação de choque de horários e cancelamento de aulas com estorno automático de faltas.
* **Controle de Faltas por Aula (`/api/v1/faltas`):** registro idempotente por disciplina e data com bloqueio transacional (`SELECT ... FOR UPDATE`), impedindo duplicidade em requisições concorrentes e preservando o histórico de horas por encontro.
* **Grade Horária Semanal (`/horarios`):** visualização semanal adaptativa para desktop e mobile com indicadores de aulas canceladas, faltas registradas e provas próximas.
* **Avaliações e Simulador de Menção UnB (`/avaliacoes`, `/disciplinas/[id]/avaliacoes`):** cálculo automático de média ponderada, conversão para a escala oficial da UnB (`SS`, `MS`, `MM`, `MI`, `II`, `SR`) e simulador interativo da nota necessária nas avaliações pendentes.
* **Motor de Priorização de Tarefas (`/tarefas`):** ordenação dinâmica baseada em Score de Urgência combinando contexto (`PROFISSIONAL`, `ACADEMICO`, `PESSOAL`), esforço e proximidade do prazo, além de preservação de rascunho local de novas tarefas.
* **Backup e Recuperação Transacional (`/configuracoes`, `/api/v1/backup`):** exportação em JSON com isolamento `REPEATABLE READ, READ ONLY`, conferência prévia de conflitos/chaves naturais e importação aditiva protegida por token SHA-256 (`If-Match`).
* **PWA e Experiência Mobile:** instalável via manifesto nativo, Service Worker para casca estática, suporte a temas Claro/Escuro/Sistema e cache síncrono em memória com `useSyncExternalStore`.

---

## Arquitetura

```mermaid
flowchart LR
    Client["Frontend Next.js 16 (PWA + Tailwind + Vitest)"] -->|HTTP /api/v1| API["Backend FastAPI (Async + Pydantic v2)"]
    API -->|SQLAlchemy 2.0 Async| DB[("PostgreSQL 16")]
    API -->|Arq| Redis[("Redis 7")]
```

### Stack Tecnológica

* **Backend:** Python 3.12+, FastAPI, SQLAlchemy 2.0 (assíncrono com `asyncpg`), Pydantic v2, Alembic, Arq + Redis, Ruff e Pytest.
* **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Base UI / Shadcn, Sonner e Vitest + Testing Library.
* **Infraestrutura e Qualidade:** Docker, Docker Compose, GitHub Actions (CI de Backend, Frontend e Documentação) e MkDocs Material.

---

## Estrutura do Repositório

```text
.
├── backend/                # API FastAPI, modelos SQLAlchemy, migrações Alembic e testes Pytest
├── frontend/               # Aplicação Next.js (App Router, PWA) e testes Vitest
├── docs/                   # Documentação técnica (MkDocs)
├── .github/workflows/      # Pipelines de CI (backend, frontend e docs)
├── docker-compose.yml      # PostgreSQL 16, Redis 7 e API containerizada
├── mkdocs.yml              # Configuração do portal de documentação
└── LICENSE                 # Licença MIT
```

---

## Como Executar Localmente

### Pré-requisitos

* Docker e Docker Compose
* Python 3.12+
* Node.js 24+ e `pnpm` 9+

### 1. Clonar o repositório e configurar variáveis de ambiente

```bash
git clone https://github.com/Paulodemczuk/Minha-Agenda.git
cd Minha-Agenda
```

Crie os arquivos de ambiente a partir dos exemplos:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

### 2. Subir PostgreSQL e Redis com Docker Compose

```bash
docker compose up -d db redis
```

*(Opcional: para subir também a API dentro do Docker, execute `docker compose up --build`.)*

### 3. Executar o Backend (FastAPI)

```bash
cd backend
python -m venv .venv
```

Ative o ambiente virtual:
* **Windows (PowerShell):** `.venv\Scripts\Activate.ps1`
* **Linux / macOS:** `source .venv/bin/activate`

Instale as dependências, aplique as migrações e inicie o servidor:

```bash
pip install -e ".[dev]"
alembic upgrade head
uvicorn app.main:app --reload
```

Com `ENVIRONMENT=development`, a documentação interativa da API estará disponível em `http://localhost:8000/docs` e o healthcheck em `http://localhost:8000/health`.

### 4. Executar o Frontend (Next.js)

Em outro terminal:

```bash
cd frontend
pnpm install
pnpm dev
```

A aplicação estará disponível em `http://localhost:3000`. Em desenvolvimento, o Next.js faz proxy automático de `/api/v1/*` para `http://localhost:8000/api/v1/*`.

---

## Testes e Validação

### Backend (com PostgreSQL local ativo)

```bash
cd backend
ruff check .
pytest
```

### Frontend

```bash
cd frontend
pnpm run lint
pnpm run test
pnpm run build
```

### Documentação (MkDocs)

```bash
cd backend
mkdocs serve -f ../mkdocs.yml
```

---

## Documentação Técnica

A especificação viva do projeto está organizada em `docs/`:

* [Requisitos do Sistema](docs/requisitos.md)
* [Decisões Arquiteturais (ADRs)](docs/decisoes_arquitetura.md)
* [Arquitetura do Backend](docs/arquitetura_backend.md)
* [Modelagem de Dados (DER)](docs/modelagem.md)
* [Contratos de API REST](docs/api_contratos.md)
* [Configurações e Confiabilidade](docs/confiabilidade_configuracoes.md)
* [Design System](docs/design_system.md)
* [Roadmap](docs/roadmap.md) e [Backlog](docs/backlog.md)

---

## Licença

Este projeto está licenciado sob a licença [MIT](LICENSE).
