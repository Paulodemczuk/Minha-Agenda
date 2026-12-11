# Roadmap de Desenvolvimento - Minha Agenda

Este documento registra os marcos de entrega do ecossistema **Minha Agenda**, refletindo o estado real do código implementado e os próximos passos planejados.

---

## Tabela de Progresso e Marcos

| Fase | Objetivo Principal | Status |
| :--- | :--- | :--- |
| **Fase 1: Concepção & Requisitos** | Alinhar escopo de negócio e regras do MVP. | **Concluída** |
| **Fase 2: Gestão, Backlog & ADRs** | Estruturar backlog e registrar decisões de arquitetura. | **Concluída** |
| **Fase 3: Modelagem & Design de APIs** | Desenhar banco de dados, contratos REST e estrutura do backend. | **Concluída** |
| **Fase 4: Infraestrutura, CI & Setup** | Docker Compose, Alembic assíncrono, worker Arq e CI no GitHub Actions. | **Concluída** |
| **Fase 5: Módulo Acadêmico Base** | Semestres, Disciplinas, Feriados, Cancelamentos e Grade Semanal UnB. | **Concluída** |
| **Fase 6: Tarefas & Motor de Priorização** | CRUD de tarefas, Score de Urgência e dashboard de priorização. | **Concluída** |
| **Fase 7: Avaliações & Menção UnB** | Média ponderada, escala oficial UnB (`SS` a `SR`) e simulador de notas. | **Concluída** |
| **Fase 8: Agenda Unificada** | Visão diária e semanal integrando aulas, provas e tarefas priorizadas. | **Concluída** |
| **Fase 9: PWA & Suporte Mobile** | Manifesto nativo, ícones, Service Worker de casca estática e navegação mobile. | **Concluída** |
| **Fase 10: Performance, UX & Temas** | Cache síncrono SWR (`useSyncExternalStore`), endpoints bulk, fuso `America/Sao_Paulo`, temas Claro/Escuro/Sistema e toasts globais. | **Concluída** |
| **Fase 11: Confiabilidade & Configurações** | Faltas por aula com lock transacional, backup/importação JSON com `If-Match`, tela `/configuracoes`, rascunhos locais e CI de Frontend. | **Concluída** |
| **Fase 12+: Expansão (Backlog Futuro)** | Projetos & Sprints, Kanban corporativo, leitura/escrita offline completa e notificações Web Push. | **Planejada** |

---

## Resumo das Entregas Concluídas

### Fases 1 a 4 — Fundação, Arquitetura e Infraestrutura
* Especificação de requisitos ([requisitos.md](requisitos.md)), decisões arquiteturais ([decisoes_arquitetura.md](decisoes_arquitetura.md)), modelagem ([modelagem.md](modelagem.md)) e contratos ([api_contratos.md](api_contratos.md)).
* Quadro de tarefas operacional estruturado (Jira ou GitHub Projects) e repositório com proteção da branch `main`.
* Ambiente conteinerizado com PostgreSQL 16, Redis 7 e API FastAPI em `docker-compose.yml`, migrações Alembic assíncronas e pipelines de CI (Backend, Frontend e MkDocs).

### Fases 5 a 8 — Núcleo Acadêmico, Tarefas e Agenda
* **Semestres e Disciplinas:** CRUD completo, validação de sobreposição de datas, parser de horários UnB (ex: `24T23`), detecção de choque de horários, sincronização de feriados e cancelamento de aulas.
* **Tarefas e Score de Urgência:** motor de priorização baseado em `Score = (Contexto * Esforco) / sqrt(Dias)` (com regras específicas para tarefas atrasadas, do dia e sem prazo), paginação, atualização otimista com rollback local e regra híbrida de exibição de concluídas.
* **Avaliações e Menção UnB:** cadastro de provas/trabalhos com peso, cálculo de média ponderada, menção automática (`SS`, `MS`, `MM`, `MI`, `II`, `SR`), resumo em lote (`/resumo-mencao/bulk`) e simulador de nota necessária.
* **Agenda Unificada (`/agenda`):** linha do tempo diária e semanal cruzando aulas do dia, provas vinculadas, tarefas atrasadas, pendentes e do dia seguinte.

### Fases 9 a 11 — PWA, Desempenho e Confiabilidade
* **PWA e Mobile:** `app/manifest.ts`, Service Worker em `public/sw.js`, navegação responsiva (sidebar desktop + bottom nav mobile), bottom sheets acessíveis (Base UI) e suporte a temas Claro/Escuro/Sistema.
* **Performance e Fuso Horário:** cache síncrono em memória + `localStorage` com `useSyncExternalStore`, deduplicação de requisições em andamento, endpoints bulk e datas normalizadas em `America/Sao_Paulo`.
* **Confiabilidade e Segurança de Dados:** tabela `faltas_aulas` com registro idempotente por data e estorno atômico ao cancelar aula; página `/configuracoes` com exportação/importação JSON transacional (`REPEATABLE READ` + `If-Match`); revalidação automática na virada do dia; CORS restritivo e OpenAPI desabilitado em produção.

---

## Próximas Evoluções Planejadas (Fase 12+)

* **Projetos e Sprints (RF-007):** criação de projetos corporativos e geração automática de sprints encadeadas.
* **Kanban Corporativo (RF-008):** visualização em colunas de status para tarefas vinculadas a projetos/sprints.
* **Offline Completo:** cache de leitura offline com fila persistente de mutações e resolução de conflitos.
* **Notificações Web Push (RNF-005):** disparos agendados via worker Arq + Redis para prazos críticos e limite de faltas.
