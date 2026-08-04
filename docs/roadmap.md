# Roadmap de Desenvolvimento - Minha Agenda

Este documento detalha o ciclo de vida do desenvolvimento do MVP do ecossistema Minha Agenda. Ele serve como o guia estratégico de marcos do projeto, definindo as metas e critérios de conclusão para cada etapa.

---

## Tabela de Progresso e Marcos

| Fase | Objetivo Principal | Principais Critérios de Aceite | Status |
| :--- | :--- | :--- | :--- |
| **Fase 1: Concepção & Requisitos** | Alinhar o escopo de negócio e limites do MVP. | Requisitos funcionais e regras descritas em markdown. | **Concluída** |
| **Fase 2: Gestão, Backlog & ADRs** | Planejar a execução e registrar decisões de stack. | Backlog do Módulo 1 criado e ADRs primordiais registradas. | **Concluída** |
| **Fase 3: Modelagem & Design de APIs** | Desenhar banco e rotas de todos os módulos. | Esquemas de tabelas e endpoints documentados para todo o ecossistema. | **Concluída** |
| **Fase 4: Infraestrutura, CI & Setup** | Isolar ambiente com Docker e garantir CI. | Containers de banco/redis conectados e pipeline de CI (Actions) ativa. | **Concluída** |
| **Fase 5: Código & Testes (Módulo 1)** | Implementar Semestres, Disciplinas e Grade Semanal. | Backend e Frontend de semestres, disciplinas e grade semanal integrados com testes. | **Concluída** |
| **Fase 6: Código & Testes (Módulo 2)** | Implementar Tarefas, Motor & Score de Urgência. | Score de urgência ordenando a fila diária e dashboard de priorização funcional. | **Concluída** |
| **Fase 7: Código & Testes (Módulo 3)** | Implementar Avaliações e Menções Preditivas. | Cálculo de média parcial e simulação de notas necessárias operacionais. | **Em Andamento** |
| **Fase 8: Código & Testes (Módulo 4)** | Implementar Calendário Geral Unificado. | Linha do tempo integrada cruzando Aulas, Tarefas e Provas marcadas. | Pendente |
| **Fase 9: Deploy, Governança & PWA** | Garantir documentação e portabilidade PWA. | PWA funcional com push notifications e MkDocs publicado. | Pendente |

---

## Detalhamento das Fases

### Fase 1: Concepção & Requisitos
Mapeamento do escopo do ecossistema, regras de negócio e limites do MVP.

* **Objetivo:** Garantir alinhamento total de produto antes de desenhar a tecnologia.
* **Critério de Aceite (DoD):**
  - [x] Documento oficial de especificações e ideias futuras consolidado em [requisitos.md](requisitos.md).
* **Transition Gate:** Especificações funcionais aprovadas e congeladas para a versão 1.0.0.

---

### Fase 2: Gestão, Backlog & ADRs
Mapeamento das tarefas de engenharia e registro formal das escolhas de arquitetura.

* **Objetivo:** Organizar a execução do projeto e justificar decisões de infraestrutura.
* **Critério de Aceite (DoD):**
  - [x] Backlog do Módulo 1 (Fundação) criado com identificadores e tags em [backlog.md](backlog.md).
  - [x] Repositório Git remoto inicializado e configurado no GitHub.
  - [x] Quadro de tarefas operacional estruturado (Jira ou GitHub Projects) contendo os cartões do Módulo 1.
  - [x] Decisões arquiteturais primordiais (FastAPI, SQLAlchemy, Docker, Redis) unificadas e salvas em [decisoes_arquitetura.md](decisoes_arquitetura.md).
* **Transition Gate:** Repositório configurado, quadro de tarefas carregado e decisões primordiais registradas.

---

### Fase 3: Modelagem & Design de APIs
Planejamento das estruturas de dados e dos contratos das rotas da aplicação de todos os módulos.

* **Objetivo:** Desenhar o banco de dados e os formatos de payload da API antes do código para evitar retrabalho.
* **Critério de Aceite (DoD):**
  - [x] Criação do Diagrama Entidade-Relacionamento (DER) mapeando tabelas, tipos de dados e chaves de todo o ecossistema (Semestre, Disciplina, AulaCancelada, Feriado, Avaliacao, Projeto, Sprint, Tarefa, Compromisso) em [modelagem.md](modelagem.md).
  - [x] Dicionário de dados das 9 tabelas estruturado no arquivo [modelagem.md](modelagem.md).
  - [x] Especificação técnica de todas as rotas de API (métodos, paths, payloads de entrada/saída) no arquivo [api_contratos.md](api_contratos.md).
  - [x] Estrutura de diretórios do Backend FastAPI sob a Clean Architecture em [arquitetura_backend.md](arquitetura_backend.md).
* **Transition Gate:** Modelagem de banco, design de rotas da API e estrutura de diretórios aprovados tecnicamente para início da infraestrutura.

---

### Fase 4: Infraestrutura, CI & Setup Local
Configuração do ecossistema local do desenvolvedor usando containers e integração contínua.

* **Objetivo:** Garantir que o ambiente de desenvolvimento seja isolado, reprodutível e o código seja protegido desde o início.
* **Critério de Aceite (DoD):**
  - [x] Pipeline do GitHub Actions (CI) ativa executando linters (Ruff/Black) e testes automatizados.
  - [x] Regras de proteção de branch configuradas no GitHub (bloqueio de commits na branch `main`).
  - [x] Arquivo `docker-compose.yml` configurado com PostgreSQL, Redis e esqueleto da API Backend.
  - [x] `Dockerfile` do backend FastAPI configurado e otimizado.
  - [x] Dependências do projeto declaradas em `pyproject.toml` ou `requirements.txt` (incluindo `arq`).
  - [x] Arquivo `.env` local (variáveis de ambiente locais e segredos) criado.
  - [x] Ferramenta de migrações Alembic inicializada e conectada ao banco.
  - [x] Estrutura e inicialização do worker `Arq` configurada para tarefas em segundo plano (background tasks).
  - [x] Esqueleto da aplicação FastAPI rodando e respondendo com sucesso na rota de status (`GET /health`).
* **Transition Gate:** Execução bem-sucedida de `docker compose up` gerando logs limpos, banco acessível e pipeline de CI configurada em verde.

---

### Fase 5: Desenvolvimento & Testes (Módulo 1 - Fundação Acadêmica)
Implementação da base de dados, regras de negócio e telas de Semestres, Disciplinas e Grade Semanal.

* **Objetivo:** Entregar a funcionalidade fundacional testada e estável.
* **Critério de Aceite (DoD):**
  - [x] Modelos SQLAlchemy 2.0 criados (incluindo `Semestre`, `Disciplina`, `AulaCancelada` e `Feriado`) e migrações executadas com Alembic.
  - [x] Rotas do FastAPI CRUD, gerenciamento de cancelamentos e sincronização de feriados implementadas.
  - [x] Lógica de negócios (cálculo de limite de faltas, choque de horários, exclusão de feriados e cancelamentos) codificada no backend.
  - [x] Integração com serviço externo de busca de feriados (BrasilAPI) configurada.
  - [x] Suíte de testes unitários e de integração (Pytest) rodando com sucesso localmente.
  - [x] Telas de formulários, listagem, grade semanal e ações de cancelamento de aula no Next.js integradas com a API.
* **Transition Gate:** Todas as tarefas do [backlog.md](backlog.md) marcadas como concluídas e testes locais passando em 100%.

---

### Fase 6: Desenvolvimento & Testes (Módulo 2 - Tarefas & Motor de Priorização)
Construção da interface inicial do usuário, tarefas (To-Do) e implementação do motor lógico de urgência.

* **Objetivo:** Unificar as rotinas de estudos e tarefas cotidianas em um painel diário priorizado pelo Score de Urgência ($S = \frac{C \cdot E}{\sqrt{D}}$).
* **Critério de Aceite (DoD):**
  - [x] Modelo SQLAlchemy 2.0 criado para `Tarefa` no PostgreSQL e migração do Alembic executada.
  - [x] Rotas do FastAPI para CRUD de tarefas (`/api/v1/tarefas/`) com ordenação dinâmica por Score de Urgência.
  - [x] Algoritmo backend de priorização dinâmica (cálculo do Score de Urgência condicional baseado em pesos de contexto, esforço e prazos).
  - [x] Suíte de 34 testes automatizados (Pytest) validando o Score de Urgência para tarefas atrasadas, para hoje, futuras e sem prazo.
  - [x] Dashboard de Priorização no Next.js com atualizações otimistas, Regra Híbrida Inteligente de auto-omissão, confirmação em 2 toques e Popup/Bottom Sheet.
  - [x] Formulário modal de cadastro e edição rápida de Tarefas com validações visuais e filtro de semestre ativo.
  - [x] Navegação unificada por Sidebar no desktop e Bottom Navigation Bar no celular.
* **Transition Gate:** Motor de priorização 100% integrado, com 34 testes aprovados e navegação unificada operacional.

---

### Fase 7: Desenvolvimento & Testes (Módulo 3 - Avaliações & Notas Preditivas)
Implementação do controle de avaliações, notas e algoritmo preditivo acadêmico.

* **Objetivo:** Permitir a gestão de notas e cálculo de menções da UnB.
* **Critério de Aceite (DoD):**
  - [ ] Modelo SQLAlchemy 2.0 criado para `Avaliacao` e migração do Alembic aplicada.
  - [ ] Rotas CRUD para Avaliações associadas a Disciplinas no FastAPI.
  - [ ] Algoritmo de cálculo de média parcial e conversão automática para menções da UnB (SS, MS, MM, MI, II, SR) codificado no backend.
  - [ ] Lógica de cálculo preditivo (nota mínima necessária nas provas pendentes para alcançar a menção alvo) implementada.
  - [ ] Testes automatizados (Pytest) para as regras de conversão de menções e matemática de notas necessárias.
  - [ ] Interface visual de inserção de notas, cálculo de menção e simulação de metas implementada no Next.js.
* **Transition Gate:** Lógica matemática de notas preditivas passando em todos os cenários de teste e tela de notas integrada à API.

---

### Fase 8: Desenvolvimento & Testes (Módulo 4 - Calendário Geral Unificado)
Visualização temporal unificada cruzando Aulas, Tarefas e Provas.

* **Objetivo:** Exibir em um único calendário mensal/semanal todas as rotinas e prazos.
* **Critério de Aceite (DoD):**
  - [ ] Tela de Calendário Unificado (`/calendario`) desenvolvida em Next.js.
  - [ ] Plotagem dinâmica de Aulas UnB, Tarefas por Score e Provas marcadas na mesma linha do tempo.
  - [ ] Filtros por contexto/disciplina e alternador de visão Semanal/Mensal.
* **Transition Gate:** Calendário unificado renderizando todas as entidades integradas sem conflitos.

---

### Fase 9: Deploy, Governança & PWA
Preparação da aplicação para implantação segura e distribuição portátil.

* **Objetivo:** Adotar padrões sênior de documentação viva e empacotamento PWA.
* **Critério de Aceite (DoD):**
  - [ ] Módulo de envio de Web Push Notifications implementado no backend FastAPI (utilizando o Redis/Arq para fila de disparos).
  - [ ] Registro de Service Workers e escuta de notificações push ativada no Next.js (PWA).
  - [ ] Documentação viva (Docs as Code) compilada e validada através de MkDocs.
  - [ ] Aplicativo PWA instalado e testado com sucesso em um dispositivo móvel físico com recebimento de notificações ativas.
* **Transition Gate:** Aplicativo instalado de forma estável no celular e documentação acessível.
